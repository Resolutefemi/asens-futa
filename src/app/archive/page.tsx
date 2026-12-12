import { Suspense } from "react";
import { Archive as ArchiveIcon } from "@phosphor-icons/react/ssr";
import { getCurrentStudent } from "@/lib/auth";
import {
  getArchivedProjects,
  getArchiveFacets,
  getMonthlyTopBuilders,
} from "@/lib/queries";
import { cycleLabel, monthName } from "@/lib/cycles";
import { ProjectCard } from "@/components/project-card";
import { MonthlyTopCard } from "@/components/podium";
import { ArchiveFilters } from "@/components/archive-filters";

export const dynamic = "force-dynamic";

export const metadata = { title: "Archive & Hall of Fame" };

function num(v: string | string[] | undefined): number | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

function str(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.trim() ? s.trim() : undefined;
}

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const student = await getCurrentStudent();
  const filters = {
    month: num(sp.month),
    year: num(sp.year),
    week: num(sp.week),
    winnersOnly: (Array.isArray(sp.winners) ? sp.winners[0] : sp.winners) === "1",
    tech: str(sp.tech),
    track: str(sp.track),
  };

  const [{ projects, cycles }, monthly, facets] = await Promise.all([
    getArchivedProjects(filters, student?.id ?? null),
    getMonthlyTopBuilders(),
    getArchiveFacets(),
  ]);

  const hasFilters =
    filters.month || filters.year || filters.week || filters.winnersOnly || filters.tech || filters.track;

  // Group projects by cycle for clean browsing
  const groups = cycles
    .map((c) => ({ cycle: c, items: projects.filter((p) => p.cycle.id === c.id) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8 flex flex-col items-start gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            The Archive
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Every locked week lives here, with winners crowned and votes frozen. The
            current race is on the launchpad.
          </p>
        </div>
        <p className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          <ArchiveIcon className="h-3.5 w-3.5" /> {cycles.length} archived{" "}
          {cycles.length === 1 ? "week" : "weeks"}
        </p>
      </div>

      <Suspense>
        <ArchiveFilters
          years={facets.years}
          months={facets.months}
          weeks={facets.weeks}
          techs={facets.techs}
        />
      </Suspense>

      {monthly.length > 0 && (
        <section className="mt-10" aria-label="Monthly top builders">
          <h2 className="font-display mb-4 text-lg font-medium tracking-tight">Monthly Top Builders</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {monthly.map((m) => (
              <MonthlyTopCard key={`${m.year}-${m.month}`} item={m} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-12 flex flex-col gap-10">
        {groups.length === 0 ? (
          <div className="glass flex flex-col items-center gap-3 rounded-3xl border-dashed px-6 py-16 text-center">
            <ArchiveIcon className="h-8 w-8 text-subtle" />
            <p className="text-base font-medium">
              {hasFilters ? "Nothing matches those filters" : "No archived weeks yet"}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try clearing a filter or two. The archive only holds completed weekly cycles."
                : "The first weekly cycle is still running. Once it locks on Monday, it moves here."}
            </p>
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.cycle.id} aria-label={cycleLabel({ ...g.cycle, startDate: new Date() })}>
              <div className="mb-4 flex items-center justify-between border-b border-border pb-2">
                <h2 className="font-display font-mono text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  {monthName(g.cycle.month)} {g.cycle.year}
                </h2>
                <span className="font-mono text-[11px] text-subtle">
                  {g.items.length} {g.items.length === 1 ? "build" : "builds"} · voting locked
                </span>
              </div>
              <div className="flex flex-col gap-4">
                {g.items.map((p, i) => (
                  <ProjectCard
                    key={p.id}
                    project={p}
                    rank={i + 1}
                    votingOpen={false}
                    viewerId={student?.id ?? null}
                    showWinner
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
