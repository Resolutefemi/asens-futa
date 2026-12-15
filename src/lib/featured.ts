import { db } from "./db";
import {
  MIN_FEATURED_SCORE,
  judgeWeek,
  toBlindedJudgeInput,
  type JudgeResult,
} from "./ai";

/**
 * Judge one closed cycle's eligible projects and auto-publish the AI
 * Featured Pick at rollover (Monday 00:00 WAT — the moment the weekly
 * cron in vercel.json archives the cycle).
 *
 * Eligibility mirrors the public feed: approved and not disqualified.
 * Judging input is blinded via `toBlindedJudgeInput` (no builder identity,
 * votes, comments, or URLs).
 *
 * Idempotent: a cycle that already has a featured pick (in any status,
 * including RETRACTED) is never re-judged, so repeated/lazy rollovers
 * cannot replace a published or retracted pick. The publish itself is a
 * guarded `updateMany` (only while no pick exists) to close the race
 * between concurrent rollover calls.
 *
 * Fail-soft by contract (never throws): no eligible projects, AI
 * unavailable, a below-threshold winner, or any provider/DB error all
 * return `null` and leave the cycle pick-less. Callers must invoke this
 * *outside* any DB transaction — the AI call is slow and external, and
 * archiving/crowning must never wait on or roll back with it.
 *
 * `featuredAt` is pinned to the cycle's `endDate` (Monday 00:00 WAT) so
 * the release reads exactly midnight even when rollover runs lazily on
 * that morning's first page load.
 */
export async function judgeAndPublishFeaturedPick(cycle: {
  id: string;
  endDate: Date;
}): Promise<JudgeResult | null> {
  try {
    const existing = await db.cycle.findUnique({
      where: { id: cycle.id },
      select: { featuredProjectId: true, featuredStatus: true },
    });
    if (!existing || existing.featuredProjectId || existing.featuredStatus) {
      return null;
    }

    const candidates = await db.project.findMany({
      where: { cycleId: cycle.id, approved: true, disqualified: false },
      select: {
        id: true,
        title: true,
        tagline: true,
        description: true,
        track: true,
        techStack: true,
        demoUrl: true,
        repoUrl: true,
        thumbnailMediaId: true,
        screenshotIds: true,
      },
    });
    if (candidates.length === 0) return null;

    const result = await judgeWeek(candidates.map(toBlindedJudgeInput));
    if (!result) return null;

    if (result.weightedScore < MIN_FEATURED_SCORE) {
      console.error(
        `[ai] featured pick for cycle ${cycle.id} below threshold: ${result.weightedScore} < ${MIN_FEATURED_SCORE}`
      );
      return null;
    }

    const published = await db.cycle.updateMany({
      where: { id: cycle.id, featuredProjectId: null, featuredStatus: null },
      data: {
        featuredProjectId: result.projectId,
        featuredReason: result.reason,
        featuredScores: result.scores,
        featuredScore: result.weightedScore,
        featuredStatus: "PUBLISHED",
        featuredAt: cycle.endDate,
      },
    });
    if (published.count === 0) return null;

    return result;
  } catch (error) {
    console.error(
      "[ai] judgeAndPublishFeaturedPick failed:",
      error instanceof Error ? error.message : error
    );
    return null;
  }
}
