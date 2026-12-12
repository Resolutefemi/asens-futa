import Link from "next/link";
import { Archive, Plus, Rocket, User, Users } from "@phosphor-icons/react/ssr";
import { Countdown } from "./countdown";
import { VerifyModalTrigger } from "./verify-modal";

export function Hero({
  cycleLabel,
  endDate,
  signedIn,
  viewerName,
  viewerMatric,
  totalBuilds,
}: {
  cycleLabel: string;
  endDate: string;
  signedIn: boolean;
  viewerName?: string | null;
  viewerMatric?: string | null;
  totalBuilds: number;
}) {
  if (signedIn && viewerName && viewerMatric) {
    const firstName = viewerName.split(" ")[0];
    const profileHref = `/builder/${viewerMatric.replaceAll("/", "-")}`;

    return (
      <section className="border-b border-border bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="glass flex flex-col justify-between gap-6 rounded-3xl p-6 sm:p-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Welcome back, {firstName}.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Ready to ship something new or back your favorite Software Engineering builds this week?
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link
                  href="/submit"
                  className="liquid-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
                >
                  <Plus className="h-4 w-4" weight="bold" />
                  Launch a build
                </Link>
                <Link
                  href={profileHref}
                  className="glass-btn inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-medium"
                >
                  <User className="h-4 w-4" />
                  My profile
                </Link>
                <Link
                  href="/builders"
                  className="glass-btn inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-medium"
                >
                  <Users className="h-4 w-4" />
                  Leaderboard
                </Link>
              </div>
            </div>

            <div className="shrink-0">
              <Countdown endDate={endDate} cycleLabel={cycleLabel} />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="hero-grid border-b border-border">
      <div className="mx-auto flex max-w-4xl flex-col items-center px-4 pb-14 pt-14 text-center sm:px-6 sm:pb-20 sm:pt-20">
        <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
          Ship your build.
          <br />
          Claim the week.
        </h1>

        <p className="mt-5 max-w-xl text-balance text-sm leading-relaxed text-muted-foreground sm:text-base">
          The official Software Engineering launchpad at FUTA. Share what you
          built, earn community upvotes, and climb the weekly podium.
        </p>

        <div className="mt-8">
          <Countdown endDate={endDate} cycleLabel={cycleLabel} />
        </div>

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <Link
            href="/submit"
            className="liquid-btn group inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
          >
            <Rocket className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5" />
            Launch a Project
          </Link>
          <VerifyModalTrigger className="glass glass-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium" />
          <Link
            href="/archive"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Archive className="h-4 w-4" />
            Archive
          </Link>
        </div>
      </div>
    </section>
  );
}
