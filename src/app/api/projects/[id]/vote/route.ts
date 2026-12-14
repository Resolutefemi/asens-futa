import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { getActiveCycle } from "@/lib/cycles";

export const runtime = "nodejs";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json(
      { error: "Only verified Software Engineering students can upvote." },
      { status: 401 }
    );
  }

  const { id } = await params;
  const project = await db.project.findUnique({
    where: { id },
    include: { cycle: { select: { id: true, status: true, endDate: true } } },
  });
  if (!project || project.disqualified || !project.approved) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const active = await getActiveCycle();
  const votingOpen =
    project.cycleId === active.id &&
    project.cycle.status === "ACTIVE" &&
    project.cycle.endDate.getTime() > Date.now();

  if (!votingOpen) {
    return NextResponse.json(
      { error: "Voting is locked for this week. It has been archived." },
      { status: 403 }
    );
  }

  if (project.builderId === student.id) {
    return NextResponse.json(
      { error: "You cannot upvote your own project." },
      { status: 403 }
    );
  }

  const existing = await db.vote.findUnique({
    where: { studentId_projectId: { studentId: student.id, projectId: project.id } },
  });

  if (existing) {
    await db.vote.delete({ where: { id: existing.id } });
  } else {
    try {
      await db.vote.create({ data: { studentId: student.id, projectId: project.id } });
    } catch {
      // Unique constraint hit — treat as already-voted (idempotent toggle).
      return NextResponse.json({ ok: true, voted: false });
    }
  }

  const count = await db.vote.count({ where: { projectId: project.id } });
  return NextResponse.json({ ok: true, voted: !existing, count });
}
