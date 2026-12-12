"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import {
  CaretLeft,
  CaretRight,
  CheckCircle,
  CircleNotch,
  Eye,
  GithubLogo,
  Globe,
  ImageSquare,
  MagicWand,
  PencilSimple,
  Plus,
  Rocket,
  X,
} from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";
import { uploadImage } from "@/lib/client-image";
import { mediaUrl } from "@/lib/media-url";
import { DISCIPLINE_TRACKS } from "@/lib/excos";
import { ProjectCard } from "./project-card";

type Shot = { id: string; url: string };

const SUGGESTED_TAGS = [
  "Next.js",
  "React",
  "TypeScript",
  "Tailwind",
  "Python",
  "Node.js",
  "Postgres",
  "Prisma",
  "Flutter",
  "FastAPI",
  "Go",
  "Docker",
];

export type SubmitBuilderPreview = {
  id: string;
  fullName: string;
  matricNumber: string;
  level: string | null;
  avatarMediaId: string | null;
};

export type InitialProjectData = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  track?: string | null;
  demoUrl: string | null;
  repoUrl: string | null;
  techStack: string[];
  thumbnailMediaId: string | null;
  screenshotIds: string[];
};

export function SubmitForm({
  cycleLabel,
  builder,
  initialProject,
}: {
  cycleLabel: string;
  builder: SubmitBuilderPreview;
  initialProject?: InitialProjectData;
}) {
  const router = useRouter();
  const isEdit = Boolean(initialProject);

  const [title, setTitle] = useState(initialProject?.title ?? "");
  const [tagline, setTagline] = useState(initialProject?.tagline ?? "");
  const [description, setDescription] = useState(initialProject?.description ?? "");
  const [descTab, setDescTab] = useState<"write" | "preview">("write");
  const [demoUrl, setDemoUrl] = useState(initialProject?.demoUrl ?? "");
  const [repoUrl, setRepoUrl] = useState(initialProject?.repoUrl ?? "");
  const [track, setTrack] = useState<string>(initialProject?.track ?? "");
  const [tags, setTags] = useState<string[]>(initialProject?.techStack ?? []);
  const [tagInput, setTagInput] = useState("");
  const [thumbnail, setThumbnail] = useState<Shot | null>(
    initialProject?.thumbnailMediaId
      ? {
          id: initialProject.thumbnailMediaId,
          url: mediaUrl(initialProject.thumbnailMediaId) ?? initialProject.thumbnailMediaId,
        }
      : null
  );
  const [shots, setShots] = useState<Shot[]>(
    (initialProject?.screenshotIds ?? []).map((id) => ({
      id,
      url: mediaUrl(id) ?? id,
    }))
  );

  const [busy, setBusy] = useState(false);
  const [submittedSlug, setSubmittedSlug] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fetchingRepo, setFetchingRepo] = useState(false);
  const [repoNotice, setRepoNotice] = useState("");
  const [thumbDrag, setThumbDrag] = useState(false);
  const [shotDrag, setShotDrag] = useState(false);
  const [error, setError] = useState("");

  function addTagValue(raw: string) {
    const t = raw.trim();
    if (!t) return;
    if (tags.length >= 8) {
      setError("Up to 8 tech tags.");
      return;
    }
    if (t.length > 24) {
      setError("Tech tags must be 24 characters or fewer.");
      return;
    }
    if (!tags.some((x) => x.toLowerCase() === t.toLowerCase())) {
      setTags((x) => [...x, t]);
    }
    setError("");
  }

  function addTag() {
    addTagValue(tagInput);
    setTagInput("");
  }

  async function handleThumbFile(f: File) {
    setUploading(true);
    setError("");
    const res = await uploadImage(f, "thumbnail");
    setUploading(false);
    if ("error" in res) setError(res.error);
    else setThumbnail(res);
  }

  async function handleShotFiles(files: File[]) {
    const imageFiles = files.filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) return;
    if (shots.length + imageFiles.length > 3) {
      setError("Up to 3 screenshots.");
      return;
    }
    setUploading(true);
    setError("");
    for (const f of imageFiles) {
      const res = await uploadImage(f, "screenshot");
      if ("error" in res) {
        setError(res.error);
        break;
      }
      setShots((s) => [...s, res]);
    }
    setUploading(false);
  }

  function moveShot(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= shots.length) return;
    setShots((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  async function autofillFromGithub(urlValue: string) {
    const trimmed = urlValue.trim();
    if (!/^https?:\/\/(www\.)?github\.com\/[^/]+\/[^/]+/i.test(trimmed)) return;
    setFetchingRepo(true);
    setRepoNotice("");
    try {
      const res = await fetch(`/api/github-repo?url=${encodeURIComponent(trimmed)}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        repo?: {
          name?: string;
          description?: string | null;
          homepage?: string | null;
          tags?: string[];
        };
      };
      if (!data.repo) return;
      if (!title.trim() && data.repo.name) {
        setTitle(data.repo.name.slice(0, 80));
      }
      if (!tagline.trim() && data.repo.description) {
        setTagline(data.repo.description.slice(0, 120));
      }
      if (!demoUrl.trim() && data.repo.homepage) {
        setDemoUrl(data.repo.homepage);
      }
      if (data.repo.tags && data.repo.tags.length > 0) {
        setTags((prev) => {
          const merged = [...prev];
          for (const t of data.repo!.tags!) {
            if (merged.length >= 8) break;
            if (t.length <= 24 && !merged.some((x) => x.toLowerCase() === t.toLowerCase())) {
              merged.push(t);
            }
          }
          return merged;
        });
      }
      setRepoNotice("Auto-filled details from GitHub.");
    } catch {
      // silent fail
    } finally {
      setFetchingRepo(false);
    }
  }

  async function submit() {
    setError("");
    if (title.trim().length < 3) return setError("Give your build a title (3+ characters).");
    if (tagline.trim().length < 5) return setError("Add a one-line tagline (5+ characters).");
    if (description.trim().length < 30)
      return setError("Describe the build in at least 30 characters.");

    setBusy(true);
    try {
      const endpoint = isEdit ? `/api/projects/${initialProject!.id}` : "/api/projects";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          tagline: tagline.trim(),
          description: description.trim(),
          track: track || undefined,
          demoUrl: demoUrl.trim() || undefined,
          repoUrl: repoUrl.trim() || undefined,
          techStack: tags,
          thumbnailMediaId: thumbnail?.id ?? undefined,
          screenshotIds: shots.map((s) => s.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not submit the project.");
        return;
      }
      if (!isEdit && data.approved === false) {
        setSubmittedSlug(data.slug);
        router.refresh();
        return;
      }
      router.push(`/project/${data.slug}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const titleOk = title.trim().length >= 3;
  const taglineOk = tagline.trim().length >= 5;
  const descOk = description.trim().length >= 30;
  const ready = titleOk && taglineOk && descOk;

  if (submittedSlug) {
    return (
      <div className="glass mx-auto max-w-xl rounded-3xl p-8 text-center">
        <CheckCircle className="mx-auto h-10 w-10 text-emerald-500" weight="fill" />
        <h2 className="font-display mt-4 text-2xl font-bold tracking-tight">
          Project submitted for verification
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Your build has been received and will soon be verified. As soon as the
          admin approves it, it will appear live on the Launchpad.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/project/${submittedSlug}`)}
            className="liquid-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            Preview submission
          </button>
          <button
            type="button"
            onClick={() => router.push("/launchpad")}
            className="glass-btn inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-medium"
          >
            Back to Launchpad
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.25fr_0.9fr] lg:items-start">
      {/* Left column: Form steps */}
      <div className="flex flex-col gap-5">
        {/* 1. Links & GitHub Auto-fill */}
        <section className="glass rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              1. Links & Auto-fill
            </h2>
            {fetchingRepo ? (
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-subtle">
                <CircleNotch className="h-3.5 w-3.5 animate-spin" /> Reading repo...
              </span>
            ) : repoNotice ? (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-accent">
                <MagicWand className="h-3.5 w-3.5" /> {repoNotice}
              </span>
            ) : null}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                <GithubLogo className="h-3.5 w-3.5" /> GitHub Repo URL
              </span>
              <input
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData("text");
                  if (pasted) setTimeout(() => autofillFromGithub(pasted), 50);
                }}
                onBlur={() => autofillFromGithub(repoUrl)}
                placeholder="https://github.com/you/repo"
                className="frost-pill"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                <Globe className="h-3.5 w-3.5" /> Live Demo URL
              </span>
              <input
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://yourbuild.vercel.app"
                className="frost-pill"
              />
            </label>
          </div>
        </section>

        {/* 2. Core Details */}
        <section className="glass rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            2. Project Details
          </h2>

          <label className="mt-4 block">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
              Project title
            </span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. CoursePadi"
              maxLength={80}
              className="frost-pill"
            />
          </label>

          <label className="mt-4 block">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
              One-line tagline
            </span>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Past questions, solved together."
              maxLength={120}
              className="frost-pill"
            />
          </label>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                Description (Markdown supported)
              </span>
              <div className="inline-flex rounded-full border border-border p-0.5">
                <button
                  type="button"
                  onClick={() => setDescTab("write")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                    descTab === "write"
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <PencilSimple className="h-3 w-3" /> Write
                </button>
                <button
                  type="button"
                  onClick={() => setDescTab("preview")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                    descTab === "preview"
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Eye className="h-3 w-3" /> Preview
                </button>
              </div>
            </div>

            {descTab === "write" ? (
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={6}
                maxLength={4000}
                placeholder="What problem does it solve, how did you build it, and what did you learn?"
                className="frost-pill w-full resize-y rounded-2xl px-4 py-3 text-sm"
              />
            ) : (
              <div className="min-h-[156px] rounded-2xl border border-border bg-muted/40 p-4 text-sm leading-relaxed [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc">
                {description.trim() ? (
                  <ReactMarkdown>{description}</ReactMarkdown>
                ) : (
                  <p className="text-subtle">Nothing to preview yet.</p>
                )}
              </div>
            )}
            <span className="mt-1 block text-right font-mono text-[11px] text-subtle">
              {description.length}/4000
            </span>
          </div>

          {/* Track */}
          <div className="mt-4">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
              Track (optional)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DISCIPLINE_TRACKS.map((t) => {
                const selected = track === t.code;
                return (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => setTrack(selected ? "" : t.code)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      selected
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                    )}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tech Stack */}
          <div className="mt-3">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
              Tech stack (max 8)
            </span>
            <div className="frost-pill flex flex-wrap items-center gap-1.5 !py-2">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-0.5 font-mono text-[11px]"
                >
                  {t}
                  <button
                    type="button"
                    onClick={() => setTags((x) => x.filter((y) => y !== t))}
                    aria-label={`Remove ${t}`}
                    className="text-subtle hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                onBlur={addTag}
                placeholder={tags.length === 0 ? "Next.js, Postgres, Tailwind..." : "Add tag"}
                className="min-w-[120px] flex-1 bg-transparent text-sm outline-none"
                maxLength={24}
              />
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {SUGGESTED_TAGS.filter(
                (s) => !tags.some((t) => t.toLowerCase() === s.toLowerCase())
              ).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addTagValue(s)}
                  className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Media */}
        <section className="glass rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            3. Media
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setThumbDrag(true);
              }}
              onDragLeave={() => setThumbDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setThumbDrag(false);
                const f = e.dataTransfer.files?.[0];
                if (f && f.type.startsWith("image/")) void handleThumbFile(f);
              }}
              className={cn(
                "glass col-span-2 flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-dashed text-center transition-colors",
                thumbDrag ? "border-accent bg-accent/5" : "hover:border-foreground/40"
              )}
            >
              {thumbnail ? (
                <img
                  src={thumbnail.url}
                  alt="Project thumbnail"
                  className="h-full w-full rounded-2xl object-cover"
                />
              ) : (
                <>
                  <ImageSquare className="h-5 w-5 text-subtle" />
                  <span className="px-3 font-mono text-[10px] uppercase tracking-wider text-subtle">
                    Drop or click thumbnail
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void handleThumbFile(f);
                }}
                className="hidden"
                aria-label="Upload thumbnail"
              />
            </label>

            {shots.map((s, idx) => (
              <div
                key={s.id}
                className="relative col-span-1 aspect-[4/3] overflow-hidden rounded-2xl border border-border"
              >
                <img src={s.url} alt={`Screenshot ${idx + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setShots((x) => x.filter((y) => y.id !== s.id))}
                  aria-label="Remove screenshot"
                  className="absolute right-1.5 top-1.5 rounded-full bg-background/90 p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
                {shots.length > 1 && (
                  <div className="absolute bottom-1.5 left-1.5 flex gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveShot(idx, -1)}
                      aria-label="Move screenshot left"
                      className="rounded-full bg-background/90 p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                    >
                      <CaretLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === shots.length - 1}
                      onClick={() => moveShot(idx, 1)}
                      aria-label="Move screenshot right"
                      className="rounded-full bg-background/90 p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                    >
                      <CaretRight className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            ))}

            {shots.length < 3 && (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setShotDrag(true);
                }}
                onDragLeave={() => setShotDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setShotDrag(false);
                  void handleShotFiles(Array.from(e.dataTransfer.files ?? []));
                }}
                className={cn(
                  "glass col-span-1 flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-dashed text-center transition-colors",
                  shotDrag ? "border-accent bg-accent/5" : "hover:border-foreground/40"
                )}
              >
                <Plus className="h-5 w-5 text-subtle" />
                <span className="px-2 font-mono text-[9px] uppercase tracking-wider text-subtle">
                  Drop shot
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    void handleShotFiles(files);
                  }}
                  className="hidden"
                  aria-label="Add screenshots"
                />
              </label>
            )}
          </div>
          <p className="mt-3 font-mono text-[11px] text-subtle">
            Thumbnail + up to 3 reorderable screenshots · stored on Cloudinary
          </p>
        </section>
      </div>

      {/* Right column: Sticky Live Preview + Checklist + Launch CTA */}
      <aside className="flex flex-col gap-5 lg:sticky lg:top-20">
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
            Live launchpad preview
          </span>
          <div className="pointer-events-none">
            <ProjectCard
              project={{
                id: initialProject?.id ?? "preview",
                slug: initialProject?.slug ?? "preview",
                title: title.trim() || "Your Project Title",
                tagline: tagline.trim() || "Your one-line tagline will appear here.",
                description: description.trim(),
                track: track || null,
                techStack: tags,
                demoUrl: demoUrl.trim() || null,
                repoUrl: repoUrl.trim() || null,
                thumbnailMediaId: thumbnail?.id ?? null,
                screenshotIds: shots.map((s) => s.id),
                createdAt: new Date(),
                disqualified: false,
                voteCount: 1,
                hasVoted: false,
                builder,
                cycle: {
                  id: "preview",
                  weekNumber: 1,
                  month: 1,
                  year: 2026,
                  status: "ACTIVE",
                  startDate: new Date(),
                  endDate: new Date(),
                },
              }}
              rank={1}
              votingOpen={false}
              viewerId={null}
            />
          </div>
        </div>

        <div className="glass rounded-3xl p-5">
          <p className="font-display text-sm font-semibold">Launch readiness</p>
          <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
            <li className="flex items-center gap-2">
              <CheckCircle className={cn("h-4 w-4", titleOk ? "text-accent" : "text-subtle")} />
              Title (3+ characters)
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className={cn("h-4 w-4", taglineOk ? "text-accent" : "text-subtle")} />
              Tagline (5+ characters)
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className={cn("h-4 w-4", descOk ? "text-accent" : "text-subtle")} />
              Description (30+ characters)
            </li>
          </ul>

          {error && (
            <p className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={submit}
            disabled={busy || !ready}
            className={cn(
              "mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-all active:scale-[0.99]",
              ready
                ? "bg-accent text-accent-foreground hover:opacity-90"
                : "cursor-not-allowed bg-muted text-subtle"
            )}
          >
            {busy ? (
              <>
                <CircleNotch className="h-4 w-4 animate-spin" />
                {isEdit ? "Saving..." : "Launching..."}
              </>
            ) : (
              <>
                <Rocket className="h-4 w-4" />
                {isEdit ? "Save changes" : `Launch into ${cycleLabel}`}
              </>
            )}
          </button>

          {uploading && (
            <p className="mt-3 flex items-center justify-center gap-2 font-mono text-[11px] text-subtle">
              <CircleNotch className="h-3.5 w-3.5 animate-spin" /> Uploading images...
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
