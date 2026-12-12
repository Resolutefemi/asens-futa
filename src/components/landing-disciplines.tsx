"use client";

import { useState } from "react";
import { DISCIPLINE_TRACKS } from "@/lib/excos";
import { cn } from "@/lib/utils";

export function LandingDisciplines() {
  const [activeCode, setActiveCode] = useState(DISCIPLINE_TRACKS[0].code);
  const active =
    DISCIPLINE_TRACKS.find((t) => t.code === activeCode) ?? DISCIPLINE_TRACKS[0];

  return (
    <section id="disciplines" className="scroll-mt-20 border-b border-border py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            Six paths
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-4xl">
            One department, many paths
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Wherever you are headed within software engineering, you belong here.
            These are the paths ASENS members build along at FUTA.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Track selector */}
          <div
            role="tablist"
            aria-label="Software engineering disciplines"
            className="grid gap-2 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1"
          >
            {DISCIPLINE_TRACKS.map((track) => {
              const selected = track.code === active.code;
              return (
                <button
                  key={track.code}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveCode(track.code)}
                  className={cn(
                    "flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-left transition-all",
                    selected
                      ? "border-accent/60 bg-accent/10 text-foreground"
                      : "border-border bg-card/60 text-muted-foreground hover:border-border-strong hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "rounded-lg px-2 py-1 font-mono text-[11px] font-semibold tracking-wider",
                      selected
                        ? "bg-accent text-accent-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {track.code}
                  </span>
                  <span className="font-display text-sm font-semibold sm:text-base">
                    {track.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active discipline terminal + description */}
          <div className="glass rounded-3xl p-5 sm:p-7 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-border bg-zinc-950 text-zinc-100">
              <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <span className="font-mono text-xs text-zinc-400">
                  {active.snippetTitle}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400">
                  {active.code}
                </span>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-zinc-300 sm:p-5 sm:text-[13px]">
                <code>{active.snippet.join("\n")}</code>
              </pre>
            </div>

            <div className="mt-5">
              <h3 className="font-display text-lg font-bold tracking-tight sm:text-xl">
                {active.name}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {active.description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
