import { getCurrentStudent } from "@/lib/auth";
import { getActiveCycle, cycleLabel } from "@/lib/cycles";
import { db } from "@/lib/db";
import { SubmitForm } from "@/components/submit-form";
import { VerifyModalTrigger } from "@/components/verify-modal";
import { Rocket } from "@phosphor-icons/react/ssr";

export const dynamic = "force-dynamic";
export const metadata = { title: "Submit This Week's Project" };

export default async function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const editParam = Array.isArray(sp.edit) ? sp.edit[0] : sp.edit;
  const student = await getCurrentStudent();

  if (!student) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:py-24">
        <Rocket className="mx-auto h-10 w-10 text-subtle" />
        <h1 className="font-display mt-4 text-2xl font-medium tracking-tight">
          Verify your student ID first
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          Submissions are exclusive to verified students of Software
          Engineering, FUTA. One quick photo of your ID card and you are in.
        </p>
        <div className="mt-6 flex justify-center">
          <VerifyModalTrigger className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-opacity hover:opacity-85" />
        </div>
      </div>
    );
  }

  const cycle = await getActiveCycle();
  const editingProject = editParam
    ? await db.project.findFirst({
        where: {
          builderId: student.id,
          cycleId: cycle.id,
          ...(editParam !== "1" ? { slug: editParam } : {}),
        },
      })
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            <span className="h-2 w-2 rounded-full bg-accent" />
            {cycleLabel(cycle)}
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            {editingProject ? "Edit Your Launch" : "Launch a Project"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Shipped a campus tool, freelance build, hackathon prototype, or open-source project? Put it in front of FUTA Software Engineering before voting closes{" "}
            {new Date(cycle.endDate).toLocaleDateString("en-NG", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
            .
          </p>
        </div>
      </div>

      <SubmitForm
        cycleLabel={cycleLabel(cycle)}
        builder={{
          id: student.id,
          fullName: student.fullName,
          matricNumber: student.matricNumber,
          level: student.level,
          avatarMediaId: student.avatarMediaId,
        }}
        initialProject={
          editingProject
            ? {
                id: editingProject.id,
                slug: editingProject.slug,
                title: editingProject.title,
                tagline: editingProject.tagline,
                description: editingProject.description,
                track: editingProject.track,
                demoUrl: editingProject.demoUrl,
                repoUrl: editingProject.repoUrl,
                techStack: editingProject.techStack,
                thumbnailMediaId: editingProject.thumbnailMediaId,
                screenshotIds: editingProject.screenshotIds,
              }
            : undefined
        }
      />
    </div>
  );
}
