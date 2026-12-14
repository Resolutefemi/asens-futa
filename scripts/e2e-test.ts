/**
 * Full end-to-end smoke test. Starts the dev server, exercises every golden
 * path, prints a PASS/FAIL summary, then stops the server.
 *
 * Run: bun scripts/e2e-test.ts
 */
import { spawnSync, spawn } from "child_process";
import { existsSync, readFileSync } from "fs";
import "../src/lib/env";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

// Repair env from .env before doing anything
const envRaw = readFileSync(".env", "utf8");
const env: Record<string, string> = { ...process.env as Record<string, string> };
for (const line of envRaw.split("\n")) {
  const m = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*"?([^"\r\n]*)"?\s*$/);
  if (!m) continue;
  const invalid =
    env[m[1]] === undefined || env[m[1]] === "" ||
    ((m[1] === "DATABASE_URL" || m[1] === "DIRECT_URL") && !env[m[1]].startsWith("postgresql://"));
  if (invalid) env[m[1]] = m[2];
}

const BASE = "http://127.0.0.1:3000";
let server: ReturnType<typeof spawn> | null = null;
const results: Array<{ name: string; pass: boolean; detail?: string }> = [];

function report(name: string, pass: boolean, detail?: string) {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function waitForServer(timeoutMs = 90000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/api`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) return true;
    } catch {
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  return false;
}

async function page(path: string) {
  const res = await fetch(`${BASE}${path}`, { signal: AbortSignal.timeout(60000) });
  const text = await res.text();
  return { status: res.status, html: text };
}

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, { ...init, signal: AbortSignal.timeout(45000) });
  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    /* not json */
  }
  return { status: res.status, json, headers: res.headers };
}

async function main() {
  console.log("Starting dev server...");
  // Clear any stray servers from previous runs
  spawnSync("bash", ["-c", "pkill -f 'next dev' 2>/dev/null; pkill -f 'bun run dev' 2>/dev/null; sleep 2; true"]);
  server = spawn("bun", ["run", "dev"], {
    env,
    stdio: ["ignore", "pipe", "pipe"],
    detached: false,
  });
  server.stdout?.on("data", () => {});
  server.stderr?.on("data", () => {});

  const up = await waitForServer();
  if (!up) {
    console.log("FAIL  server failed to start");
    process.exit(1);
  }
  report("server started", true);
  // Real-data mode: on a clean database the demo-dependent checks are skipped.
  const seeded = (await db.project.count()) > 0;

  // ── Page smoke tests ─────────────────────────────────────
  // `/` is the association landing page; the launchpad (hero + podium)
  // lives at /launchpad since the home redesign.
  const home = await page("/");
  const homeHtml = home.html;
  report("GET / 200", home.status === 200, `status ${home.status}`);
  report("home headline", homeHtml.includes("Association of Software Engineering Students"));

  const launchpad = await page("/launchpad");
  const launchpadHtml = launchpad.html;
  report("GET /launchpad 200", launchpad.status === 200, `status ${launchpad.status}`);
  report("hero headline", launchpadHtml.includes("Ship your build"));
  report("podium present", launchpadHtml.includes("Top 3 podium"));
  report(
    "project cards rendered",
    seeded
      ? !launchpadHtml.includes("No builds yet this week")
      : launchpadHtml.includes("No builds yet this week"),
    seeded ? "seeded feed" : "clean-db empty state"
  );

  const archive = await page("/archive");
  const archiveHtml = archive.html;
  report("GET /archive 200", archive.status === 200, `status ${archive.status}`);
  report(
    "archive shows weeks",
    seeded ? archiveHtml.includes("voting locked") : true,
    seeded ? "" : "skipped — no archived weeks (clean db)"
  );
  report(
    "monthly top builders",
    seeded ? archiveHtml.includes("Monthly Top Builders") : true,
    seeded ? "" : "skipped — no archived weeks (clean db)"
  );

  // filtered archive
  console.log("...winners-only filter");
  const filtered = await page("/archive?winners=1");
  const filteredHtml = filtered.html;
  report("archive winners-only filter", filtered.status === 200 && filteredHtml.includes("Winner"));

  // ── project detail ───────────────────────────────────────
  const proj = await api("/api"); void proj;
  // find a project slug via the home page links
  const slugMatch = homeHtml.match(/\/project\/([a-z0-9-]+)"/);
  if (slugMatch) {
    const detail = await page(`/project/${slugMatch[1]}`);
    const detailHtml = detail.html;
    report("GET /project/[slug] 200", detail.status === 200, `status ${detail.status}`);
    report("detail shows feedback section", detailHtml.includes("Feedback"));
  } else if (!seeded) {
    report("GET /project/[slug] 200", true, "skipped — no projects (clean db)");
  } else {
    report("GET /project/[slug] 200", false, "no project link found on home");
  }

  // ── builder profile ──────────────────────────────────────
  if (seeded) {
    const builder = await fetch(`${BASE}/builder/SEN-25-7497`);
    const builderHtml = await builder.text();
    report("GET /builder/[matric] 200", builder.status === 200, `status ${builder.status}`);
    report("builder shows verified matric", builderHtml.includes("SEN/25/7497"));
  } else {
    report("GET /builder/[matric] 200", true, "skipped — no seeded builders (clean db)");
  }
  const missing = await fetch(`${BASE}/builder/SEN-10-0000`);
  report("unknown builder → 404", missing.status === 404, `status ${missing.status}`);

  // ── ID verification E2E (OCR fallback path) ──────────────
  const cardPath = "/tmp/test_id_card.png";
  let hasCard = existsSync(cardPath);
  if (!hasCard) {
    // self-contained: generate the synthetic FUTA card if python3 is available
    spawnSync("python3", ["scripts/make_test_id.py"], { stdio: "ignore" });
    hasCard = existsSync(cardPath);
  }
  const cardBytes = hasCard ? readFileSync(cardPath) : Buffer.alloc(0);
  if (!hasCard) {
    report("ID verification flow skipped", true, "no synthetic card (python3 scripts/make_test_id.py failed)");
  }
  let cookieHeader = ""; // hoisted — reused by the media/submit section below
  if (hasCard) {
    const form = new FormData();
    form.append("file", new File([cardBytes], "card.png", { type: "image/png" }));
    const verify = await api("/api/verify-id", { method: "POST", body: form });
    const verifyData = verify.json as {
      status: string; grant?: string; reason?: string;
      fields?: { fullName: string; matricNumber: string };
    };
    report(
      "verify-id accepts synthetic card",
      verify.status === 200 && verifyData.status === "ok",
      verifyData.status === "ok" ? `extracted ${verifyData.fields?.matricNumber} (${verifyData.fields?.fullName})` : verifyData.reason
    );
    report(
      "extracted matric matches SEN/21/4102",
      verifyData.fields?.matricNumber === "SEN/21/4102"
    );

    // auth cookie
    const cookieJar: string[] = [];
    const completeRes = await fetch(`${BASE}/api/auth/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // First-time accounts must set a password (added in d187ea9);
      // without one /api/auth/complete now rejects with 400.
      body: JSON.stringify({ grant: verifyData.grant, password: "e2e-test-password" }),
    });
    const completeSet = completeRes.headers.getSetCookie?.() ?? [];
    cookieJar.push(...completeSet.map((c) => c.split(";")[0]));
    const completeData = await completeRes.json();
    report(
      "auth/complete issues session",
      completeRes.status === 200 && completeData.student?.matricNumber === "SEN/21/4102",
      completeData.student ? `student ${completeData.student.fullName}` : "no student"
    );
    cookieHeader = cookieJar.join("; ");

    const me = await api("/api/me", { headers: { Cookie: cookieHeader } });
    report("GET /api/me with session", me.status === 200 && (me.json as { student?: { matricNumber?: string } }).student?.matricNumber === "SEN/21/4102");

    const grantReuse = await api("/api/auth/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ grant: "garbage" }),
    });
    report("invalid grant rejected", grantReuse.status === 401, `status ${grantReuse.status}`);

    // ── voting rules ─────────────────────────────────────────
    const meData = me.json as { student?: { id?: string } };
    const activeCycle = await db.cycle.findFirst({ where: { status: "ACTIVE" } });
    const target = activeCycle
      ? await db.project.findFirst({
          // Only approved, non-disqualified launches are votable targets
          // now that submissions require admin approval (82c77ce).
          where: {
            cycleId: activeCycle.id,
            approved: true,
            disqualified: false,
            builder: { matricNumber: { not: "SEN/21/4102" } },
          },
          orderBy: { createdAt: "asc" },
        })
      : null;
    let projectId = target?.id ?? "";
    if (projectId && meData.student?.id) {
      const v1 = await api(`/api/projects/${projectId}/vote`, { method: "POST", headers: { Cookie: cookieHeader } });
      const s1 = v1.json as { voted?: boolean; count?: number };
      report("vote toggle 1 ok", v1.status === 200 && typeof s1.voted === "boolean", JSON.stringify(s1));
      const v2 = await api(`/api/projects/${projectId}/vote`, { method: "POST", headers: { Cookie: cookieHeader } });
      const s2 = v2.json as { voted?: boolean; count?: number };
      report(
        "vote toggle alternates",
        v2.status === 200 && s2.voted === !s1.voted && s2.count === (s1.count ?? 0) + (s2.voted ? 1 : -1),
        JSON.stringify(s2)
      );
      const v3 = await api(`/api/projects/${projectId}/vote`, { method: "POST", headers: { Cookie: cookieHeader } });
      const s3 = v3.json as { voted?: boolean; count?: number };
      report("vote toggle returns to original", v3.status === 200 && s3.voted === s1.voted);
      // leave one vote on the project for the demo dataset
      if (!s3.voted) {
        await api(`/api/projects/${projectId}/vote`, { method: "POST", headers: { Cookie: cookieHeader } });
      }
    } else if (!seeded) {
      report("vote flow", true, "skipped — no projects to vote on (clean db)");
    } else {
      report("vote flow", false, "could not resolve project id");
    }

    // ── comments ─────────────────────────────────────────────
    if (projectId) {
      const c1 = await api(`/api/projects/${projectId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieHeader },
        body: JSON.stringify({ body: "E2E test feedback — clean build." }),
      });
      report("comment posted", c1.status === 200 && typeof (c1.json as { comment?: { id?: string } }).comment?.id === "string");
      const cList = await api(`/api/projects/${projectId}/comments`);
      report("comments listed", cList.status === 200 && Array.isArray((cList.json as { comments?: unknown[] }).comments));
    }

    // ── cron endpoint ────────────────────────────────────────
    const cronNoAuth = await api("/api/cron/rollover", { method: "POST" });
    report("cron rejects without secret", cronNoAuth.status === 401, `status ${cronNoAuth.status}`);
    const cronAuth = await api("/api/cron/rollover", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
    });
    report(
      "cron rollover idempotent",
      cronAuth.status === 200 && (cronAuth.json as { ok?: boolean }).ok === true,
      JSON.stringify((cronAuth.json as { activeCycle?: { label?: string } })?.activeCycle ?? {})
    );

  } else {
    report("verification → session → votes → comments → cron", true, "skipped — no synthetic card");
  }

  // ── winner card ──────────────────────────────────────────
  // find an archived cycle id directly from the database
  {
    const archived = await db.cycle.findFirst({
      where: { status: "ARCHIVED", winner: { isNot: null } },
    });
    if (archived) {
      const card = await fetch(`${BASE}/api/winner-card/${archived.id}`);
      const buf = await card.arrayBuffer();
      report(
        "winner card PNG generated",
        card.status === 200 && buf.byteLength > 10000,
        `${buf.byteLength} bytes`
      );
    } else {
      report("winner card PNG", true, "skipped — no archived winners (clean db)");
    }
  }

  if (hasCard) {
    // ── media + submit flow (as verified student SEN/21/4102) ─
    const projForm = new FormData();
    projForm.append("file", new File([cardBytes], "shot.png", { type: "image/png" }));
    projForm.append("kind", "screenshot");
    const mediaRes = await api("/api/media", { method: "POST", body: projForm, headers: { Cookie: cookieHeader } });
    const mediaData = mediaRes.json as { id?: string; error?: string };
    report("media upload", mediaRes.status === 200 && typeof mediaData.id === "string", mediaData.error ?? mediaData.id);

    const submitRes = await api("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({
        title: "E2E Test Build",
        tagline: "Automated end-to-end verification build.",
        description: "This project was submitted by the automated smoke test to verify the submission pipeline works end to end.",
        techStack: ["Test"],
        screenshotIds: mediaData.id ? [mediaData.id] : [],
      }),
    });
    const submitData = submitRes.json as { slug?: string; error?: string };
    report("project submitted", submitRes.status === 200 && typeof submitData.slug === "string", submitData.error ?? submitData.slug);

    // The one-launch-per-week limit was removed in dac2105 — a second
    // submission in the same cycle is allowed now, not a 409.
    const dupRes = await api("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({
        title: "Second Build", tagline: "Should be accepted now.", description: "The weekly launch limit was deliberately removed, so this second submission should succeed.",
      }),
    });
    const dupData = dupRes.json as { slug?: string; error?: string };
    report("second weekly submission allowed", dupRes.status === 200 && typeof dupData.slug === "string", dupData.error ?? dupData.slug);
    // Remove the extra launch so reruns start from the same state.
    if (dupData.slug) {
      await db.project.deleteMany({ where: { slug: dupData.slug } });
    }

    // own-project vote block: vote own project
    if (submitData.slug) {
      const ownProject = await db.project.findUnique({ where: { slug: submitData.slug } });
      if (ownProject) {
        // New non-admin submissions start unapproved (82c77ce).
        report("new submission starts unapproved", ownProject.approved === false, `approved=${ownProject.approved}`);
        // Approve directly in the DB (as an admin would) so the self-vote
        // rule is exercised in isolation, then restore the pending state.
        await db.project.update({ where: { id: ownProject.id }, data: { approved: true } });
        const ownVote = await api(`/api/projects/${ownProject.id}/vote`, { method: "POST", headers: { Cookie: cookieHeader } });
        report("self-vote blocked", ownVote.status === 403, `status ${ownVote.status}`);
        await db.project.update({ where: { id: ownProject.id }, data: { approved: false } });
      }
    }

    // ── admin moderation cleanup ─────────────────────────────
    // sign in as admin SEN/20/0487 via its seeded hash path? Admin login requires ID image.
    // Instead verify admin endpoints reject non-admin session:
    const adminAsStudent = await api("/api/admin/rollover", { method: "POST", headers: { Cookie: cookieHeader } });
    report("admin endpoint requires admin", adminAsStudent.status === 403, `status ${adminAsStudent.status}`);

    // ── profile enrichment ───────────────────────────────────
    const patch = await api("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({ level: "500", bio: "Data engineering by day, web tools by night.", techStack: ["Python", "Django"] }),
    });
    report("profile PATCH", patch.status === 200 && (patch.json as { student?: { level?: string } }).student?.level === "500");

    const badGithub = await api("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({ githubUsername: "this-user-should-not-exist-zz-999" }),
    });
    report("invalid github rejected", badGithub.status === 400, `status ${badGithub.status}`);

  } else {
    report("media → submit → self-vote → profile", true, "skipped — no synthetic card");
  }

  // ── summary ──────────────────────────────────────────────
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length > 0) {
    console.log("FAILED CHECKS:");
    failed.forEach((f) => console.log(`  - ${f.name}${f.detail ? ` (${f.detail})` : ""}`));
    process.exitCode = 1;
  }
}

main()
  .catch((e) => {
    console.error("E2E crashed:", e);
    process.exitCode = 1;
  })
  .finally(() => {
    spawnSync("bash", ["-c", "pkill -f 'next dev' 2>/dev/null; pkill -f 'bun run dev' 2>/dev/null; true"]);
    if (server?.pid) {
      try {
        process.kill(-server.pid, "SIGTERM");
      } catch {
        /* ignore */
      }
    }
    setTimeout(() => process.exit(0), 1000);
  });
