import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { isValidMediaRef } from "@/lib/media";
import { isValidHttpUrl } from "@/lib/utils";
import { ensureProjectExplainer } from "@/lib/explainers";
import { DISCIPLINE_TRACKS } from "@/lib/excos";

const VALID_TRACKS = new Set(DISCIPLINE_TRACKS.map((t) => t.code));

export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  const { id } = await params;
  const project = await db.project.findUnique({
    where: { id },
    include: { cycle: true },
  });
  if (!project || project.disqualified) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (project.builderId !== student.id) {
    return NextResponse.json({ error: "You can only edit your own launch." }, { status: 403 });
  }
  if (
    project.cycle.status !== "ACTIVE" ||
    project.cycle.endDate.getTime() <= Date.now()
  ) {
    return NextResponse.json(
      { error: "This cycle is locked and can no longer be edited." },
      { status: 403 }
    );
  }

  const body = (await req.json()) as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : project.title;
  const tagline = typeof body.tagline === "string" ? body.tagline.trim() : project.tagline;
  const description =
    typeof body.description === "string" ? body.description.trim() : project.description;
  const demoUrl =
    body.demoUrl !== undefined
      ? typeof body.demoUrl === "string"
        ? body.demoUrl.trim()
        : ""
      : project.demoUrl ?? "";
  const repoUrl =
    body.repoUrl !== undefined
      ? typeof body.repoUrl === "string"
        ? body.repoUrl.trim()
        : ""
      : project.repoUrl ?? "";
  const thumbnailMediaId =
    body.thumbnailMediaId !== undefined
      ? typeof body.thumbnailMediaId === "string"
        ? body.thumbnailMediaId
        : ""
      : project.thumbnailMediaId ?? "";
  const screenshotIds =
    body.screenshotIds !== undefined
      ? Array.isArray(body.screenshotIds)
        ? body.screenshotIds.filter((s): s is string => typeof s === "string").slice(0, 4)
        : []
      : project.screenshotIds;
  const techStack =
    body.techStack !== undefined
      ? Array.isArray(body.techStack)
        ? body.techStack
            .filter((t): t is string => typeof t === "string")
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 8)
        : []
      : project.techStack;
  const track =
    body.track !== undefined
      ? typeof body.track === "string" && VALID_TRACKS.has(body.track.trim().toUpperCase())
        ? body.track.trim().toUpperCase()
        : null
      : project.track;

  if (title.length < 3 || title.length > 80) {
    return NextResponse.json({ error: "Title must be 3-80 characters." }, { status: 400 });
  }
  if (tagline.length < 5 || tagline.length > 120) {
    return NextResponse.json({ error: "Tagline must be 5-120 characters." }, { status: 400 });
  }
  if (description.length < 30 || description.length > 4000) {
    return NextResponse.json({ error: "Description must be 30-4000 characters." }, { status: 400 });
  }
  if (demoUrl && !isValidHttpUrl(demoUrl)) {
    return NextResponse.json({ error: "Demo link must be a valid http(s) URL." }, { status: 400 });
  }
  if (repoUrl && !isValidHttpUrl(repoUrl)) {
    return NextResponse.json({ error: "Repository link must be a valid http(s) URL." }, { status: 400 });
  }
  if (techStack.some((t) => t.length > 24)) {
    return NextResponse.json({ error: "Tech tags must be 24 characters or fewer." }, { status: 400 });
  }
  if (thumbnailMediaId) {
    const valid = await isValidMediaRef(thumbnailMediaId);
    if (!valid) return NextResponse.json({ error: "Thumbnail not found." }, { status: 400 });
  }
  if (screenshotIds.length > 0) {
    const checks = await Promise.all(screenshotIds.map((sid) => isValidMediaRef(sid)));
    if (checks.some((ok) => !ok)) {
      return NextResponse.json({ error: "One or more screenshots not found." }, { status: 400 });
    }
  }

  const updated = await db.project.update({
    where: { id: project.id },
    data: {
      title,
      tagline,
      description,
      track,
      techStack,
      demoUrl: demoUrl || null,
      repoUrl: repoUrl || null,
      thumbnailMediaId: thumbnailMediaId || null,
      screenshotIds,
      // Any edit invalidates the previous explainer; it regenerates
      // below when the launch is (still) approved, or on approval.
      aiSummary: null,
      aiSummaryAt: null,
    },
  });

  if (updated.approved) {
    await ensureProjectExplainer(updated.id);
  }

  return NextResponse.json({ ok: true, slug: updated.slug, id: updated.id });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  const { id } = await params;
  const project = await db.project.findUnique({
    where: { id },
    include: { cycle: true },
  });
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (project.builderId !== student.id && !student.isAdmin) {
    return NextResponse.json({ error: "You can only withdraw your own launch." }, { status: 403 });
  }
  if (
    project.cycle.status !== "ACTIVE" ||
    project.cycle.endDate.getTime() <= Date.now()
  ) {
    return NextResponse.json(
      { error: "This cycle is locked; launches can no longer be withdrawn." },
      { status: 403 }
    );
  }

  await db.project.delete({ where: { id: project.id } });
  return NextResponse.json({ ok: true });
}
