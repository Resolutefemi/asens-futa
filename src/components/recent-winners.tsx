import Link from "next/link";
import { ArrowUpRight, Trophy } from "@phosphor-icons/react/ssr";
import type { RecentWinnerEntry } from "@/lib/queries";
import { cycleLabel } from "@/lib/cycles";
import { Avatar } from "./avatar";

export function RecentWinners({ winners }: { winners: RecentWinnerEntry[] }) {
  if (winners.length === 0) return null;

  return (
    <div className="mt-10">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-gold" weight="fill" />
          <h3 className="font-display text-base font-bold tracking-tight sm:text-lg">
            Recent Winners
          </h3>
        </div>
        <Link
          href="/archive?winners=1"
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          View all winners
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {winners.map((w) => (
          <Link
            key={w.id}
            href={`/project/${w.project.slug}`}
            className="glass glass-lift group flex items-center gap-3.5 rounded-2xl p-4"
          >
            <Avatar
              name={w.student.fullName}
              mediaId={w.student.avatarMediaId}
              className="h-10 w-10 shrink-0 text-xs"
            />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gold">
                {cycleLabel(w.cycle)}
              </p>
              <p className="truncate font-display text-sm font-bold tracking-tight group-hover:underline">
                {w.project.title}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                by {w.student.fullName}
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
          </Link>
        ))}
      </div>
    </div>
  );
}
