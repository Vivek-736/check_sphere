"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  Bot,
  Box,
  GraduationCap,
  Home,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Swords,
  Trophy,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  badge?: string;
};

const NAV_ITEMS: NavItem[] = [
  { label: "Arena", href: "/dashboard", icon: LayoutDashboard },
  { label: "3D Sandbox", href: "/dashboard/sandbox", icon: Box },
  { label: "Online PvP", href: "/dashboard/pvp", icon: Swords },
  { label: "Play vs AI", href: "/dashboard/ai", icon: Bot },
  { label: "AI Tutor", href: "/dashboard/tutor", icon: GraduationCap },
  { label: "Leaderboard", href: "/dashboard/leaderboard", icon: Trophy },
  { label: "Profile", href: "/dashboard/profile", icon: User },
];

const SIDEBAR_COOKIE_NAME = "checksphere_sidebar_collapsed";

export function DashboardSidebarShell({
  children,
  defaultCollapsed = false,
}: {
  children: ReactNode;
  defaultCollapsed?: boolean;
}) {
  const pathname = usePathname();
  
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      document.cookie = `${SIDEBAR_COOKIE_NAME}=${String(next)}; path=/; max-age=31536000; SameSite=Lax`;
      return next;
    });
  }

  const activeItem =
    NAV_ITEMS.find((item) =>
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname.startsWith(item.href)
    ) ?? NAV_ITEMS[0];

  const isSandbox = pathname.startsWith("/dashboard/sandbox");
  const isProfile = pathname.startsWith("/dashboard/profile");
  const isTutor = pathname.startsWith("/dashboard/tutor");
  const isAi = pathname.startsWith("/dashboard/ai");
  const isPvp = pathname.startsWith("/dashboard/pvp");
  const isViewportLocked = isSandbox || isTutor || isAi || isPvp;
  const hideHeader = isViewportLocked || isProfile;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-[1600px] gap-4 p-3 sm:p-4 lg:gap-5 lg:p-5">
        {/* Mobile Backdrop */}
        {mobileOpen && (
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          />
        )}

        {/* Rounded Gaming Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-3 left-3 z-50 flex flex-col justify-between rounded-2xl border border-border bg-card shadow-xl transition-[width,transform] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] lg:sticky lg:top-5 lg:h-[calc(100vh-2.5rem)] lg:translate-x-0 lg:shadow-sm",
            collapsed ? "w-[74px]" : "w-[252px]",
            mobileOpen ? "translate-x-0" : "-translate-x-[calc(100%+1.5rem)]"
          )}
        >
          {/* Sidebar Header */}
          <div className="space-y-5 p-4">
            <div
              className={cn(
                "flex items-center border-b border-border/70 pb-4",
                collapsed ? "justify-center" : "justify-between"
              )}
            >
              <Link
                href="/"
                className={cn(
                  "flex items-center gap-3 font-semibold tracking-tight transition-opacity hover:opacity-85",
                  !collapsed && "px-3"
                )}
              >
                <span className="flex size-6 shrink-0 items-center justify-center">
                  <Image
                    src="/logo.svg"
                    alt="CheckSphere logo"
                    width={24}
                    height={24}
                    priority
                    className="size-6"
                  />
                </span>
                {!collapsed && (
                  <span className="text-base font-bold tracking-tight">
                    CheckSphere
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground lg:hidden"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Navigation Links */}
            <nav aria-label="Dashboard navigation" className="space-y-2">
              {!collapsed && (
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/75">
                  Navigation
                </p>
              )}
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-150",
                      collapsed && "justify-center px-0",
                      isActive
                        ? "border-amber-500/45 bg-amber-500/12 text-foreground shadow-xs"
                        : "border-transparent text-muted-foreground hover:border-border/80 hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-amber-500"
                      />
                    )}
                    <span className="flex size-6 shrink-0 items-center justify-center">
                      <Icon
                        className={cn(
                          "size-4.5 transition-colors",
                          isActive
                            ? "text-amber-500"
                            : "text-muted-foreground group-hover:text-foreground"
                        )}
                      />
                    </span>
                    {!collapsed && (
                      <span className="flex-1 truncate">{item.label}</span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer: Home + Collapse Toggle */}
          <div className="space-y-2 border-t border-border/80 p-4">
            <Link
              href="/"
              title={collapsed ? "Back to Home" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl border border-transparent px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:bg-muted/40 hover:text-foreground",
                collapsed && "justify-center px-0"
              )}
            >
              <span className="flex size-6 shrink-0 items-center justify-center">
                <Home className="size-4" />
              </span>
              {!collapsed && <span>Back to Home</span>}
            </Link>

            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "hidden w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-background/60 px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground lg:flex",
                collapsed && "justify-center px-0"
              )}
            >
              <span className="flex size-6 shrink-0 items-center justify-center">
                {collapsed ? (
                  <PanelLeftOpen className="size-4" />
                ) : (
                  <PanelLeftClose className="size-4" />
                )}
              </span>
              {!collapsed && <span>Collapse Sidebar</span>}
            </button>
          </div>
        </aside>

        {/* Main Content Column */}
        <div
          className={cn(
            "flex min-h-[calc(100vh-1.5rem)] min-w-0 flex-1 flex-col gap-4 sm:min-h-[calc(100vh-2rem)] lg:min-h-[calc(100vh-2.5rem)] lg:gap-5",
            isViewportLocked && "lg:h-[calc(100vh-2.5rem)] lg:overflow-hidden"
          )}
        >
          {/* Top Bar (hidden on /dashboard/sandbox and /dashboard/profile) */}
          {!hideHeader ? (
            <header className="flex h-14 shrink-0 items-center justify-between gap-4 rounded-2xl border border-border bg-card px-4 shadow-xs sm:px-5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation"
                  className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-background/70 text-foreground lg:hidden"
                >
                  <Menu className="size-4" />
                </button>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold tracking-tight text-foreground">
                    {activeItem.label}
                  </span>
                  <span className="hidden text-xs text-muted-foreground sm:inline">
                    • CheckSphere 3D
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <ThemeToggle />
                <UserButton />
              </div>
            </header>
          ) : (
            <div className="flex items-center justify-between lg:hidden">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-card text-foreground"
              >
                <Menu className="size-4" />
              </button>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <UserButton />
              </div>
            </div>
          )}

          {/* Page Content */}
          <main
            className={cn(
              "flex flex-1 flex-col",
              isViewportLocked && "lg:min-h-0 lg:overflow-hidden"
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}