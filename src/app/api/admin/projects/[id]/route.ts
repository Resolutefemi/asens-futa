import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";

export const runtime = "nodejs";

/** Directorate moderation: approve or unapprove a submission. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }
  const { id } = await params;
  const body = (await req.json()) as { approved?: boolean };
  const project = await db.project.findUnique({ where: { id }, select: { id: true } });
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  const updated = await db.project.update({
    where: { id },
    data: { approved: Boolean(body.approved) },
    select: { id: true, approved: true },
  });
  return NextResponse.json({ ok: true, project: updated });
}

/** Directorate moderation: remove spam or off-topic submissions. */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }
  const { id } = await params;
  const project = await db.project.findUnique({ where: { id }, select: { id: true, title: true } });
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  await db.winnerBadge.deleteMany({ where: { projectId: id } });
  await db.project.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
