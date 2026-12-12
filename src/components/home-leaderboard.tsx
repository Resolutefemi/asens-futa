"use client";

import { useState } from "react";
import Link from "next/link";
import { Rocket } from "@phosphor-icons/react/ssr";
import type { RankedProject } from "@/lib/queries";
import { DISCIPLINE_TRACKS } from "@/lib/excos";
import { Podium } from "./podium";
import { LaunchFeed } from "./launch-feed";
import { cn } from "@/lib/utils";

export function HomeLeaderboard({
  weeklyProjects,
  monthlyProjects,
  votingOpen,
  viewerId,
}: {
  weeklyProjects: RankedProject[];
  monthlyProjects: RankedProject[];
  votingOpen: boolean;
  viewerId: string | null;
}) {
  const [board, setBoard] = useState<"weekly" | "monthly">("weekly");
  const [selectedTrack, setSelectedTrack] = useState<string>("");
  const baseProjects = board === "weekly" ? weeklyProjects : monthlyProjects;
  const projects = selectedTrack
    ? baseProjects.filter((p) => p.track === selectedTrack)
    : baseProjects;
  const top3 = projects.slice(0, 3);
  const title = board === "weekly" ? "Weekly Leaderboard" : "Monthly Leaderboard";

  return (
    <div>
      {/* Leaderboard header + Weekly / Monthly toggle */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
            {title}
          </h2>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-subtle">
            Top 3
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Leaderboard timeframe"
          className="inline-flex self-start rounded-full border border-border bg-card p-1 sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={board === "weekly"}
            onClick={() => setBoard("weekly")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
              board === "weekly"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Weekly Leaderboard
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={board === "monthly"}
            onClick={() => setBoard("monthly")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
              board === "monthly"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Monthly Leaderboard
          </button>
        </div>
      </div>

      <Podium
        top3={top3}
        votingOpen={board === "weekly" ? votingOpen : false}
        viewerId={viewerId}
      />

      {/* Track filter pills */}
      <div className="mt-10 flex flex-wrap items-center gap-1.5" aria-label="Filter by track">
        <button
          type="button"
          onClick={() => setSelectedTrack("")}
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
            selectedTrack === ""
              ? "border-foreground bg-foreground text-background"
              : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
          )}
        >
          All tracks
        </button>
        {DISCIPLINE_TRACKS.map((t) => (
          <button
            key={t.code}
            type="button"
            onClick={() => setSelectedTrack(selectedTrack === t.code ? "" : t.code)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              selectedTrack === t.code
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
            )}
          >
            {t.name}
          </button>
        ))}
      </div>

      {/* Ranked feed */}
      <div className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold tracking-tight sm:text-xl">
            {board === "weekly" ? "This Week's Launches" : "This Month's Launches"}
          </h3>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-subtle">
            {projects.length} {projects.length === 1 ? "build" : "builds"} · ranked by upvotes
          </span>
        </div>

        {projects.length === 0 ? (
          <div className="glass flex flex-col items-center gap-3 rounded-3xl border-dashed px-6 py-16 text-center">
            <Rocket className="h-8 w-8 text-subtle" />
            <p className="text-base font-medium">
              {board === "weekly" ? "No builds yet this week" : "No builds yet this month"}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              The podium is wide open. Be the first to launch what you
              shipped and set the bar for the department.
            </p>
            <Link
              href="/submit"
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
            >
              <Rocket className="h-4 w-4" /> Launch the first build
            </Link>
          </div>
        ) : (
          <LaunchFeed
            projects={projects}
            votingOpen={board === "weekly" ? votingOpen : false}
            viewerId={viewerId}
          />
        )}
      </div>
    </div>
  );
}
