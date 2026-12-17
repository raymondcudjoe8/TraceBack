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
  UserCheck,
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
    <div className="min-h-screen bg-[#f4f9ff] text-slate-900 flex flex-col lg:flex-row">
      {/* Crisp White Sidebar with Blue & Green Brand Accents */}
      <aside className="lg:w-64 lg:shrink-0 border-b lg:border-b-0 lg:border-r border-blue-100 bg-white flex flex-col justify-between">
        <div>
          <div className="px-5 py-4 border-b border-blue-100 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-blue-950">
                TraceBack PIR
              </div>
              <div className="text-[11px] font-medium text-emerald-700">
                Incident Review Hub
              </div>
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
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
                  className={clsx(
                    "flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap",
                    isActive
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-blue-50 hover:text-blue-800"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </span>
                  <span
                    className={clsx(
                      "hidden lg:inline-block rounded px-1.5 py-0.5 font-mono text-[10px]",
                      isActive
                        ? "bg-blue-500 text-blue-50"
                        : "bg-blue-50 text-blue-400"
                    )}
                  >
                    {item.shortcut}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-blue-100 space-y-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              <Crown className="h-3.5 w-3.5 text-emerald-600" />
              Governance Model
            </div>
            <p className="text-[11px] leading-relaxed text-emerald-900/80">
              Assigned teams report what happened at their end;{" "}
              <strong className="font-semibold text-emerald-950">
                Incident Managers
              </strong>{" "}
              oversee &amp; approve final review.
            </p>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-700 mb-2">
              <UserCheck className="h-3.5 w-3.5 text-blue-600" />
              Active Persona
            </div>
            {activeUser ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-7 w-7 rounded-full text-[11px] font-semibold text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: activeUser.avatarColor }}
                  >
                    {activeUser.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {activeUser.name}
                    </div>
                    <div
                      className={clsx(
                        "text-[11px] font-semibold",
                        isManager ? "text-emerald-700" : "text-blue-700"
                      )}
                    >
                      {activeUser.role}
                    </div>
                  </div>
                </div>
                <select
                  aria-label="Switch active reviewer"
                  value={activeUser.id}
                  onChange={(e) => setActiveUserId(e.target.value)}
                  className="w-full rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.role}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="text-xs text-slate-400">Loading team...</div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area with Sticky Top Persona & Governance Bar */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 border-b border-blue-100 bg-white/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 py-3">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              {isManager ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-semibold text-emerald-800">
                  <Crown className="h-3.5 w-3.5 text-emerald-600" />
                  Incident Manager View — Final Review Authority
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 font-semibold text-blue-800">
                  <Users className="h-3.5 w-3.5 text-blue-600" />
                  Team Contributor View ({activeUser?.role ?? "Responder"}) — Submit Findings to Incident Manager
                </span>
              )}
            </div>

            {activeUser && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 hidden sm:inline">
                  Acting as:
                </span>
                <select
                  aria-label="Top bar switch active persona"
                  value={activeUser.id}
                  onChange={(e) => setActiveUserId(e.target.value)}
                  className="rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-900 focus:border-blue-500 focus:outline-none"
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

        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
