import { db } from "./db";
import { generateExplainer } from "./ai";

/**
 * Ensure a project has an AI explainer, generating and storing one when
 * missing. Returns the stored summary, or `null` when AI is unavailable.
 *
 * Idempotent: an existing `aiSummary` is returned as-is (callers clear it
 * on edit so stale summaries regenerate). Fail-soft by contract — this
 * must never throw into approval/submission/edit flows; the caller awaits
 * it (bounded by the AI client's timeout) so a stored summary is durable
 * before the response returns.
 */
export async function ensureProjectExplainer(projectId: string): Promise<string | null> {
  try {
    const project = await db.project.findUnique({
      where: { id: projectId },
      select: {
        id: true,
        title: true,
        tagline: true,
        description: true,
        techStack: true,
        track: true,
        aiSummary: true,
      },
    });
    if (!project) return null;
    if (project.aiSummary) return project.aiSummary;

    const summary = await generateExplainer({
      title: project.title,
      tagline: project.tagline,
      description: project.description,
      techStack: project.techStack,
      track: project.track,
    });
    if (!summary) return null;

    await db.project.update({
      where: { id: project.id },
      data: { aiSummary: summary, aiSummaryAt: new Date() },
    });
    return summary;
  } catch (error) {
    console.error(
      "[ai] ensureProjectExplainer failed:",
      error instanceof Error ? error.message : error
    );
    return null;
  }
}
