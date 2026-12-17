"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BarChart3, BookOpen, Search, ServerCrash } from "lucide-react";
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
    <div className="space-y-8 tb-reveal">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">
          Incident knowledge archive
        </h1>
        <p className="measure-prose text-base text-ink-muted">
          Search completed root cause analyses, spot recurring failure patterns, and reuse verified mitigations across systems.
        </p>
      </div>

      {/* Search & Multi-Facet Filter Form */}
      <section
        aria-label="Search archive"
        className="rounded-lg border border-line bg-surface p-5 space-y-4"
      >
        <div className="relative">
          <label htmlFor="archive-search" className="sr-only">
            Search archive text
          </label>
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
            strokeWidth={1.75}
          />
          <input
            id="archive-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search across RCA notes, 5-Whys, timeline logs, and fixes"
            className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface pl-10 pr-4 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3">
          <div>
            <label
              htmlFor="archive-scope"
              className="block text-xs font-semibold text-ink-muted mb-1"
            >
              Review stage
            </label>
            <select
              id="archive-scope"
              value={statusScope}
              onChange={(e) => setStatusScope(e.target.value)}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs font-medium text-ink"
            >
              <option value="ALL">All PIRs</option>
              <option value="FINALIZED">Finalized only</option>
              <option value="IN_REVIEW">Manager review</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="archive-severity"
              className="block text-xs font-semibold text-ink-muted mb-1"
            >
              Severity
            </label>
            <select
              id="archive-severity"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs font-medium text-ink"
            >
              <option value="ALL">All severities</option>
              {SEVERITY_OPTIONS.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="archive-category"
              className="block text-xs font-semibold text-ink-muted mb-1"
            >
              Category
            </label>
            <select
              id="archive-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs font-medium text-ink"
            >
              <option value="ALL">All categories</option>
              {ROOT_CAUSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="archive-service"
              className="block text-xs font-semibold text-ink-muted mb-1"
            >
              System
            </label>
            <input
              id="archive-service"
              type="text"
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="postgres-primary"
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="archive-from"
              className="block text-xs font-semibold text-ink-muted mb-1"
            >
              From date
            </label>
            <input
              id="archive-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs tabular-nums text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="archive-to"
              className="block text-xs font-semibold text-ink-muted mb-1"
            >
              To date
            </label>
            <input
              id="archive-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs tabular-nums text-ink"
            />
          </div>
        </div>
      </section>

      {/* Pattern Analytics */}
      {analytics && (
        <section
          aria-label="Failure pattern analytics"
          className="grid grid-cols-1 lg:grid-cols-3 gap-4"
        >
          <div className="rounded-lg border border-line bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink flex items-center gap-2">
                <BarChart3
                  className="h-4 w-4 text-accent-hover"
                  strokeWidth={1.75}
                />
                Root cause patterns
              </h2>
              <span className="text-xs text-ink-muted tabular-nums">
                {analytics.totalCount} matches
              </span>
            </div>
            {analytics.topCategories.length === 0 ? (
              <p className="text-xs text-ink-muted">No pattern data yet.</p>
            ) : (
              <div className="space-y-2.5">
                {analytics.topCategories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() =>
                      setCategory((prev) =>
                        prev === cat.name ? "ALL" : cat.name
                      )
                    }
                    className="w-full text-left py-1"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-ink">{cat.name}</span>
                      <span className="tabular-nums text-accent-hover font-semibold">
                        {cat.count}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-surface-subtle overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent"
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

          <div className="rounded-lg border border-line bg-surface p-5 space-y-3">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <ServerCrash className="h-4 w-4 text-danger" strokeWidth={1.75} />
              Frequently affected systems
            </h2>
            {analytics.topServices.length === 0 ? (
              <p className="text-xs text-ink-muted">No systems tagged.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {analytics.topServices.map((svc) => (
                  <button
                    key={svc.name}
                    type="button"
                    onClick={() =>
                      setService((prev) => (prev === svc.name ? "" : svc.name))
                    }
                    className={`tb-interactive inline-flex min-h-[36px] items-center gap-2 rounded-sm border px-2.5 py-1 text-xs font-mono ${
                      service === svc.name
                        ? "border-accent bg-accent text-white"
                        : "border-line bg-surface-subtle text-ink hover:border-line-strong"
                    }`}
                  >
                    <span>{svc.name}</span>
                    <span className="font-sans font-semibold tabular-nums">
                      {svc.count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-line bg-surface p-5 flex flex-col justify-between space-y-3">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-success" strokeWidth={1.75} />
              Knowledge base health
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md bg-success-soft p-3.5">
                <div className="text-xs font-medium text-success">
                  Finalized PIRs
                </div>
                <div className="text-xl font-bold tabular-nums text-ink mt-0.5">
                  {analytics.finalizedCount} / {analytics.totalCount}
                </div>
              </div>
              <div className="rounded-md bg-surface-subtle p-3.5">
                <div className="text-xs font-medium text-ink-muted">
                  Average MTTR
                </div>
                <div className="text-xl font-bold tabular-nums text-ink mt-0.5">
                  {analytics.avgMttrMinutes !== null
                    ? formatMinutes(analytics.avgMttrMinutes)
                    : "—"}
                </div>
              </div>
            </div>
            <p className="text-xs text-ink-muted">
              Select any category bar or system tag above to pivot search results.
            </p>
          </div>
        </section>
      )}

      {/* Search Results */}
      <section aria-label="Archived incidents" className="space-y-4">
        {loading ? (
          <div className="rounded-lg border border-line bg-surface p-12 text-center text-sm text-ink-muted">
            Searching incident archive…
          </div>
        ) : incidents.length === 0 ? (
          <div className="rounded-lg border border-line bg-surface p-12 text-center text-sm text-ink-muted">
            No archived PIRs match those search criteria.
          </div>
        ) : (
          incidents.map((inc) => (
            <article
              key={inc.id}
              className="rounded-lg border border-line bg-surface p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-accent-hover">
                    {inc.incidentKey}
                  </span>
                  <SeverityBadge severity={inc.severity} />
                  <PirStatusBadge status={inc.status} />
                  <span className="text-xs font-medium text-ink-muted">
                    {inc.rootCauseCategory}
                  </span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {new Date(inc.occurredAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <Link
                  href={`/incidents/${inc.id}`}
                  className="inline-flex min-h-[38px] items-center gap-1 text-xs font-semibold text-accent-hover hover:underline"
                >
                  Read full PIR
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>

              <div className="space-y-1.5">
                <Link
                  href={`/incidents/${inc.id}`}
                  className="block font-display text-lg font-bold text-ink hover:text-accent-hover"
                >
                  {inc.title}
                </Link>
                {inc.executiveSummary && (
                  <p className="measure-prose text-sm text-ink-muted leading-relaxed line-clamp-2">
                    {inc.executiveSummary}
                  </p>
                )}
              </div>

              {inc.primaryRootCause && (
                <div className="rounded-md bg-surface-subtle px-3.5 py-2.5 text-sm text-ink">
                  <span className="font-semibold">Root cause: </span>
                  {inc.primaryRootCause}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-ink-muted">
                <div className="flex flex-wrap gap-1.5">
                  {inc.affectedServices.map((svc) => (
                    <span
                      key={svc}
                      className="rounded-sm bg-surface-subtle border border-line px-2 py-0.5 font-mono text-xs text-ink"
                    >
                      {svc}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-4 tabular-nums">
                  <span>MTTD {formatMinutes(inc.metrics.mttdMinutes)}</span>
                  <span>MTTR {formatMinutes(inc.metrics.mttrMinutes)}</span>
                  <span className="font-semibold text-success">
                    Actions verified {inc.verifiedActionCount}/
                    {inc.totalActionCount}
                  </span>
                </div>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
