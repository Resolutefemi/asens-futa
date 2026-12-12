"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle,
  CircleNotch,
  ShieldCheck,
  Trash,
} from "@phosphor-icons/react/ssr";
import type { RankedProject } from "@/lib/queries";
import { Avatar } from "./avatar";

export function AdminLandingPanel({
  adminName,
  pendingProjects,
  liveProjects,
}: {
  adminName: string;
  pendingProjects: RankedProject[];
  liveProjects: RankedProject[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function approveProject(id: string) {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: true }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Could not approve project.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteProject(id: string, title: string) {
    if (!confirm(`Delete "${title}" permanently?`)) return;
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/projects/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Could not delete project.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="border-b border-border bg-card/60 py-10 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="glass rounded-3xl border-amber-500/30 p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <ShieldCheck className="h-5 w-5" weight="fill" />
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber-400">
                  Admin Workspace · {adminName}
                </p>
                <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
                  Project Verification &amp; Moderation
                </h2>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
              <span className="rounded-full border border-border bg-muted px-3 py-1">
                {pendingProjects.length} pending
              </span>
              <span className="rounded-full border border-border bg-muted px-3 py-1">
                {liveProjects.length} live this week
              </span>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-400">
              {error}
            </p>
          )}

          {/* Pending Approvals */}
          <div className="mt-6">
            <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Pending Approvals ({pendingProjects.length})
            </h3>
            {pendingProjects.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                No pending submissions right now.
              </p>
            ) : (
              <div className="mt-3 grid gap-3">
                {pendingProjects.map((p) => {
                  const busy = busyId === p.id;
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-muted/40 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          name={p.builder.fullName}
                          mediaId={p.builder.avatarMediaId}
                          className="h-10 w-10 shrink-0 text-xs"
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/project/${p.slug}`}
                            className="inline-flex items-center gap-1 font-display text-sm font-bold hover:underline"
                          >
                            <span className="truncate">{p.title}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                          <p className="truncate text-xs text-muted-foreground">
                            {p.tagline}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-subtle">
                            {p.builder.fullName} · {p.builder.matricNumber}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => approveProject(p.id)}
                          className="liquid-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50"
                        >
                          {busy ? (
                            <CircleNotch className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle className="h-3.5 w-3.5 text-emerald-400" weight="fill" />
                          )}
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => deleteProject(p.id, p.title)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                        >
                          <Trash className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Approved Projects */}
          {liveProjects.length > 0 && (
            <div className="mt-8">
              <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                Live This Week ({liveProjects.length})
              </h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {liveProjects.map((p) => {
                  const busy = busyId === p.id;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/project/${p.slug}`}
                          className="block truncate font-display text-sm font-semibold hover:underline"
                        >
                          {p.title}
                        </Link>
                        <p className="truncate font-mono text-[11px] text-subtle">
                          {p.builder.fullName} · {p.voteCount} votes
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => deleteProject(p.id, p.title)}
                        aria-label={`Delete ${p.title}`}
                        className="shrink-0 rounded-full border border-red-500/30 bg-red-500/10 p-2 text-red-400 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                      >
                        {busy ? (
                          <CircleNotch className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
