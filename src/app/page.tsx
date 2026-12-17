"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-blue-950">
            Post-Incident Review Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Coordinate assigned teams, review cross-environment evidence, and route final sign-off to the Incident Manager.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
        >
          <FilePlus2 className="h-4 w-4" />
          New Incident PIR
          <span className="rounded bg-blue-500 px-1.5 py-0.5 font-mono text-[10px] text-blue-50">
            N
          </span>
        </button>
      </div>

      {/* Incident Manager Oversight Queue Banner */}
      {awaitingManagerReview.length > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-white via-emerald-50/50 to-blue-50/50 p-4 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Crown className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  {isManager
                    ? "Your Incident Manager Final Review Queue"
                    : "Pending Incident Manager Final Review"}
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  {awaitingManagerReview.length} incident review
                  {awaitingManagerReview.length > 1 ? "s" : ""} ready for final oversight
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {awaitingManagerReview.slice(0, 3).map((inc) => (
                <Link
                  key={inc.id}
                  href={`/incidents/${inc.id}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-blue-950 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors"
                >
                  <span className="font-mono text-emerald-700">
                    {inc.incidentKey}
                  </span>
                  <span className="max-w-[200px] truncate">{inc.title}</span>
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] text-blue-700">
                    {inc.submittedTeamsCount}/{inc.totalTeamsCount} teams
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-blue-700">
            Awaiting Manager Review
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold tabular-nums text-blue-950">
              {awaitingManagerReview.length}
            </span>
            <span className="text-xs font-medium text-emerald-700">
              {finalizedCount} finalized
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-blue-700">
            Mean Time to Resolve
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold tabular-nums text-blue-950">
              {avgMttr !== null ? formatMinutes(avgMttr) : "—"}
            </span>
            <Clock className="h-4 w-4 text-blue-400" />
          </div>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-blue-700">
            Open Action Items
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold tabular-nums text-blue-950">
              {openActions}
            </span>
            <Link
              href="/actions"
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              Tracker →
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-blue-700">
            Action Health
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span
              className={`text-2xl font-bold tabular-nums ${
                overdueActions > 0 ? "text-blue-900" : "text-emerald-700"
              }`}
            >
              {overdueActions > 0 ? `${overdueActions} overdue` : "All on track"}
            </span>
            {overdueActions > 0 ? (
              <AlertCircle className="h-4 w-4 text-blue-700" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between rounded-2xl border border-blue-100 bg-white p-3.5 shadow-xs">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-400" />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by key, title, assigned team, or affected system... (press /)"
            className="w-full rounded-xl border border-blue-100 bg-blue-50/40 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="Filter by review status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-medium text-blue-900 focus:border-blue-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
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
            className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-medium text-blue-900 focus:border-blue-500 focus:outline-none"
          >
            <option value="ALL">All Severities</option>
            {SEVERITY_OPTIONS.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Incident List */}
      <div className="rounded-2xl border border-blue-100 bg-white overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-blue-700">
            Loading incident reviews...
          </div>
        ) : incidents.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="text-sm font-medium text-slate-700">
              No incidents match your current filters.
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              Create New PIR
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-blue-100 bg-blue-50/60 text-[11px] font-bold uppercase tracking-wider text-blue-800">
                  <th className="py-3 px-4">Incident</th>
                  <th className="py-3 px-3">Severity &amp; Status</th>
                  <th className="py-3 px-3">Assigned Teams</th>
                  <th className="py-3 px-3">Affected Systems</th>
                  <th className="py-3 px-3">Date / MTTR</th>
                  <th className="py-3 px-3">Open Actions</th>
                  <th className="py-3 px-4 text-right">Workspace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50 text-sm">
                {incidents.map((inc) => {
                  const metrics = computeIncidentMetrics(
                    inc.occurredAt,
                    inc.detectedAt,
                    inc.resolvedAt
                  );
                  return (
                    <tr
                      key={inc.id}
                      className="hover:bg-blue-50/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <span className="font-mono text-xs font-bold text-blue-700">
                            {inc.incidentKey}
                          </span>
                          <span className="rounded bg-blue-50 border border-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                            {inc.rootCauseCategory}
                          </span>
                        </div>
                        <Link
                          href={`/incidents/${inc.id}`}
                          className="font-semibold text-slate-900 hover:text-blue-700 line-clamp-1"
                        >
                          {inc.title}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          {inc.incidentManager && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <Crown className="h-3 w-3" />
                              IM: {inc.incidentManager.name}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3 w-3 text-blue-400" />
                            {inc.openCommentCount} open
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1.5">
                          <SeverityBadge severity={inc.severity} />
                          <PirStatusBadge status={inc.status} />
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="space-y-1">
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900">
                            <Users className="h-3.5 w-3.5 text-blue-600" />
                            {inc.submittedTeamsCount}/{inc.totalTeamsCount} submitted
                          </div>
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {inc.teamAssignments.map((t) => (
                              <span
                                key={t.id}
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
                                  t.status === "APPROVED"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : t.status === "SUBMITTED"
                                      ? "bg-blue-600 text-white border-blue-700"
                                      : "bg-white text-blue-800 border-blue-200"
                                }`}
                              >
                                {t.teamName}
                              </span>
                            ))}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {inc.affectedServices.length === 0 ? (
                            <span className="text-xs text-slate-400">—</span>
                          ) : (
                            inc.affectedServices.map((svc) => (
                              <span
                                key={svc}
                                className="rounded bg-blue-50/70 border border-blue-100 px-1.5 py-0.5 font-mono text-[11px] text-blue-900"
                              >
                                {svc}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="text-xs font-medium text-slate-800 tabular-nums">
                          {new Date(inc.occurredAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          MTTR: {formatMinutes(metrics.mttrMinutes)}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center rounded-md bg-blue-50 border border-blue-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-blue-800">
                            {inc.openActionCount} open
                          </span>
                          {inc.overdueActionCount > 0 && (
                            <span className="inline-flex items-center rounded-md bg-blue-900 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                              {inc.overdueActionCount} overdue
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Link
                          href={`/incidents/${inc.id}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
                        >
                          Open PIR
                          <ArrowUpRight className="h-3.5 w-3.5" />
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

      <CreateIncidentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={loadIncidents}
      />
    </div>
  );
}
