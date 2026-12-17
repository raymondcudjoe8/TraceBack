"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Search,
  ServerCrash,
} from "lucide-react";
import { PirStatusBadge, SeverityBadge } from "@/components/Badges";
import { formatMinutes } from "@/lib/metrics";
import { ROOT_CAUSE_CATEGORIES, SEVERITY_OPTIONS } from "@/lib/types";

interface ArchiveIncident {
  id: string;
  incidentKey: string;
  title: string;
  status: string;
  severity: string;
  rootCauseCategory: string;
  affectedServices: string[];
  occurredAt: string;
  executiveSummary: string;
  primaryRootCause: string;
  metrics: {
    mttdMinutes: number | null;
    mttrMinutes: number | null;
    totalDurationMinutes: number | null;
  };
  verifiedActionCount: number;
  totalActionCount: number;
}

interface ArchiveAnalytics {
  totalCount: number;
  finalizedCount: number;
  avgMttrMinutes: number | null;
  topCategories: { name: string; count: number }[];
  topServices: { name: string; count: number }[];
}

export default function ArchivePage() {
  const [incidents, setIncidents] = useState<ArchiveIncident[]>([]);
  const [analytics, setAnalytics] = useState<ArchiveAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [severity, setSeverity] = useState("ALL");
  const [category, setCategory] = useState("ALL");
  const [service, setService] = useState("");
  const [statusScope, setStatusScope] = useState("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const searchArchive = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (severity !== "ALL") params.set("severity", severity);
      if (category !== "ALL") params.set("category", category);
      if (service.trim()) params.set("service", service.trim());
      if (statusScope !== "ALL") params.set("status", statusScope);
      if (from) params.set("from", from);
      if (to) params.set("to", to);

      const res = await fetch(`/api/archive?${params.toString()}`);
      const data = await res.json();
      setIncidents(data.incidents ?? []);
      setAnalytics(data.analytics ?? null);
    } catch (err) {
      console.error("Archive search error:", err);
    } finally {
      setLoading(false);
    }
  }, [q, severity, category, service, statusScope, from, to]);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchArchive();
    }, 180);
    return () => clearTimeout(timer);
  }, [searchArchive]);

  const maxCategoryCount = Math.max(
    1,
    ...(analytics?.topCategories.map((c) => c.count) ?? [1])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-blue-950">
          Searchable Incident Archive
        </h1>
        <p className="text-sm text-slate-600">
          Explore historical PIRs, recurring root cause patterns, and proven fixes across systems.
        </p>
      </div>

      {/* Search & Multi-Facet Filter Bar */}
      <div className="rounded-2xl border border-blue-100 bg-white p-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Full-text search across RCA, 5-Whys, summaries, timeline notes, and fixes..."
            className="w-full rounded-xl border border-blue-100 bg-blue-50/40 pl-9 pr-3 py-2 text-sm focus:bg-white focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">
          <select
            aria-label="Filter archive by scope"
            value={statusScope}
            onChange={(e) => setStatusScope(e.target.value)}
            className="rounded-xl border border-blue-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="ALL">All PIRs</option>
            <option value="FINALIZED">Finalized Only</option>
            <option value="IN_REVIEW">Manager Review</option>
          </select>

          <select
            aria-label="Filter archive by severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="rounded-xl border border-blue-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="ALL">All Severities</option>
            {SEVERITY_OPTIONS.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter archive by root cause category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-blue-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="ALL">All Categories</option>
            {ROOT_CAUSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={service}
            onChange={(e) => setService(e.target.value)}
            placeholder="Affected system..."
            className="rounded-xl border border-blue-200 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
          />

          <input
            type="date"
            aria-label="From date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-xl border border-blue-200 px-2.5 py-1.5 text-xs tabular-nums"
          />

          <input
            type="date"
            aria-label="To date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-xl border border-blue-200 px-2.5 py-1.5 text-xs tabular-nums"
          />
        </div>
      </div>

      {/* Pattern Analytics */}
      {analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-blue-100 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-800 flex items-center gap-1.5">
                <BarChart3 className="h-3.5 w-3.5 text-blue-600" />
                Root Cause Patterns
              </div>
              <span className="text-xs text-slate-400 tabular-nums">
                {analytics.totalCount} matches
              </span>
            </div>
            {analytics.topCategories.length === 0 ? (
              <div className="text-xs text-slate-400">No pattern data yet.</div>
            ) : (
              <div className="space-y-2">
                {analytics.topCategories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() =>
                      setCategory((prev) =>
                        prev === cat.name ? "ALL" : cat.name
                      )
                    }
                    className="w-full text-left group"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 group-hover:text-blue-700">
                        {cat.name}
                      </span>
                      <span className="tabular-nums text-blue-700 font-semibold">
                        {cat.count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-blue-50 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{
                          width: `${Math.round(
                            (cat.count / maxCategoryCount) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-blue-100 bg-white p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-800 flex items-center gap-1.5">
              <ServerCrash className="h-3.5 w-3.5 text-blue-700" />
              Frequently Affected Systems
            </div>
            {analytics.topServices.length === 0 ? (
              <div className="text-xs text-slate-400">No services tagged.</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {analytics.topServices.map((svc) => (
                  <button
                    key={svc.name}
                    type="button"
                    onClick={() =>
                      setService((prev) => (prev === svc.name ? "" : svc.name))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-mono transition-colors ${
                      service === svc.name
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-blue-200 bg-blue-50/50 text-blue-900 hover:bg-blue-100"
                    }`}
                  >
                    <span>{svc.name}</span>
                    <span className="rounded bg-white px-1 text-[10px] font-sans font-bold text-blue-700">
                      {svc.count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-white p-4 flex flex-col justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
              Knowledge Base Health
            </div>
            <div className="grid grid-cols-2 gap-3 my-2">
              <div className="rounded-xl bg-emerald-50/60 p-3 border border-emerald-100">
                <div className="text-[11px] text-emerald-800">Finalized PIRs</div>
                <div className="text-xl font-bold tabular-nums text-emerald-900">
                  {analytics.finalizedCount} / {analytics.totalCount}
                </div>
              </div>
              <div className="rounded-xl bg-blue-50/60 p-3 border border-blue-100">
                <div className="text-[11px] text-blue-800">Avg MTTR</div>
                <div className="text-xl font-bold tabular-nums text-blue-950">
                  {analytics.avgMttrMinutes !== null
                    ? formatMinutes(analytics.avgMttrMinutes)
                    : "—"}
                </div>
              </div>
            </div>
            <div className="text-[11px] text-slate-500">
              Click any category or system tag above to filter archived reviews.
            </div>
          </div>
        </div>
      )}

      {/* Search Results */}
      <div className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-10 text-center text-sm text-blue-700">
            Searching incident archive...
          </div>
        ) : incidents.length === 0 ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-10 text-center text-sm text-slate-400">
            No archived PIRs match those search criteria.
          </div>
        ) : (
          incidents.map((inc) => (
            <article
              key={inc.id}
              className="rounded-2xl border border-blue-100 bg-white p-5 hover:border-blue-300 transition-colors space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-blue-700">
                    {inc.incidentKey}
                  </span>
                  <SeverityBadge severity={inc.severity} />
                  <PirStatusBadge status={inc.status} />
                  <span className="rounded bg-blue-50 border border-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
                    {inc.rootCauseCategory}
                  </span>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {new Date(inc.occurredAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <Link
                  href={`/incidents/${inc.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  Read Full PIR
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div>
                <Link
                  href={`/incidents/${inc.id}`}
                  className="text-base font-bold text-slate-900 hover:text-blue-700"
                >
                  {inc.title}
                </Link>
                {inc.executiveSummary && (
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed line-clamp-2">
                    {inc.executiveSummary}
                  </p>
                )}
              </div>

              {inc.primaryRootCause && (
                <div className="rounded-xl bg-blue-50/50 border border-blue-100 px-3 py-2 text-xs text-slate-700">
                  <span className="font-semibold text-blue-950">Root Cause: </span>
                  {inc.primaryRootCause}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                <div className="flex flex-wrap gap-1.5">
                  {inc.affectedServices.map((svc) => (
                    <span
                      key={svc}
                      className="rounded bg-blue-50/70 border border-blue-100 px-1.5 py-0.5 font-mono text-[11px] text-blue-900"
                    >
                      {svc}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-3 tabular-nums">
                  <span>MTTD: {formatMinutes(inc.metrics.mttdMinutes)}</span>
                  <span>MTTR: {formatMinutes(inc.metrics.mttrMinutes)}</span>
                  <span className="font-medium text-emerald-700">
                    Actions verified: {inc.verifiedActionCount}/{inc.totalActionCount}
                  </span>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
