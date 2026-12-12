import Link from "next/link";
import { Gear as SettingsIcon } from "@phosphor-icons/react/ssr";
import { getCurrentStudent } from "@/lib/auth";
import { ProfileForm } from "@/components/profile-form";
import { ChangePasswordForm } from "@/components/change-password-form";
import { VerifyModalTrigger } from "@/components/verify-modal";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile Settings" };

export default async function SettingsPage() {
  const student = await getCurrentStudent();

  if (!student) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:py-24">
        <SettingsIcon className="mx-auto h-10 w-10 text-subtle" />
        <h1 className="font-display mt-4 text-2xl font-medium tracking-tight">
          Verify your student ID first
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          Profile settings live behind the department gate. One quick ID card
          photo and you are in.
        </p>
        <div className="mt-6 flex justify-center">
          <VerifyModalTrigger className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-opacity hover:opacity-85" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-subtle">
          Profile settings
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Make your showcase yours
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Your name and matric number are locked from your verified ID card.
          Everything else (photo, level, bio, tech stack, links) is yours to
          shape.{" "}
          <Link
            href={`/builder/${student.matricNumber.replaceAll("/", "-")}`}
            className="font-medium text-foreground underline underline-offset-4"
          >
            View public profile
          </Link>
        </p>
      </div>

      <ProfileForm
        student={{
          fullName: student.fullName,
          matricNumber: student.matricNumber,
          level: student.level,
          bio: student.bio,
          techStack: student.techStack,
          portfolioUrl: student.portfolioUrl,
          twitterUrl: student.twitterUrl,
          linkedinUrl: student.linkedinUrl,
          githubUsername: student.githubUsername,
          avatarMediaId: student.avatarMediaId,
        }}
      />

      <ChangePasswordForm hasPassword={Boolean(student.passwordHash)} />
    </div>
  );
}
