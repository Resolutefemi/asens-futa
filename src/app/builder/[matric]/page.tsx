import { notFound } from "next/navigation";
import Link from "next/link";
import { SealCheck as SealCheck, Calendar as Calendar, GithubLogo as GithubLogo, TwitterLogo, Globe, LinkedinLogo, Trophy, Users, GitBranch } from "@phosphor-icons/react/ssr";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { getActiveCycle } from "@/lib/cycles";
import { getProjectsByBuilder, getWinnerBadgesFor } from "@/lib/queries";
import { cycleLabel, monthName } from "@/lib/cycles";
import { fetchGitHubProfile } from "@/lib/github";
import { formatDate, levelLabel, timeAgo } from "@/lib/utils";
import { Avatar } from "@/components/avatar";
import { TechPills } from "@/components/tech-pills";
import { ProjectCard } from "@/components/project-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ matric: string }>;
}) {
  const { matric } = await params;
  const normalized = matric.replace(/-/g, "/");
  const student = await db.student.findUnique({
    where: { matricNumber: normalized },
    select: { fullName: true, bio: true },
  });
  return student
    ? {
        title: `${student.fullName} · ${normalized}`,
        description: student.bio ?? `${student.fullName} on ASENS Builder of the Week`,
        openGraph: {
          title: `${student.fullName} · ${normalized}`,
          description: student.bio ?? `Verified FUTA Software Engineering builder`,
          images: [`/api/og/builder/${matric}`],
        },
        twitter: {
          card: "summary_large_image",
          title: `${student.fullName} · ${normalized}`,
          description: student.bio ?? `Verified FUTA Software Engineering builder`,
          images: [`/api/og/builder/${matric}`],
        },
      }
    : { title: "Builder not found" };
}

export default async function BuilderPage({
  params,
}: {
  params: Promise<{ matric: string }>;
}) {
  const { matric } = await params;
  const normalized = matric.replace(/-/g, "/");

  const student = await db.student.findUnique({
    where: { matricNumber: normalized },
  });
  if (!student) notFound();

  const viewer = await getCurrentStudent();
  const canSeeUnapproved =
    Boolean(viewer?.isAdmin) || (viewer !== null && viewer.id === student.id);
  const [projects, badges, active] = await Promise.all([
    getProjectsByBuilder(student.id, viewer?.id ?? null, canSeeUnapproved),
    getWinnerBadgesFor(student.id),
    getActiveCycle(),
  ]);

  const github = student.githubUsername
    ? await fetchGitHubProfile(student.githubUsername)
    : null;

  const links = [
    student.portfolioUrl ? { href: student.portfolioUrl, label: "Portfolio", icon: Globe } : null,
    student.githubUsername ? { href: `https://github.com/${student.githubUsername}`, label: `@${student.githubUsername}`, icon: GithubLogo } : null,
    student.twitterUrl ? { href: student.twitterUrl, label: "X / Twitter", icon: TwitterLogo } : null,
    student.linkedinUrl ? { href: student.linkedinUrl, label: "LinkedIn", icon: LinkedinLogo } : null,
  ].filter(Boolean) as Array<{ href: string; label: string; icon: typeof Globe }>;

  const totalVotes = projects.reduce((sum, p) => sum + p.voteCount, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Identity card */}
      <section className="glass overflow-hidden rounded-3xl">
        <div className="hero-grid border-b border-border px-6 py-8 sm:px-8">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <Avatar
              mediaId={student.avatarMediaId}
              name={student.fullName}
              className="h-20 w-20 text-2xl"
              ringClass="ring-2 ring-gold ring-offset-2 ring-offset-background"
            />
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {student.fullName}
              </h1>
              <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-sm text-muted-foreground">
                <SealCheck className="h-4 w-4 text-foreground" />
                {student.matricNumber}
                <span className="chip ml-1 rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider text-subtle">
                  Verified
                </span>
              </p>
              {student.level && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {levelLabel(student.level)} · Software Engineering
                </p>
              )}
              {student.bio && (
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  {student.bio}
                </p>
              )}
            </div>
            <div className="flex gap-6 sm:self-start">
              <div className="text-center">
                <p className="font-mono text-2xl font-medium tabular-nums">{projects.length}</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                  Launches
                </p>
              </div>
              <div className="text-center">
                <p className="font-mono text-2xl font-medium tabular-nums">{totalVotes}</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                  Upvotes
                </p>
              </div>
              <div className="text-center">
                <p className="font-mono text-2xl font-medium tabular-nums">{badges.length}</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                  Wins
                </p>
              </div>
            </div>
          </div>

          {student.techStack.length > 0 && (
            <TechPills tags={student.techStack} className="mt-5" max={12} />
          )}

          {links.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <l.icon className="h-3.5 w-3.5" /> {l.label}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Sub-stats row */}
        <div className="grid grid-cols-2 divide-x divide-border border-border sm:grid-cols-3 sm:divide-x">
          <div className="flex items-center gap-3 px-6 py-4">
            <Calendar className="h-4 w-4 text-subtle" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">Joined</p>
              <p suppressHydrationWarning className="mt-0.5 text-sm font-medium">
                {formatDate(student.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 px-6 py-4">
            <Trophy className="h-4 w-4 text-gold" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                Latest win
              </p>
              <p className="mt-0.5 text-sm font-medium">
                {badges[0]
                  ? `${monthName(badges[0].cycle.month)} ${badges[0].cycle.year}`
                  : "Not yet"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 px-6 py-4 sm:col-span-1 col-span-2 border-t border-border sm:border-t-0">
            <Users className="h-4 w-4 text-subtle" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                GitHub
              </p>
              <p className="mt-0.5 text-sm font-medium">
                {github
                  ? `${github.public_repos} repos · ${github.followers} followers`
                  : student.githubUsername
                    ? `@${student.githubUsername}`
                    : "Not linked"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Winner badges */}
      {badges.length > 0 && (
        <section className="mt-8" aria-label="Builder of the Week badges">
          <h2 className="font-display flex items-center gap-2 text-lg font-medium tracking-tight">
            <Trophy className="h-5 w-5 text-gold" /> Builder of the Week
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {badges.map((b) => (
              <div
                key={b.id}
                className="glass rounded-2xl border-gold/30 p-4"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
                  Winner · {cycleLabel({ ...b.cycle, startDate: b.cycle.startDate })}
                </p>
                <Link
                  href={`/project/${b.project.slug}`}
                  className="mt-1.5 block truncate text-sm font-medium transition-opacity hover:opacity-80"
                >
                  {b.project.title}
                </Link>
                <p suppressHydrationWarning className="mt-1 font-mono text-[11px] text-subtle">
                  {monthName(b.cycle.month)} {b.cycle.year} · {timeAgo(b.awardedAt)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Portfolio grid */}
      <section className="mt-10" aria-label="Project portfolio">
        <h2 className="font-display flex items-center gap-2 text-lg font-medium tracking-tight">
          <GitBranch className="h-5 w-5" /> Every build, every week
        </h2>
        <div className="mt-4 flex flex-col gap-4">
          {projects.length === 0 ? (
            <p className="glass rounded-3xl border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
              No launches yet. The podium is waiting.
            </p>
          ) : (
            projects.map((p, i) => {
              const votingOpen =
                p.cycle.id === active.id &&
                p.cycle.status === "ACTIVE" &&
                new Date(p.cycle.endDate).getTime() > Date.now();
              return (
                <ProjectCard
                  key={p.id}
                  project={p}
                  rank={i + 1}
                  votingOpen={votingOpen}
                  viewerId={viewer?.id ?? null}
                  showWinner
                />
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
