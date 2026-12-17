"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Crown,
  FilePlus2,
  MessageSquare,
  Search,
  Users,
} from "lucide-react";
import { PirStatusBadge, SeverityBadge } from "@/components/Badges";
import { CreateIncidentModal } from "@/components/CreateIncidentModal";
import { useActiveUser } from "@/components/UserContext";
import { computeIncidentMetrics, formatMinutes } from "@/lib/metrics";
import {
  isIncidentManagerRole,
  SEVERITY_OPTIONS,
  STATUS_OPTIONS,
  statusLabel,
} from "@/lib/types";

interface DashboardIncident {
  id: string;
  incidentKey: string;
  title: string;
  status: string;
  severity: string;
  rootCauseCategory: string;
  affectedServices: string[];
  occurredAt: string;
  detectedAt: string;
  resolvedAt: string | null;
  openActionCount: number;
  overdueActionCount: number;
  totalActionCount: number;
  openCommentCount: number;
  timelineCount: number;
  submittedTeamsCount: number;
  totalTeamsCount: number;
  teamAssignments: { id: string; teamName: string; status: string }[];
  incidentManager: { id: string; name: string; role: string } | null;
  lead: { id: string; name: string; role: string; avatarColor: string } | null;
}

export default function DashboardPage() {
  const { activeUser } = useActiveUser();
  const isManager = isIncidentManagerRole(activeUser?.role);

  const [incidents, setIncidents] = useState<DashboardIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (severityFilter !== "ALL") params.set("severity", severityFilter);
      if (query.trim()) params.set("q", query.trim());

      const res = await fetch(`/api/incidents?${params.toString()}`);
      const data = await res.json();
      setIncidents(data.incidents ?? []);
    } catch (err) {
      console.error("Failed to load incidents:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, severityFilter, query]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadIncidents();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadIncidents]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setCreateOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const awaitingManagerReview = incidents.filter(
    (i) => i.status === "IN_REVIEW"
  );
  const finalizedCount = incidents.filter(
    (i) => i.status === "FINALIZED"
  ).length;
  const openActions = incidents.reduce((sum, i) => sum + i.openActionCount, 0);
  const overdueActions = incidents.reduce(
    (sum, i) => sum + i.overdueActionCount,
    0
  );
  const mttrValues = incidents
    .map(
      (i) =>
        computeIncidentMetrics(i.occurredAt, i.detectedAt, i.resolvedAt)
          .mttrMinutes
    )
    .filter((v): v is number => v !== null);
  const avgMttr =
    mttrValues.length > 0
      ? Math.round(mttrValues.reduce((a, b) => a + b, 0) / mttrValues.length)
      : null;

  return (
    <div className="space-y-8 tb-reveal">
      {/* Page Anchor */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">
            Post-incident reviews, traced across{" "}
            <span className="tb-trace-mark">every assigned team</span>
          </h1>
          <p className="measure-prose text-base text-ink-muted">
            Coordinate network, database, cloud, and support findings in one workspace, then send completed reviews to the Incident Manager for final approval.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="tb-interactive inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover shrink-0"
        >
          <FilePlus2 className="h-4 w-4" strokeWidth={1.75} />
          Create PIR
        </button>
      </div>

      {/* Incident Manager Oversight Queue */}
      {awaitingManagerReview.length > 0 && (
        <section
          aria-label="Incident Manager review queue"
          className="rounded-lg bg-success-soft p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-md bg-success text-white flex items-center justify-center shrink-0">
                <Crown className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-lg font-bold text-ink">
                  {isManager
                    ? "Your Incident Manager review queue"
                    : "Awaiting Incident Manager final review"}
                </h2>
                <p className="text-sm text-ink-muted">
                  {awaitingManagerReview.length} incident{" "}
                  {awaitingManagerReview.length === 1 ? "review is" : "reviews are"}{" "}
                  ready for final oversight and sign-off.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {awaitingManagerReview.slice(0, 3).map((inc) => (
                <Link
                  key={inc.id}
                  href={`/incidents/${inc.id}`}
                  className="tb-interactive inline-flex min-h-[44px] items-center gap-2.5 rounded-md border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle"
                >
                  <span className="font-mono text-success">
                    {inc.incidentKey}
                  </span>
                  <span className="max-w-[200px] truncate">{inc.title}</span>
                  <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-xs text-ink-muted tabular-nums">
                    {inc.submittedTeamsCount}/{inc.totalTeamsCount} teams
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-success"
                    strokeWidth={1.75}
                  />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Operational Ledger Strip (varied rhythm, no uniform icon-card grid) */}
      <section
        aria-label="Operational summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-md border border-line bg-surface p-4 space-y-1">
          <div className="text-sm font-medium text-ink-muted">
            In manager review
          </div>
          <div className="text-2xl font-bold tabular-nums text-ink">
            {awaitingManagerReview.length}
          </div>
          <div className="text-xs text-success font-medium tabular-nums">
            {finalizedCount} finalized
          </div>
        </div>

        <div className="rounded-md border border-line bg-surface p-4 space-y-1">
          <div className="text-sm font-medium text-ink-muted">
            Mean time to resolve
          </div>
          <div className="text-2xl font-bold tabular-nums text-ink">
            {avgMttr !== null ? formatMinutes(avgMttr) : "—"}
          </div>
          <div className="text-xs text-ink-muted">
            Across {mttrValues.length} resolved reviews
          </div>
        </div>

        <div className="rounded-md border border-line bg-surface p-4 space-y-1">
          <div className="text-sm font-medium text-ink-muted">
            Open preventive actions
          </div>
          <div className="text-2xl font-bold tabular-nums text-ink">
            {openActions}
          </div>
          <div>
            <Link
              href="/actions"
              className="text-xs font-semibold text-accent-hover hover:underline"
            >
              Open action tracker
            </Link>
          </div>
        </div>

        <div className="rounded-md border border-line bg-surface p-4 space-y-1">
          <div className="text-sm font-medium text-ink-muted">
            Schedule health
          </div>
          <div
            className={`text-2xl font-bold tabular-nums ${
              overdueActions > 0 ? "text-danger" : "text-success"
            }`}
          >
            {overdueActions > 0 ? `${overdueActions} overdue` : "On schedule"}
          </div>
          <div className="text-xs text-ink-muted">
            {overdueActions > 0
              ? "Review overdue tasks in tracker"
              : "No missed action deadlines"}
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <section aria-label="Filter incidents" className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <label htmlFor="dashboard-search" className="sr-only">
              Search incidents
            </label>
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
              strokeWidth={1.75}
            />
            <input
              id="dashboard-search"
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by key, title, assigned team, or affected system (press /)"
              className="min-h-[44px] w-full rounded-md border border-line-strong bg-surface pl-10 pr-4 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by review status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[44px] rounded-md border border-line-strong bg-surface px-3 py-2 text-sm font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="ALL">All statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {statusLabel(st)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="min-h-[44px] rounded-md border border-line-strong bg-surface px-3 py-2 text-sm font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="ALL">All severities</option>
              {SEVERITY_OPTIONS.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Incident Table */}
        <div className="rounded-lg border border-line bg-surface overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-ink-muted">
              Loading post-incident reviews…
            </div>
          ) : incidents.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <p className="text-base font-semibold text-ink">
                No incident reviews match these filters.
              </p>
              <p className="text-sm text-ink-muted">
                Clear the search filters or start a new post-incident review.
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="tb-interactive inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
              >
                <FilePlus2 className="h-4 w-4" strokeWidth={1.75} />
                Create PIR
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line bg-surface-subtle text-xs font-semibold text-ink-muted">
                    <th className="py-3.5 px-4">Incident</th>
                    <th className="py-3.5 px-3">Severity &amp; stage</th>
                    <th className="py-3.5 px-3">Assigned teams</th>
                    <th className="py-3.5 px-3">Affected systems</th>
                    <th className="py-3.5 px-3">Date &amp; MTTR</th>
                    <th className="py-3.5 px-3">Open actions</th>
                    <th className="py-3.5 px-4 text-right">Workspace</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm">
                  {incidents.map((inc) => {
                    const metrics = computeIncidentMetrics(
                      inc.occurredAt,
                      inc.detectedAt,
                      inc.resolvedAt
                    );
                    return (
                      <tr key={inc.id} className="hover:bg-surface-subtle">
                        <td className="py-4 px-4 max-w-md align-top">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="font-mono text-xs font-semibold text-accent-hover">
                              {inc.incidentKey}
                            </span>
                            <span className="text-xs text-ink-muted">
                              {inc.rootCauseCategory}
                            </span>
                          </div>
                          <Link
                            href={`/incidents/${inc.id}`}
                            className="text-base font-semibold text-ink hover:text-accent-hover line-clamp-2"
                          >
                            {inc.title}
                          </Link>
                          <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                            {inc.incidentManager && (
                              <span className="inline-flex items-center gap-1 text-success font-medium">
                                <Crown
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.75}
                                />
                                Manager: {inc.incidentManager.name}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <MessageSquare
                                className="h-3.5 w-3.5"
                                strokeWidth={1.75}
                              />
                              {inc.openCommentCount} open threads
                            </span>
                          </div>
                        </td>

                        <td className="py-4 px-3 whitespace-nowrap align-top">
                          <div className="flex flex-col items-start gap-2">
                            <SeverityBadge severity={inc.severity} />
                            <PirStatusBadge status={inc.status} />
                          </div>
                        </td>

                        <td className="py-4 px-3 align-top">
                          <div className="space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink tabular-nums">
                              <Users
                                className="h-3.5 w-3.5 text-ink-muted"
                                strokeWidth={1.75}
                              />
                              {inc.submittedTeamsCount}/{inc.totalTeamsCount}{" "}
                              submitted
                            </div>
                            <div className="flex flex-wrap gap-1.5 max-w-[220px]">
                              {inc.teamAssignments.map((t) => (
                                <span
                                  key={t.id}
                                  className={`rounded-sm px-2 py-0.5 text-xs font-medium border ${
                                    t.status === "APPROVED"
                                      ? "bg-success-soft text-success border-success"
                                      : t.status === "SUBMITTED"
                                        ? "bg-accent text-white border-accent"
                                        : "bg-surface text-ink-muted border-line"
                                  }`}
                                >
                                  {t.teamName}
                                </span>
                              ))}
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-3 align-top">
                          <div className="flex flex-wrap gap-1.5 max-w-[210px]">
                            {inc.affectedServices.length === 0 ? (
                              <span className="text-xs text-ink-muted">—</span>
                            ) : (
                              inc.affectedServices.map((svc) => (
                                <span
                                  key={svc}
                                  className="rounded-sm bg-surface-subtle border border-line px-2 py-0.5 font-mono text-xs text-ink"
                                >
                                  {svc}
                                </span>
                              ))
                            )}
                          </div>
                        </td>

                        <td className="py-4 px-3 whitespace-nowrap align-top">
                          <div className="text-sm font-medium text-ink tabular-nums">
                            {new Date(inc.occurredAt).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              }
                            )}
                          </div>
                          <div className="text-xs text-ink-muted tabular-nums">
                            MTTR {formatMinutes(metrics.mttrMinutes)}
                          </div>
                        </td>

                        <td className="py-4 px-3 whitespace-nowrap align-top">
                          <div className="flex flex-col items-start gap-1.5">
                            <span className="text-xs font-semibold tabular-nums text-ink">
                              {inc.openActionCount} open
                            </span>
                            {inc.overdueActionCount > 0 && (
                              <span className="rounded-sm bg-danger px-2 py-0.5 text-xs font-semibold text-white tabular-nums">
                                {inc.overdueActionCount} overdue
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-4 px-4 text-right whitespace-nowrap align-top">
                          <Link
                            href={`/incidents/${inc.id}`}
                            className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle"
                          >
                            Open review
                            <ArrowUpRight
                              className="h-3.5 w-3.5"
                              strokeWidth={1.75}
                            />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <CreateIncidentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={loadIncidents}
      />
    </div>
  );
}
