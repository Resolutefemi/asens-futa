"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Archive, House, Plus, Rocket, Users, UsersThree } from "@phosphor-icons/react/ssr";
import { LogoLockup } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";
import { VerifyModalTrigger } from "./verify-modal";
import { cn } from "@/lib/utils";

type ViewerProp = {
  id: string;
  fullName: string;
  matricNumber: string;
  isAdmin: boolean;
  avatarMediaId: string | null;
} | null;

const NAV_ITEMS = [
  { href: "/", label: "Chapter", icon: House },
  { href: "/launchpad", label: "Launchpad", icon: Rocket },
  { href: "/builders", label: "Builders", icon: Users },
  { href: "/archive", label: "Archive", icon: Archive },
  { href: "/#excos", label: "Excos", icon: UsersThree },
];

export function SiteHeader({ viewer }: { viewer: ViewerProp }) {
  const pathname = usePathname();

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="glass-strong w-full rounded-none border-x-0 border-t-0">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-3 sm:px-6">
          <LogoLockup compact />

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/submit"
              className="hidden items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-90 sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" weight="bold" />
              Launch
            </Link>
            <ThemeToggle />
            {viewer ? (
              <UserMenu viewer={viewer} />
            ) : (
              <VerifyModalTrigger
                shortLabel="Verify ID"
                className="whitespace-nowrap rounded-full bg-foreground px-4 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-85 sm:text-sm"
              />
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
