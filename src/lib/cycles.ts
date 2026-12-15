import { db } from "./db";
import { judgeAndPublishFeaturedPick } from "./featured";

/**
 * Weekly cycle engine.
 *
 * A cycle runs Monday 00:00 WAT → next Monday 00:00 WAT (WAT = UTC+1, no DST
 * in Nigeria). The rollover is idempotent: it can be triggered by the Vercel
 * cron endpoint, by an admin, or lazily on first page load of a new week.
 */

export const WAT_OFFSET_MS = 60 * 60 * 1000; // UTC+1

/** Shift a UTC instant into "WAT wall-clock time expressed as UTC fields". */
function toWat(d: Date): Date {
  return new Date(d.getTime() + WAT_OFFSET_MS);
}

/** Convert WAT wall-clock fields back into a real UTC instant. */
function fromWat(d: Date): Date {
  return new Date(d.getTime() - WAT_OFFSET_MS);
}

/** Monday 00:00 WAT of the week containing `now`, as a UTC instant. */
export function cycleStartFor(now: Date): Date {
  const wat = toWat(now);
  const daysSinceMonday = (wat.getUTCDay() + 6) % 7;
  const midnight = Date.UTC(
    wat.getUTCFullYear(),
    wat.getUTCMonth(),
    wat.getUTCDate() - daysSinceMonday
  );
  return fromWat(new Date(midnight));
}

export function nextCycleStart(start: Date): Date {
  return new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
}

/** ISO week number (1-53) of a date, computed on WAT wall-clock fields. */
export function isoWeekNumber(date: Date): number {
  const d = toWat(date);
  const target = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  );
  const dayNr = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3); // nearest Thursday
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const firstDayNr = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNr + 3);
  return (
    1 +
    Math.round(
      (target.getTime() - firstThursday.getTime()) / (7 * 24 * 60 * 60 * 1000)
    )
  );
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function cycleLabel(cycle: {
  startDate: Date; month: number; year: number; weekNumber: number;
}): string {
  void cycle.startDate;
  void cycle.weekNumber;
  return `${MONTHS[cycle.month - 1]} ${cycle.year}`;
}

export function monthName(month: number): string {
  return MONTHS[month - 1] ?? "";
}

async function crownWinner(cycleId: string) {
  const top = await db.project.findFirst({
    where: { cycleId, disqualified: false },
    orderBy: [{ votes: { _count: "desc" } }, { createdAt: "asc" }],
    include: { votes: { select: { id: true } } },
  });
  if (!top) return null;
  return await db.winnerBadge.create({
    data: {
      cycleId,
      studentId: top.builderId,
      projectId: top.id,
    },
  });
}

/**
 * Archive every ACTIVE cycle whose window has ended: lock voting, crown the
 * #1 project, flip status to ARCHIVED. Returns the number of archived cycles.
 */
async function archiveEndedCycles(now: Date): Promise<number> {
  const ended = await db.cycle.findMany({
    where: { status: "ACTIVE", endDate: { lte: now } },
  });
  let count = 0;
  for (const cycle of ended) {
    await db.$transaction(async () => {
      const existing = await db.winnerBadge.findUnique({
        where: { cycleId: cycle.id },
      });
      if (!existing) await crownWinner(cycle.id);
      await db.cycle.update({
        where: { id: cycle.id },
        data: { status: "ARCHIVED" },
      });
    });
    // AI Featured Pick for the closed week. Runs after the archive
    // transaction commits, so the slow AI call is never inside it and a
    // judging failure can never block archiving/crowning. Fail-soft:
    // no eligible projects / AI down / below threshold = no pick.
    await judgeAndPublishFeaturedPick({ id: cycle.id, endDate: cycle.endDate });
    count += 1;
  }
  return count;
}

async function ensureCurrentCycle(now: Date) {
  const active = await db.cycle.findFirst({
    where: { status: "ACTIVE", endDate: { gt: now } },
  });
  if (active) return active;

  // Fresh database (no cycle covering "now"): create one for the current week.
  const start = cycleStartFor(now);
  const end = nextCycleStart(start);
  const existingExact = await db.cycle.findUnique({ where: { startDate: start } });
  if (existingExact) {
    return await db.cycle.update({
      where: { id: existingExact.id },
      data: { status: "ACTIVE" },
    });
  }
  return await db.cycle.create({
    data: {
      weekNumber: isoWeekNumber(start),
      month: toWat(start).getUTCMonth() + 1,
      year: toWat(start).getUTCFullYear(),
      startDate: start,
      endDate: end,
      status: "ACTIVE",
    },
  });
}

/**
 * Idempotent rollover used by the cron endpoint, admin trigger, and lazy
 * page loads. Archives ended weeks, then guarantees an ACTIVE cycle exists.
 */
export async function runRollover(): Promise<{
  archived: number;
  cycle: { id: string; weekNumber: number; month: number; year: number; startDate: Date; endDate: Date; status: "ACTIVE" | "ARCHIVED" };
}> {
  const now = new Date();
  const archived = await archiveEndedCycles(now);
  const cycle = await ensureCurrentCycle(now);
  return { archived, cycle };
}

/** Used by pages: cheap ensure (no forced archive when nothing ended). */
export async function getActiveCycle() {
  return await runRollover().then((r) => r.cycle);
}

export async function getFullActiveCycle() {
  const cycle = await getActiveCycle();
  return await db.cycle.findUnique({
    where: { id: cycle.id },
    include: {
      projects: {
        where: { disqualified: false },
        include: {
          builder: true,
          votes: { select: { studentId: true } },
        },
      },
    },
  });
}
