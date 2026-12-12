import type { Metadata } from "next";
import Link from "next/link";
import { CaretRight, Rocket, SealCheck, Trophy } from "@phosphor-icons/react/ssr";
import { getActiveCycle, cycleLabel } from "@/lib/cycles";
import {
  getMonthlyLeaderboardProjects,
  getRankedProjectsForCycle,
  getRecentWinners,
} from "@/lib/queries";
import { getCurrentStudent } from "@/lib/auth";
import { Hero } from "@/components/hero";
import { HomeLeaderboard } from "@/components/home-leaderboard";
import { RecentWinners } from "@/components/recent-winners";

export const metadata: Metadata = {
  title: "Launchpad · Builder of the Week",
  description:
    "Weekly and monthly Software Engineering project leaderboard at FUTA. Ship your build, earn community upvotes, and claim the week.",
};

export const dynamic = "force-dynamic";

export default async function LaunchpadPage() {
  const student = await getCurrentStudent();
  const cycle = await getActiveCycle();
  const [projects, monthlyProjects, recentWinners] = await Promise.all([
    getRankedProjectsForCycle(cycle.id, student?.id ?? null),
    getMonthlyLeaderboardProjects(cycle.month, cycle.year, student?.id ?? null),
    getRecentWinners(3),
  ]);

  const votingOpen =
    cycle.status === "ACTIVE" && new Date(cycle.endDate).getTime() > Date.now();

  return (
    <div>
      <Hero
        cycleLabel={cycleLabel(cycle)}
        endDate={new Date(cycle.endDate).toISOString()}
        signedIn={Boolean(student)}
        viewerName={student?.fullName ?? null}
        viewerMatric={student?.matricNumber ?? null}
        totalBuilds={projects.length}
      />

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <HomeLeaderboard
          weeklyProjects={projects}
          monthlyProjects={monthlyProjects}
          votingOpen={votingOpen}
          viewerId={student?.id ?? null}
        />

        <RecentWinners winners={recentWinners} />

        {!student ? (
          <div className="glass mt-16 rounded-3xl p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                  How it works
                </p>
                <h2 className="font-display mt-1 text-xl font-bold tracking-tight">
                  From local repo to departmental podium
                </h2>
              </div>
              <Link
                href="/archive"
                className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Browse past weeks <CaretRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                {
                  icon: SealCheck,
                  title: "1. Verify your ID",
                  body: "Snap your FUTA student ID card or 100L JAMB slip. No passwords, just instant verification.",
                },
                {
                  icon: Rocket,
                  title: "2. Launch your build",
                  body: "Add your GitHub repo to auto-fill details, upload screenshots, and publish in seconds.",
                },
                {
                  icon: Trophy,
                  title: "3. Claim the week",
                  body: "Verified students upvote all week. Voting locks Monday 00:00 WAT and the #1 build is crowned.",
                },
              ].map((step) => (
                <div key={step.title} className="rounded-2xl border border-border bg-muted/40 p-5">
                  <step.icon className="h-5 w-5 text-accent" />
                  <p className="mt-3 text-sm font-semibold">{step.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
