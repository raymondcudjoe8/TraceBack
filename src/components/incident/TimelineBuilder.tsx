"use client";

import React, { useMemo, useState } from "react";
import {
  CheckSquare,
  FileSpreadsheet,
  MessageSquare,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useActiveUser } from "@/components/UserContext";
import {
  parseBulkTimelineInput,
  type ParsedTimelineEvent,
} from "@/lib/timeline-parser";
import { TIMELINE_EVENT_TYPES, type TimelineEventType } from "@/lib/types";
import { SectionComments } from "./SectionComments";
import type { TimelineEventRecord } from "./types";

interface TimelineBuilderProps {
  incidentId: string;
  occurredAt: string;
  events: TimelineEventRecord[];
  onRefresh: () => void;
  onCreateAction: () => void;
}

const EVENT_TYPE_STYLES: Record<string, string> = {
  ALERT: "bg-danger text-white border-danger",
  STATUS_CHANGE: "bg-accent-soft text-accent-hover border-line-strong",
  MITIGATION: "bg-success-soft text-success border-success",
  ACTION: "bg-surface-subtle text-ink border-line",
  COMMUNICATION: "bg-success text-white border-success",
  NOTE: "bg-surface text-ink-muted border-line",
};

const SAMPLE_LOG = `[14:12] @priya: Spine-02 BGP peering flap detected across Transit Gateway
2026-11-18T14:17:00Z [ALERT] (CloudWatch) DB & Cloud VPC health checks failing
[14:21] @maya: Assigned Network, Database, and Cloud Infra teams
[14:36] Devon Brooks: Recycled half-open PgBouncer client sockets
14:44 UTC [Network Ops] @priya: Drained faulty BGP peer and restored ECMP routes
15:04 UTC - Status page updated to Resolved`;

export function TimelineBuilder({
  incidentId,
  occurredAt,
  events,
  onRefresh,
  onCreateAction,
}: TimelineBuilderProps) {
  const { activeUser } = useActiveUser();
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [expandedComments, setExpandedComments] = useState<
    Record<string, boolean>
  >({});

  const [timestamp, setTimestamp] = useState(() =>
    new Date(occurredAt).toISOString().slice(0, 16)
  );
  const [eventType, setEventType] = useState<TimelineEventType>("NOTE");
  const [source, setSource] = useState("Manual");
  const [description, setDescription] = useState("");
  const [adding, setAdding] = useState(false);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [rawBulkText, setRawBulkText] = useState("");
  const [previewEvents, setPreviewEvents] = useState<ParsedTimelineEvent[]>([]);
  const [importing, setImporting] = useState(false);

  const filteredEvents = useMemo(() => {
    if (typeFilter === "ALL") return events;
    return events.filter((e) => e.eventType === typeFilter);
  }, [events, typeFilter]);

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;
    setAdding(true);
    try {
      const res = await fetch(`/api/incidents/${incidentId}/timeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timestamp: new Date(`${timestamp}Z`).toISOString(),
          eventType,
          source: source.trim() || "Manual",
          description: description.trim(),
          authorName: activeUser?.name ?? "Responder",
          authorId: activeUser?.id ?? null,
        }),
      });
      if (res.ok) {
        setDescription("");
        onRefresh();
      }
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    await fetch(`/api/incidents/${incidentId}/timeline/${eventId}`, {
      method: "DELETE",
    });
    onRefresh();
  };

  const handleParsePreview = () => {
    const parsed = parseBulkTimelineInput(
      rawBulkText,
      occurredAt,
      activeUser?.name ?? "Responder"
    );
    setPreviewEvents(parsed);
  };

  const handleConfirmBulkImport = async () => {
    if (previewEvents.length === 0) return;
    setImporting(true);
    try {
      const res = await fetch(`/api/incidents/${incidentId}/timeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          events: previewEvents.map((ev) => ({
            timestamp: ev.timestamp,
            eventType: ev.eventType,
            source: ev.source,
            description: ev.description,
            authorName: ev.authorName,
            authorId: activeUser?.id ?? null,
          })),
        }),
      });
      if (res.ok) {
        setBulkOpen(false);
        setRawBulkText("");
        setPreviewEvents([]);
        onRefresh();
      }
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTypeFilter("ALL")}
            className={`tb-interactive min-h-[38px] rounded-sm px-3 py-1.5 text-xs font-semibold ${
              typeFilter === "ALL"
                ? "bg-accent text-white"
                : "bg-surface-subtle text-ink-muted hover:text-ink"
            }`}
          >
            All ({events.length})
          </button>
          {TIMELINE_EVENT_TYPES.map((t) => {
            const count = events.filter((e) => e.eventType === t).length;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`tb-interactive min-h-[38px] rounded-sm px-3 py-1.5 text-xs font-semibold ${
                  typeFilter === t
                    ? "bg-accent text-white"
                    : "bg-surface-subtle text-ink-muted hover:text-ink"
                }`}
              >
                {t.replace("_", " ")} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCreateAction}
            className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            <CheckSquare className="h-4 w-4" strokeWidth={1.75} />
            Add action
          </button>
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-success px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95"
          >
            <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} />
            Bulk paste logs
          </button>
        </div>
      </div>

      {/* Add Single Entry */}
      <form
        onSubmit={handleAddSingle}
        className="rounded-lg border border-line bg-surface p-5 space-y-3"
      >
        <h2 className="text-base font-bold text-ink">Add timeline entry</h2>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            aria-label="Event timestamp"
            type="datetime-local"
            value={timestamp}
            onChange={(e) => setTimestamp(e.target.value)}
            className="min-h-[44px] sm:col-span-3 rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs tabular-nums text-ink focus:border-accent focus:outline-none"
          />
          <select
            aria-label="Event type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value as TimelineEventType)}
            className="min-h-[44px] sm:col-span-2 rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs font-medium text-ink focus:border-accent focus:outline-none"
          >
            {TIMELINE_EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            aria-label="Event source"
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Source (Slack, CloudWatch)"
            className="min-h-[44px] sm:col-span-2 rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
          />
          <input
            aria-label="Event description"
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened at this timestamp"
            className="min-h-[44px] sm:col-span-4 rounded-sm border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={adding || !description.trim()}
            className="tb-interactive min-h-[44px] sm:col-span-1 inline-flex items-center justify-center gap-1 rounded-md bg-accent px-3 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-40"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            {adding ? "…" : "Add"}
          </button>
        </div>
      </form>

      {/* Chronological Timeline Stream */}
      <div className="rounded-lg border border-line bg-surface p-5 sm:p-6">
        {filteredEvents.length === 0 ? (
          <div className="py-10 text-center text-sm text-ink-muted">
            No timeline events match this filter yet.
          </div>
        ) : (
          <div className="relative border-l border-line-strong ml-3 pl-6 space-y-5">
            {filteredEvents.map((ev) => {
              const openCommentCount = ev.comments.filter((c) => !c.resolved).length;
              const isExpanded = Boolean(expandedComments[ev.id]);

              return (
                <div key={ev.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[30px] top-2 h-2.5 w-2.5 rounded-full border-2 border-surface bg-accent"
                  />
                  <div className="rounded-md bg-surface-subtle p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                          {new Date(ev.timestamp)
                            .toISOString()
                            .replace("T", " ")
                            .slice(0, 19)}{" "}
                          UTC
                        </span>
                        <span
                          className={`rounded-sm border px-2 py-0.5 text-xs font-semibold ${
                            EVENT_TYPE_STYLES[ev.eventType] ??
                            "bg-surface text-ink-muted border-line"
                          }`}
                        >
                          {ev.eventType}
                        </span>
                        <span className="rounded-sm bg-surface border border-line px-2 py-0.5 text-xs font-medium text-ink">
                          {ev.source}
                        </span>
                        <span className="text-xs text-ink-muted">
                          by <strong className="font-semibold text-ink">{ev.authorName}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedComments((prev) => ({
                              ...prev,
                              [ev.id]: !isExpanded,
                            }))
                          }
                          className={`tb-interactive inline-flex min-h-[36px] items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-semibold ${
                            isExpanded || openCommentCount > 0
                              ? "bg-accent-soft text-accent-hover"
                              : "bg-surface text-ink-muted hover:text-ink"
                          }`}
                        >
                          <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {ev.comments.length}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev.id)}
                          aria-label="Delete event"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    <p className="measure-prose text-sm text-ink leading-relaxed">
                      {ev.description}
                    </p>

                    {isExpanded && (
                      <SectionComments
                        incidentId={incidentId}
                        targetType="TIMELINE_EVENT"
                        timelineEventId={ev.id}
                        comments={ev.comments}
                        onRefresh={onRefresh}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bulk Paste / Import Modal */}
      {bulkOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-parser-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-danger/45 p-4"
        >
          <div className="w-full max-w-3xl rounded-lg border border-line bg-surface overflow-hidden">
            <div className="flex items-center justify-between bg-surface-subtle px-6 py-4">
              <div>
                <h2
                  id="bulk-parser-heading"
                  className="text-lg font-bold text-ink"
                >
                  Bulk timeline paste and parser
                </h2>
                <p className="text-sm text-ink-muted">
                  Paste raw chat threads, alerts, or UTC timestamps to convert into structured events.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setBulkOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="raw-bulk-logs"
                  className="text-sm font-semibold text-ink"
                >
                  Raw log or chat lines
                </label>
                <button
                  type="button"
                  onClick={() => setRawBulkText(SAMPLE_LOG)}
                  className="text-xs font-semibold text-accent-hover hover:underline"
                >
                  Load sample transcript
                </button>
              </div>

              <textarea
                id="raw-bulk-logs"
                rows={6}
                value={rawBulkText}
                onChange={(e) => setRawBulkText(e.target.value)}
                placeholder="[14:21] @priya: Drained BGP peer"
                className="w-full rounded-sm border border-line-strong bg-surface p-3 font-mono text-xs text-ink focus:border-accent focus:outline-none"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleParsePreview}
                  disabled={!rawBulkText.trim()}
                  className="tb-interactive min-h-[44px] rounded-md border border-line-strong bg-surface-subtle px-4 py-2 text-xs font-semibold text-ink hover:bg-accent-soft disabled:opacity-40"
                >
                  Parse and preview events
                </button>
              </div>

              {previewEvents.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-success">
                    {previewEvents.length} events ready to import
                  </div>
                  <div className="rounded-md border border-line overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-surface-subtle border-b border-line text-ink-muted">
                        <tr>
                          <th className="py-2.5 px-3">Timestamp (UTC)</th>
                          <th className="py-2.5 px-2">Type</th>
                          <th className="py-2.5 px-2">Source</th>
                          <th className="py-2.5 px-2">Author</th>
                          <th className="py-2.5 px-3">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {previewEvents.map((ev, idx) => (
                          <tr key={idx}>
                            <td className="py-2 px-3 font-mono whitespace-nowrap text-ink-muted tabular-nums">
                              {ev.timestamp.replace("T", " ").slice(0, 19)}
                            </td>
                            <td className="py-2 px-2">
                              <select
                                value={ev.eventType}
                                onChange={(e) => {
                                  const next = [...previewEvents];
                                  next[idx] = {
                                    ...next[idx],
                                    eventType: e.target.value as TimelineEventType,
                                  };
                                  setPreviewEvents(next);
                                }}
                                className="rounded-sm border border-line-strong bg-surface px-1.5 py-1 text-xs"
                              >
                                {TIMELINE_EVENT_TYPES.map((t) => (
                                  <option key={t} value={t}>
                                    {t}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={ev.source}
                                onChange={(e) => {
                                  const next = [...previewEvents];
                                  next[idx] = {
                                    ...next[idx],
                                    source: e.target.value,
                                  };
                                  setPreviewEvents(next);
                                }}
                                className="w-28 rounded-sm border border-line-strong bg-surface px-1.5 py-1 text-xs"
                              />
                            </td>
                            <td className="py-2 px-2 text-ink-muted">
                              {ev.authorName}
                            </td>
                            <td className="py-2 px-3 text-ink">
                              {ev.description}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-surface-subtle">
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="tb-interactive min-h-[44px] rounded-md border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-canvas"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={previewEvents.length === 0 || importing}
                onClick={handleConfirmBulkImport}
                className="tb-interactive min-h-[44px] rounded-md bg-success px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-40"
              >
                {importing
                  ? "Importing…"
                  : `Import ${previewEvents.length} events`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
