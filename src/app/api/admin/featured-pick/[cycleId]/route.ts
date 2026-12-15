import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * Directorate control over a cycle's AI Featured Pick.
 *
 * Picks auto-publish at the Monday 00:00 WAT rollover (Slice 3); this
 * endpoint is the admin override: `RETRACTED` hides a mistaken pick
 * immediately, `PUBLISHED` restores it. Transitions never re-judge or
 * replace the pick — that stays with the rollover. Retraction keeps the
 * original release timestamp (`featuredAt`) for audit.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ cycleId: string }> }
) {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }

  const { cycleId } = await params;
  const body = (await req.json()) as { status?: string };
  if (body.status !== "PUBLISHED" && body.status !== "RETRACTED") {
    return NextResponse.json(
      { error: 'Status must be "PUBLISHED" or "RETRACTED".' },
      { status: 400 }
    );
  }

  const cycle = await db.cycle.findUnique({
    where: { id: cycleId },
    select: { id: true, featuredProjectId: true },
  });
  if (!cycle) {
    return NextResponse.json({ error: "Cycle not found." }, { status: 404 });
  }
  if (!cycle.featuredProjectId) {
    return NextResponse.json(
      { error: "This cycle has no AI Featured Pick." },
      { status: 404 }
    );
  }

  const updated = await db.cycle.update({
    where: { id: cycle.id },
    data: { featuredStatus: body.status },
    select: {
      featuredProjectId: true,
      featuredScore: true,
      featuredStatus: true,
      featuredAt: true,
    },
  });

  return NextResponse.json({
    ok: true,
    featured: {
      cycleId: cycle.id,
      projectId: updated.featuredProjectId,
      score: updated.featuredScore,
      status: updated.featuredStatus,
      at: updated.featuredAt,
    },
  });
}
