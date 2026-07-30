"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BicepsFlexed,
  Camera,
  ChartLine,
  GitCompareArrows,
  Home,
  List,
  Plus,
  Settings,
  Target,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { logoutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/log", label: "Log", icon: List },
  { href: "/trends", label: "Trends", icon: ChartLine },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/photos", label: "Photos", icon: Camera },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const MOBILE_TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/log", label: "Log", icon: List },
  { href: "/log/new", label: "Add", icon: Plus, primary: true },
  { href: "/trends", label: "Trends", icon: ChartLine },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border/70 bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
            <BicepsFlexed className="size-4.5" />
          </div>
          <div>
            <p className="font-heading text-sm font-semibold tracking-wide">
              Body Tracker
            </p>
            <p className="text-[11px] text-muted-foreground">Personal log</p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 px-3">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/"
                ? pathname === "/"
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
                )}
              >
                <Icon className="size-4 opacity-80" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-sidebar-border p-3">
          <ThemeToggle />
          <form action={logoutAction}>
            <Button type="submit" variant="ghost" size="sm">
              Lock
            </Button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border/60 bg-background/80 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2">
            <BicepsFlexed className="size-5 text-primary" />
            <span className="font-heading text-sm font-semibold">
              Body Tracker
            </span>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href="/settings" />}
            >
              <Settings className="size-4" />
            </Button>
          </div>
        </header>

        <main className="w-full flex-1 px-4 py-5 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:px-6 lg:py-6 lg:pb-6 xl:px-8">
          {children}
        </main>

        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/95 backdrop-blur-md lg:hidden"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <ul className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-2 py-1.5">
            {MOBILE_TABS.map(({ href, label, icon: Icon, ...rest }) => {
              const primary = "primary" in rest && rest.primary;
              const active =
                href === "/"
                  ? pathname === "/"
                  : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={cn(
                      "flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium",
                      primary
                        ? "-mt-3"
                        : active
                          ? "text-primary"
                          : "text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "flex items-center justify-center rounded-full transition-colors",
                        primary
                          ? "size-11 bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                          : "size-8",
                        !primary && active && "bg-primary/10",
                      )}
                    >
                      <Icon className={cn(primary ? "size-5" : "size-4")} />
                    </span>
                    {!primary && label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
