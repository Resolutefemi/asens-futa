import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, SealCheck as SealCheck, Calendar as Calendar, ArrowUpRight as ArrowUpRight, GithubLogo as GithubLogo, GithubLogo as GithubIcon } from "@phosphor-icons/react/ssr";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { getActiveCycle } from "@/lib/cycles";
import { cycleLabel } from "@/lib/cycles";
import { levelLabel } from "@/lib/utils";
import { Avatar } from "@/components/avatar";
import { TechPills } from "@/components/tech-pills";
import { UpvoteButton } from "@/components/upvote-button";
import { CommentSection, type CommentItem } from "@/components/comment-section";
import { ProjectGallery } from "@/components/project-gallery";
import { BuilderProjectControls, ShareProjectButton } from "@/components/project-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await db.project.findUnique({
    where: { slug },
    select: { title: true, tagline: true },
  });
  return project
    ? {
        title: `${project.title} · ${project.tagline}`,
        description: project.tagline,
        openGraph: {
          title: project.title,
          description: project.tagline,
          images: [`/api/og/project/${slug}`],
        },
        twitter: {
          card: "summary_large_image",
          title: project.title,
          description: project.tagline,
          images: [`/api/og/project/${slug}`],
        },
      }
    : { title: "Project not found" };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const student = await getCurrentStudent();

  const project = await db.project.findUnique({
    where: { slug },
    include: {
      builder: {
        select: {
          id: true,
          fullName: true,
          matricNumber: true,
          level: true,
          bio: true,
          avatarMediaId: true,
          githubUsername: true,
        },
      },
      cycle: true,
      votes: { select: { studentId: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: {
          student: {
            select: {
              fullName: true,
              matricNumber: true,
              level: true,
              avatarMediaId: true,
            },
          },
        },
      },
    },
  });

  if (!project || project.disqualified) notFound();
  const canViewUnapproved =
    Boolean(student?.isAdmin) || (student !== null && project.builderId === student.id);
  if (!project.approved && !canViewUnapproved) notFound();

  const active = await getActiveCycle();
  const votingOpen =
    project.approved &&
    project.cycleId === active.id &&
    project.cycle.status === "ACTIVE" &&
    new Date(project.cycle.endDate).getTime() > Date.now();

  const gallery: string[] = [
    ...(project.thumbnailMediaId ? [project.thumbnailMediaId] : []),
    ...project.screenshotIds,
  ];

  const initialComments: CommentItem[] = project.comments.map((c) => ({
    id: c.id,
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    student: c.student,
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to the launchpad
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        {/* Main column */}
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {project.title}
            </h1>
            <span className="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              {cycleLabel(project.cycle)}
            </span>
          </div>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            {project.tagline}
          </p>

          {!project.approved && (
            <div className="glass mb-6 rounded-2xl border-amber-500/40 bg-amber-500/10 p-4 text-sm">
              <p className="font-semibold text-amber-400">Pending admin verification</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Your project has been submitted and will soon be verified. It will
                appear on the Launchpad as soon as the admin approves it.
              </p>
            </div>
          )}

          <ProjectGallery images={gallery} title={project.title} />

          <div className="glass mt-8 rounded-3xl p-5 sm:p-6">
            <h2 className="font-display text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
              About this build
            </h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-foreground sm:text-[15px] [&_a]:underline [&_a]:underline-offset-2 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_h1]:font-display [&_h1]:text-lg [&_h1]:font-medium [&_h2]:font-display [&_h2]:text-base [&_h2]:font-medium [&_h3]:text-sm [&_h3]:font-medium [&_li]:ml-5 [&_ol]:list-decimal [&_pre]:overflow-x-auto [&_pre]:rounded-2xl [&_pre]:bg-muted [&_pre]:p-3 [&_ul]:list-disc">
              <ReactMarkdown>{project.description}</ReactMarkdown>
            </div>
            {project.approved && project.aiSummary && (
              <div className="mt-6 border-t border-border pt-5">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                  AI explainer
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {project.aiSummary}
                </p>
                <p className="mt-2 text-[11px] text-subtle">
                  Generated summary — the builder&apos;s description above is the source of truth.
                </p>
              </div>
            )}
            {project.techStack.length > 0 && (
              <>
                <h3 className="mt-6 text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Tech stack
                </h3>
                <TechPills tags={project.techStack} className="mt-3" max={12} />
              </>
            )}
          </div>

          <CommentSection
            projectId={project.id}
            initialComments={initialComments}
            signedIn={Boolean(student)}
          />
        </div>

        {/* Sidebar */}
        <aside className="flex flex-col gap-5">
          <div className="glass rounded-3xl p-5">
            <div className="flex items-center justify-between gap-3">
              <UpvoteButton
                projectId={project.id}
                initialCount={project.votes.length}
                initialVoted={student ? project.votes.some((v) => v.studentId === student.id) : false}
                signedIn={Boolean(student)}
                isOwn={student ? student.id === project.builder.id : false}
                votingOpen={votingOpen}
              />
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-subtle">
                {votingOpen ? "Voting open" : "Voting locked"}
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              {project.demoUrl && (
                <a
                  href={project.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-85"
                >
                  <ArrowUpRight className="h-4 w-4" /> Live demo
                </a>
              )}
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-btn inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium"
                >
                  <GithubLogo className="h-4 w-4" /> Source code
                </a>
              )}
              <ShareProjectButton title={project.title} />
            </div>
          </div>

          {student?.id === project.builder.id && votingOpen && (
            <BuilderProjectControls
              projectId={project.id}
              projectSlug={project.slug}
              projectTitle={project.title}
            />
          )}

          <div className="glass rounded-3xl p-5">
            <h2 className="font-display text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
              The builder
            </h2>
            <Link
              href={`/builder/${project.builder.matricNumber.replaceAll("/", "-")}`}
              className="mt-4 flex items-center gap-3.5 transition-opacity hover:opacity-85"
            >
              <Avatar
                mediaId={project.builder.avatarMediaId}
                name={project.builder.fullName}
                className="h-12 w-12 text-base"
              />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-medium">{project.builder.fullName}</p>
                <p className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                  <SealCheck className="h-3.5 w-3.5" /> {project.builder.matricNumber}
                </p>
                {project.builder.level && (
                  <p className="mt-0.5 text-xs text-subtle">
                    {levelLabel(project.builder.level)}
                  </p>
                )}
              </div>
            </Link>
            {project.builder.bio && (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {project.builder.bio}
              </p>
            )}
            {project.builder.githubUsername && (
              <a
                href={`https://github.com/${project.builder.githubUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <GithubIcon className="h-4 w-4" /> @{project.builder.githubUsername}
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
