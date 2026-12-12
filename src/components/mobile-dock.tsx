"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Plus, Rocket, User, Users } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";

type ViewerProp = {
  id: string;
  fullName: string;
  matricNumber: string;
  isAdmin: boolean;
  avatarMediaId: string | null;
} | null;

export function MobileDock({ viewer }: { viewer: ViewerProp }) {
  const pathname = usePathname();
  const profileHref = viewer
    ? `/builder/${viewer.matricNumber.replaceAll("/", "-")}`
    : "/verify";

  const items = [
    { href: "/", label: "Home", icon: House },
    { href: "/launchpad", label: "Launchpad", icon: Rocket },
    { href: "/submit", label: "Submit", icon: Plus, accent: true },
    { href: "/builders", label: "Builders", icon: Users },
    { href: profileHref, label: viewer ? "Profile" : "Verify", icon: User },
  ];

  return (
    <nav
      className="dock flex w-full items-center justify-around gap-1 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
      aria-label="Dock"
    >
      {items.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);
        const Icon = item.icon;
        if (item.accent) {
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label="Submit a project"
              className="mx-1 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <Icon className="h-5 w-5" weight="bold" />
            </Link>
          );
        }
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-subtle transition-colors",
              active ? "text-foreground" : "hover:text-foreground"
            )}
          >
            <Icon className="h-[18px] w-[18px]" />
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
