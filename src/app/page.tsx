import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CaretRight,
  ChatCircleDots,
  Code,
  Compass,
  Rocket,
  Sparkle,
  TerminalWindow,
  Trophy,
  UsersThree,
} from "@phosphor-icons/react/ssr";
import { getActiveCycle, cycleLabel } from "@/lib/cycles";
import { getRankedProjectsForCycle } from "@/lib/queries";
import { getCurrentStudent } from "@/lib/auth";
import { EXCO_MEMBERS } from "@/lib/excos";
import { Countdown } from "@/components/countdown";
import { ProjectCard } from "@/components/project-card";
import { LandingDisciplines } from "@/components/landing-disciplines";
import { VerifyModalTrigger } from "@/components/verify-modal";

export const dynamic = "force-dynamic";

const EVENTS = [
  {
    tag: "Learn · On campus",
    icon: BookOpen,
    title: "Academic Tutorials & Study Groups",
    body: "Peer-led tutorials on the courses that trip people up, plus exam prep and study circles so no Software Engineering student at FUTA has to struggle alone.",
  },
  {
    tag: "Mentorship",
    icon: Briefcase,
    title: "Industry Mentorship & Career Talks",
    body: "Engineers, founders and researchers sit down with members for CV reviews, portfolio critiques, interview prep and honest conversations about the path into tech.",
  },
  {
    tag: "Bootcamps",
    icon: Code,
    title: "Tech Bootcamps & Coding Workshops",
    body: "Hands-on sessions led by our Director of Software, taking members from first commit to deployed project across web, mobile, cloud and AI tracks.",
  },
  {
    tag: "Flagship",
    icon: Trophy,
    title: "Annual Hackathon & Tech Week",
    body: "Our flagship event. A week of talks, workshops, exhibitions and a build sprint where teams ship a working product against the clock — with prizes on the line.",
  },
];

const CHANNELS = [
  {
    name: "WhatsApp",
    detail: "Course & general group chats",
  },
  {
    name: "Discord",
    detail: "Study rooms, build channels & voice",
  },
  {
    name: "Telegram",
    detail: "Announcements & resource drops",
  },
  {
    name: "X (Twitter)",
    detail: "@asensfuta",
  },
  {
    name: "Instagram",
    detail: "@asensfuta",
  },
  {
    name: "LinkedIn",
    detail: "ASENS FUTA Chapter",
  },
];

export default async function HomePage() {
  const student = await getCurrentStudent();
  const cycle = await getActiveCycle();
  const projects = await getRankedProjectsForCycle(cycle.id, student?.id ?? null);

  const votingOpen =
    cycle.status === "ACTIVE" && new Date(cycle.endDate).getTime() > Date.now();
  const topProjects = projects.slice(0, 3);

  return (
    <div>
      {/* 1. Hero */}
      <section id="top" className="hero-grid border-b border-border">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
              Association of Software Engineering Students · FUTA
            </div>

            <h1 className="font-display mt-5 text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] sm:text-6xl">
              The home of software engineering at FUTA.
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              We are the students who design the systems, ship the apps and build
              the future of software — one department, one community. ASENS exists
              so that nobody here has to build alone.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/launchpad"
                className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-all hover:opacity-90 active:scale-[0.98]"
              >
                <Rocket className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5" />
                Builder of the Week
              </Link>
              <Link
                href="/submit"
                className="glass glass-btn inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
              >
                Launch a Project
              </Link>
              <a
                href="#excos"
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Meet the Excos <CaretRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Interactive chapter card */}
          <div className="lg:col-span-5">
            <div className="glass rounded-3xl p-4 sm:p-5">
              <div className="overflow-hidden rounded-2xl border border-border bg-zinc-950 text-zinc-100">
                <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <span className="font-mono text-xs text-zinc-400">chapter.ts</span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400">
                    LIVE
                  </span>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-zinc-300 sm:p-5 sm:text-[13px]">
                  <code>{`const chapter = {
  name: "ASENS",
  campus: "Akure, Ondo",
  tracks: 6,
  builds: ["people", "products"],
  thisWeek: ${projects.length} ${projects.length === 1 ? '"project"' : '"projects"'}
};`}</code>
                </pre>
                <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.02] px-4 py-2.5 font-mono text-[11px] text-zinc-400">
                  <span>ASENS · Akure, Nigeria</span>
                  <Link
                    href="/launchpad"
                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                  >
                    Open Launchpad <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live Builder of the Week Spotlight */}
      <section className="border-b border-border bg-card/40 py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="glass flex flex-col justify-between gap-6 rounded-3xl p-6 sm:p-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                Builder of the Week · {projects.length}{" "}
                {projects.length === 1 ? "build" : "builds"} live
              </div>
              <h2 className="font-display mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                Ship your build. Claim the week.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Every week, FUTA Software Engineering students launch real projects,
                earn peer upvotes, and climb the departmental podium.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  href="/launchpad"
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
                >
                  View full leaderboard <ArrowRight className="h-4 w-4" />
                </Link>
                {!student ? (
                  <VerifyModalTrigger className="glass-btn inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-medium" />
                ) : (
                  <Link
                    href="/submit"
                    className="glass-btn inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-medium"
                  >
                    Launch a build
                  </Link>
                )}
              </div>
            </div>

            <div className="shrink-0">
              <Countdown
                endDate={new Date(cycle.endDate).toISOString()}
                cycleLabel={cycleLabel(cycle)}
              />
            </div>
          </div>

          {topProjects.length > 0 ? (
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {topProjects.map((project, idx) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  rank={idx + 1}
                  votingOpen={votingOpen}
                  viewerId={student?.id ?? null}
                />
              ))}
            </div>
          ) : (
            <div className="glass mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl p-6 text-center sm:flex-row sm:text-left">
              <div>
                <p className="font-display text-base font-semibold">
                  No builds launched yet this cycle
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Be the first FUTA Software Engineering student to ship on this week&apos;s board.
                </p>
              </div>
              <Link
                href="/submit"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              >
                <Rocket className="h-4 w-4" />
                Launch first build
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 3. About */}
      <section id="about" className="scroll-mt-20 border-b border-border py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              About the chapter
            </p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-4xl">
              A community for everyone who builds with code
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              ASENS is the Association of Software Engineering Students, Federal
              University of Technology, Akure — the recognised voice of Software
              Engineering undergraduates on campus, and the engine behind our
              academic, technical and social life.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              {
                icon: Compass,
                title: "Our mission",
                body: "To represent every computing student at FUTA, and to turn a shared timetable into a genuine community — one where knowledge, opportunities and encouragement move freely between levels.",
              },
              {
                icon: Sparkle,
                title: "Our vision",
                body: "A department whose members graduate not just with a degree, but with shipped projects, real mentors and the confidence to compete anywhere in the world.",
              },
              {
                icon: TerminalWindow,
                title: "How we work",
                body: "Student-led and practical. Every programme we run is built by executives who are still in the lecture halls, so it answers what members actually need this semester.",
              },
            ].map((item) => (
              <div key={item.title} className="glass rounded-3xl p-6">
                <item.icon className="h-5 w-5 text-accent" />
                <h3 className="font-display mt-4 text-lg font-bold tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Disciplines */}
      <LandingDisciplines />

      {/* 5. Events */}
      <section id="events" className="scroll-mt-20 border-b border-border bg-card/40 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                Initiatives &amp; events
              </p>
              <h2 className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-4xl">
                What we actually run, every session
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Programmes designed around one question: what would have helped
                us most in our first year?
              </p>
            </div>
            <Link
              href="/archive"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              See past winning builds <CaretRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {EVENTS.map((ev) => (
              <div key={ev.title} className="glass glass-lift rounded-3xl p-6 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full border border-border bg-muted px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    {ev.tag}
                  </span>
                  <ev.icon className="h-5 w-5 text-accent" />
                </div>
                <h3 className="font-display mt-4 text-lg font-bold tracking-tight sm:text-xl">
                  {ev.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {ev.body}
                </p>
              </div>
            ))}
          </div>

          <div className="glass mt-6 flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-base font-bold tracking-tight sm:text-lg">
                Got an idea for an event or want to showcase a project?
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Members propose workshops, talks and competitions every semester — and you can ship on Builder of the Week anytime.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <a
                href="#excos"
                className="glass-btn inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium"
              >
                Pitch to the excos
              </a>
              <Link
                href="/submit"
                className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              >
                Launch a build
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Executive Council */}
      <section id="excos" className="scroll-mt-20 border-b border-border py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Executive council
            </p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-4xl">
              The people serving this session
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Ten executives elected by Software Engineering students, for
              Software Engineering students. Find them around campus — they would
              rather hear from you than not.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {EXCO_MEMBERS.map((exco) => (
              <article
                key={exco.name}
                className="glass glass-lift flex flex-col overflow-hidden rounded-3xl"
              >
                <div className="aspect-[4/5] w-full overflow-hidden bg-muted">
                  <img
                    src={exco.image}
                    alt={`Portrait of ${exco.name}, ${exco.role} of ASENS`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-500 hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
                    {exco.role}
                  </p>
                  <h3 className="font-display mt-1.5 text-base font-bold tracking-tight">
                    {exco.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    &ldquo;{exco.quote}&rdquo;
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Community */}
      <section id="community" className="scroll-mt-20 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Join the community
            </p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-4xl">
              Pick a channel and say hello
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Announcements, past questions, internship leads, project partners
              and a lot of late-night debugging. Every channel is free and open
              to all Software Engineering students at FUTA.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CHANNELS.map((ch) => (
              <div
                key={ch.name}
                className="glass flex items-start gap-3.5 rounded-2xl p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <ChatCircleDots className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold">{ch.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{ch.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="glass mt-8 flex flex-col justify-between gap-6 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-4">
              <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent sm:flex">
                <UsersThree className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold tracking-tight">
                  New to FUTA? Start here.
                </h3>
                <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                  Freshers get a course guide, a study group and a senior
                  colleague who has already survived the semester you are about to
                  start.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Link
                href="/builders"
                className="glass-btn inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-medium"
              >
                Meet Builders
              </Link>
              <Link
                href="/launchpad"
                className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              >
                Explore Launchpad
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
