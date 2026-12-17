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
  ALERT: "bg-blue-900 text-white border-blue-900",
  STATUS_CHANGE: "bg-blue-50 text-blue-800 border-blue-200",
  MITIGATION: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ACTION: "bg-sky-50 text-sky-800 border-sky-200",
  COMMUNICATION: "bg-emerald-600 text-white border-emerald-700",
  NOTE: "bg-white text-slate-700 border-blue-200",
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTypeFilter("ALL")}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              typeFilter === "ALL"
                ? "bg-blue-600 text-white"
                : "bg-blue-50 text-blue-800 hover:bg-blue-100"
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
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  typeFilter === t
                    ? "bg-blue-600 text-white"
                    : "bg-blue-50 text-blue-800 hover:bg-blue-100"
                }`}
              >
                {t.replace("_", " ")} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCreateAction}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-50"
          >
            <CheckSquare className="h-3.5 w-3.5" />
            Add Action
          </button>
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 shadow-xs"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Bulk Paste / Import
          </button>
        </div>
      </div>

      <form
        onSubmit={handleAddSingle}
        className="rounded-2xl border border-blue-100 bg-white p-4 space-y-3"
      >
        <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
          Add Timeline Entry
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="datetime-local"
            value={timestamp}
            onChange={(e) => setTimestamp(e.target.value)}
            className="sm:col-span-3 rounded-xl border border-blue-200 px-2.5 py-1.5 text-xs tabular-nums focus:border-blue-600 focus:outline-none"
          />
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value as TimelineEventType)}
            className="sm:col-span-2 rounded-xl border border-blue-200 bg-white px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
          >
            {TIMELINE_EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Source (Slack, CloudWatch...)"
            className="sm:col-span-2 rounded-xl border border-blue-200 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
          />
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened at this timestamp..."
            className="sm:col-span-4 rounded-xl border border-blue-200 px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={adding || !description.trim()}
            className="sm:col-span-1 inline-flex items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-blue-100 bg-white p-5">
        {filteredEvents.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            No timeline events match this filter yet.
          </div>
        ) : (
          <div className="relative border-l-2 border-blue-200 ml-3 pl-6 space-y-5">
            {filteredEvents.map((ev) => {
              const openCommentCount = ev.comments.filter((c) => !c.resolved).length;
              const isExpanded = Boolean(expandedComments[ev.id]);

              return (
                <div key={ev.id} className="relative">
                  <span className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-blue-600 ring-1 ring-blue-300" />
                  <div className="rounded-xl border border-blue-100 bg-blue-50/30 p-3.5 hover:bg-white transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-900 tabular-nums">
                          {new Date(ev.timestamp).toISOString().replace("T", " ").slice(0, 19)} UTC
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            EVENT_TYPE_STYLES[ev.eventType] ??
                            "bg-white text-blue-800 border-blue-200"
                          }`}
                        >
                          {ev.eventType}
                        </span>
                        <span className="rounded bg-white border border-blue-200 px-1.5 py-0.5 text-[11px] font-medium text-blue-800">
                          {ev.source}
                        </span>
                        <span className="text-xs text-slate-500">
                          by <strong className="font-medium text-slate-700">{ev.authorName}</strong>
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
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                            isExpanded || openCommentCount > 0
                              ? "bg-blue-50 text-blue-800"
                              : "text-slate-500 hover:bg-blue-50"
                          }`}
                        >
                          <MessageSquare className="h-3 w-3" />
                          {ev.comments.length}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev.id)}
                          aria-label="Delete event"
                          className="rounded p-1 text-slate-400 hover:bg-blue-100 hover:text-blue-800"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-800 leading-relaxed">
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

      {bulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/35 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl rounded-2xl border border-blue-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/60 px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-blue-950">
                  Bulk Timeline Paste &amp; Parser
                </h3>
                <p className="text-xs text-blue-700">
                  Paste raw Slack threads, alerts, or UTC timestamps to parse into structured events.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="rounded-lg p-1 text-blue-500 hover:bg-blue-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Raw Log / Chat Lines
                </label>
                <button
                  type="button"
                  onClick={() => setRawBulkText(SAMPLE_LOG)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  Load sample transcript
                </button>
              </div>

              <textarea
                rows={6}
                value={rawBulkText}
                onChange={(e) => setRawBulkText(e.target.value)}
                placeholder="[14:21] @priya: Drained BGP peer&#10;2026-11-18T14:44:00Z [MITIGATION] (Network Ops) Restored connectivity"
                className="w-full rounded-xl border border-blue-200 p-3 font-mono text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleParsePreview}
                  disabled={!rawBulkText.trim()}
                  className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-40"
                >
                  Parse &amp; Preview Events
                </button>
              </div>

              {previewEvents.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-emerald-700">
                    Parsed Preview ({previewEvents.length} events ready to import)
                  </div>
                  <div className="rounded-xl border border-blue-100 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-blue-50 border-b border-blue-100 text-blue-800">
                        <tr>
                          <th className="py-2 px-3">Timestamp (UTC)</th>
                          <th className="py-2 px-2">Type</th>
                          <th className="py-2 px-2">Source</th>
                          <th className="py-2 px-2">Author</th>
                          <th className="py-2 px-3">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50">
                        {previewEvents.map((ev, idx) => (
                          <tr key={idx}>
                            <td className="py-2 px-3 font-mono whitespace-nowrap text-slate-600">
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
                                className="rounded border border-blue-200 px-1.5 py-0.5 text-[11px]"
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
                                className="w-28 rounded border border-blue-200 px-1.5 py-0.5 text-[11px]"
                              />
                            </td>
                            <td className="py-2 px-2 text-slate-600">
                              {ev.authorName}
                            </td>
                            <td className="py-2 px-3 text-slate-800">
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

            <div className="flex items-center justify-end gap-2 border-t border-blue-100 px-5 py-3.5 bg-blue-50/40">
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="rounded-xl border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={previewEvents.length === 0 || importing}
                onClick={handleConfirmBulkImport}
                className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
              >
                {importing
                  ? "Importing..."
                  : `Import ${previewEvents.length} Events`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
