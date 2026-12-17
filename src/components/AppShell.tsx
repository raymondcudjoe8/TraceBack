"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import {
  Archive,
  CheckSquare,
  Crown,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from "lucide-react";
import { isIncidentManagerRole } from "@/lib/types";
import { useActiveUser } from "./UserContext";

const NAV_ITEMS = [
  { href: "/", label: "PIR Dashboard", icon: LayoutDashboard, shortcut: "G D" },
  { href: "/actions", label: "Action Tracker", icon: CheckSquare, shortcut: "G A" },
  { href: "/archive", label: "Incident Archive", icon: Archive, shortcut: "G K" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { users, activeUser, setActiveUserId } = useActiveUser();

  useEffect(() => {
    let lastKey = "";
    let lastTime = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const now = Date.now();
      const key = e.key.toLowerCase();

      if (lastKey === "g" && now - lastTime < 800) {
        if (key === "d") {
          e.preventDefault();
          router.push("/");
        } else if (key === "a") {
          e.preventDefault();
          router.push("/actions");
        } else if (key === "k") {
          e.preventDefault();
          router.push("/archive");
        }
        lastKey = "";
        return;
      }

      lastKey = key;
      lastTime = now;
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  const isManager = isIncidentManagerRole(activeUser?.role);

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Left Navigation Rail — neutral crisp white, blue active state */}
      <aside className="lg:w-64 lg:shrink-0 bg-surface lg:border-r border-b lg:border-b-0 border-line flex flex-col justify-between">
        <div className="p-4 space-y-6">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-md p-1.5 min-h-[44px] tb-interactive hover:bg-surface-subtle"
          >
            <div className="h-9 w-9 rounded-sm bg-accent text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <div className="font-display text-base font-bold text-ink leading-tight">
                TraceBack PIR
              </div>
              <div className="text-xs font-medium text-success">
                Incident Review Hub
              </div>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="flex lg:flex-col gap-1.5 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/" || pathname.startsWith("/incidents")
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={clsx(
                    "tb-interactive flex min-h-[44px] items-center justify-between gap-2 rounded-md px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap",
                    isActive
                      ? "bg-accent text-white"
                      : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    {item.label}
                  </span>
                  <span
                    className={clsx(
                      "hidden lg:inline-block rounded-sm px-1.5 py-0.5 font-mono text-xs",
                      isActive
                        ? "bg-accent-hover text-white"
                        : "bg-surface-subtle text-ink-muted"
                    )}
                  >
                    {item.shortcut}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 space-y-4">
          <div className="rounded-md bg-success-soft p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-success">
              <Crown className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Incident Manager Oversight</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">
              Assigned teams document what happened at their end, then Incident Managers verify and finalize every review.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <header className="sticky top-0 z-20 border-b border-line bg-surface px-4 sm:px-6 lg:px-8 py-3">
            <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                {isManager ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 font-semibold text-success">
                    <Crown className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Incident Manager — Final Review Authority
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1.5 font-semibold text-accent-hover">
                    <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Team Contributor ({activeUser?.role ?? "Responder"}) — Submit Findings to Manager
                  </span>
                )}
              </div>

              {activeUser && (
                <div className="flex items-center gap-2.5">
                  <label
                    htmlFor="header-persona-select"
                    className="text-xs font-semibold text-ink-muted hidden sm:inline"
                  >
                    Acting as
                  </label>
                  <select
                    id="header-persona-select"
                    value={activeUser.id}
                    onChange={(e) => setActiveUserId(e.target.value)}
                    className="min-h-[44px] sm:min-h-[38px] rounded-sm border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </header>

          <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </main>
        </div>

        <footer className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 text-xs text-ink-muted">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md bg-surface px-5 py-4 border border-line">
            <div className="space-y-0.5">
              <div className="font-semibold text-ink">
                TraceBack PIR — Blameless Incident Operations
              </div>
              <p className="text-xs text-ink-muted">
                Every review closes only when assigned team findings and preventive actions pass Incident Manager sign-off.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-ink-muted">
              <span>Press / to search</span>
              <span>Press N for new PIR</span>
              <span>G then D / A / K to switch views</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
