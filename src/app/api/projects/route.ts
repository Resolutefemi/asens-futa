import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { getActiveCycle } from "@/lib/cycles";
import { isValidMediaRef } from "@/lib/media";
import { ensureProjectExplainer } from "@/lib/explainers";
import { isValidHttpUrl, slugify, randomSuffix } from "@/lib/utils";
import { DISCIPLINE_TRACKS } from "@/lib/excos";

const VALID_TRACKS = new Set(DISCIPLINE_TRACKS.map((t) => t.code));

export const runtime = "nodejs";

/**
 * GET /api/projects?cycle=active|<cycleId>
 * Ranked projects for a cycle (public read, mirrors the ranked feed).
 */
export async function GET(req: NextRequest) {
  const requested = req.nextUrl.searchParams.get("cycle") ?? "active";
  let cycle = requested === "active"
    ? await getActiveCycle()
    : await db.cycle.findUnique({ where: { id: requested } });
  if (!cycle) {
    return NextResponse.json({ error: "Cycle not found." }, { status: 404 });
  }

  const rows = await db.project.findMany({
    where: { cycleId: cycle.id, approved: true, disqualified: false },
    orderBy: [{ votes: { _count: "desc" } }, { createdAt: "asc" }],
    include: {
      builder: {
        select: { fullName: true, matricNumber: true, avatarMediaId: true },
      },
      _count: { select: { votes: true, comments: true } },
    },
  });

  return NextResponse.json({
    cycle: {
      id: cycle.id,
      weekNumber: cycle.weekNumber,
      month: cycle.month,
      year: cycle.year,
      status: cycle.status,
      endDate: cycle.endDate,
    },
    count: rows.length,
    projects: rows.map((p, i) => ({
      rank: i + 1,
      id: p.id,
      slug: p.slug,
      title: p.title,
      tagline: p.tagline,
      techStack: p.techStack,
      demoUrl: p.demoUrl,
      repoUrl: p.repoUrl,
      thumbnailMediaId: p.thumbnailMediaId,
      voteCount: p._count.votes,
      commentCount: p._count.comments,
      createdAt: p.createdAt,
      builder: p.builder,
    })),
  });
}

export async function POST(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Verify your student ID to submit a project." }, { status: 401 });
  }

  const now = new Date();
  const active = await getActiveCycle();
  const cycle = await db.cycle.findUnique({ where: { id: active.id } });
  if (!cycle || cycle.status !== "ACTIVE" || cycle.endDate.getTime() <= now.getTime()) {
    return NextResponse.json({ error: "Submissions are closed for this week." }, { status: 403 });
  }

  const body = (await req.json()) as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const tagline = typeof body.tagline === "string" ? body.tagline.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const demoUrl = typeof body.demoUrl === "string" ? body.demoUrl.trim() : "";
  const repoUrl = typeof body.repoUrl === "string" ? body.repoUrl.trim() : "";
  const thumbnailMediaId = typeof body.thumbnailMediaId === "string" ? body.thumbnailMediaId : "";
  const screenshotIds = Array.isArray(body.screenshotIds)
    ? body.screenshotIds.filter((s): s is string => typeof s === "string").slice(0, 4)
    : [];
  const techStack = Array.isArray(body.techStack)
    ? body.techStack.filter((t): t is string => typeof t === "string").map((t) => t.trim()).filter(Boolean).slice(0, 8)
    : [];
  const rawTrack = typeof body.track === "string" ? body.track.trim().toUpperCase() : "";
  const track = rawTrack && VALID_TRACKS.has(rawTrack) ? rawTrack : null;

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
    const checks = await Promise.all(screenshotIds.map((id) => isValidMediaRef(id)));
    if (checks.some((ok) => !ok)) {
      return NextResponse.json({ error: "One or more screenshots not found." }, { status: 400 });
    }
  }

  let slug = `${slugify(title) || "project"}-${randomSuffix()}`;
  for (let i = 0; i < 5; i += 1) {
    const clash = await db.project.findUnique({ where: { slug }, select: { id: true } });
    if (!clash) break;
    slug = `${slugify(title) || "project"}-${randomSuffix()}`;
  }

  const project = await db.project.create({
    data: {
      slug,
      title,
      tagline,
      description,
      track,
      techStack,
      demoUrl: demoUrl || null,
      repoUrl: repoUrl || null,
      thumbnailMediaId: thumbnailMediaId || null,
      screenshotIds,
      approved: student.isAdmin ? true : false,
      builderId: student.id,
      cycleId: cycle.id,
    },
  });

  // Admin submissions are auto-approved, so they get their explainer
  // now; everyone else's generates when an admin approves. Fail-soft.
  const aiSummary = project.approved
    ? await ensureProjectExplainer(project.id)
    : project.aiSummary;

  return NextResponse.json({
    ok: true,
    slug: project.slug,
    id: project.id,
    approved: project.approved,
    aiSummary,
  });
}
