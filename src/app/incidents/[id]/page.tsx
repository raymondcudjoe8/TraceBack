"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckSquare,
  Clock,
  Crown,
  FileText,
  History,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PirStatusBadge, SeverityBadge } from "@/components/Badges";
import { CollaborationPanel } from "@/components/incident/CollaborationPanel";
import { IncidentActionsPanel } from "@/components/incident/IncidentActionsPanel";
import { QuickActionModal } from "@/components/incident/QuickActionModal";
import { StructuredReviewEditor } from "@/components/incident/StructuredReviewEditor";
import { TeamAssignmentsPanel } from "@/components/incident/TeamAssignmentsPanel";
import { TimelineBuilder } from "@/components/incident/TimelineBuilder";
import type { IncidentDetail } from "@/components/incident/types";
import { useActiveUser } from "@/components/UserContext";
import { computeIncidentMetrics, formatMinutes } from "@/lib/metrics";
import {
  isIncidentManagerRole,
  SEVERITY_OPTIONS,
  type ReviewSectionKey,
} from "@/lib/types";

type WorkspaceTab = "TEAMS" | "REVIEW" | "TIMELINE" | "ACTIONS" | "COLLAB";

export default function IncidentWorkspacePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { users, activeUser } = useActiveUser();
  const isManager = isIncidentManagerRole(activeUser?.role);

  const [incident, setIncident] = useState<IncidentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<WorkspaceTab>("TEAMS");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle"
  );
  const [actionError, setActionError] = useState("");
  const [titleDraft, setTitleDraft] = useState("");
  const [actionModalSection, setActionModalSection] = useState<string | null>(
    null
  );

  const loadIncident = useCallback(async () => {
    try {
      const res = await fetch(`/api/incidents/${id}`);
      if (!res.ok) {
        setIncident(null);
        return;
      }
      const data = await res.json();
      setIncident(data.incident);
      setTitleDraft(data.incident.title);
    } catch (err) {
      console.error("Failed to fetch incident:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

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
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "1") setTab("TEAMS");
      if (e.key === "2") setTab("REVIEW");
      if (e.key === "3") setTab("TIMELINE");
      if (e.key === "4") setTab("ACTIONS");
      if (e.key === "5") setTab("COLLAB");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handlePatch = async (patch: Record<string, unknown>) => {
    setSaveState("saving");
    setActionError("");
    try {
      const res = await fetch(`/api/incidents/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...patch,
          actorUserId: activeUser?.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error ?? "Update could not be saved.");
        setSaveState("idle");
        return;
      }
      setIncident((prev) =>
        prev
          ? {
              ...prev,
              ...data.incident,
            }
          : null
      );
      setSaveState("saved");
    } catch (err) {
      console.error("Failed to patch incident:", err);
      setSaveState("idle");
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-ink-muted">
        Loading incident workspace…
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="rounded-lg border border-line bg-surface p-12 text-center space-y-4">
        <h1 className="text-xl font-bold text-ink">Incident not found</h1>
        <Link
          href="/"
          className="tb-interactive inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Return to PIR Dashboard
        </Link>
      </div>
    );
  }

  const metrics = computeIncidentMetrics(
    incident.occurredAt,
    incident.detectedAt,
    incident.resolvedAt
  );
  const openActionCount = incident.actionItems.filter(
    (a) => a.status !== "VERIFIED"
  ).length;
  const openCommentCount = incident.comments.filter((c) => !c.resolved).length;
  const submittedTeamsCount = incident.teamAssignments.filter(
    (t) => t.status === "SUBMITTED" || t.status === "APPROVED"
  ).length;

  const stepIndex =
    incident.status === "FINALIZED"
      ? 3
      : incident.status === "IN_REVIEW"
        ? 2
        : 1;

  return (
    <div className="space-y-6 tb-reveal">
      {/* Top Wayfinding + Save State */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent-hover hover:underline"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to PIR Dashboard
        </Link>

        <div aria-live="polite" className="text-xs font-semibold">
          {saveState === "saving" && (
            <span className="inline-flex items-center gap-1.5 text-accent-hover">
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              Saving changes…
            </span>
          )}
          {saveState === "saved" && (
            <span className="inline-flex items-center gap-1.5 text-success">
              <Check className="h-4 w-4" strokeWidth={1.75} />
              All changes saved
            </span>
          )}
        </div>
      </div>

      {/* Incident Header Card */}
      <section className="rounded-lg border border-line bg-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-semibold text-accent-hover bg-accent-soft px-2.5 py-1 rounded-sm">
                {incident.incidentKey}
              </span>
              <SeverityBadge severity={incident.severity} />
              <PirStatusBadge status={incident.status} />
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted tabular-nums">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                MTTD {formatMinutes(metrics.mttdMinutes)}, MTTR{" "}
                {formatMinutes(metrics.mttrMinutes)}
              </span>
            </div>

            <div>
              <label htmlFor="incident-title-edit" className="sr-only">
                Incident title
              </label>
              <input
                id="incident-title-edit"
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => {
                  if (titleDraft.trim() && titleDraft !== incident.title) {
                    handlePatch({ title: titleDraft.trim() });
                  }
                }}
                className="w-full rounded-sm border border-transparent px-1 -mx-1 py-1 font-display text-xl sm:text-2xl font-bold text-ink hover:border-line focus:border-accent focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <Crown className="h-4 w-4 text-success" strokeWidth={1.75} />
              <label htmlFor="incident-manager-select" className="font-medium">
                Overseeing Incident Manager:
              </label>
              <select
                id="incident-manager-select"
                value={incident.incidentManagerId ?? ""}
                disabled={!isManager}
                onChange={(e) =>
                  handlePatch({ incidentManagerId: e.target.value })
                }
                className="min-h-[38px] rounded-sm border border-success bg-success-soft px-2.5 py-1 text-xs font-semibold text-ink disabled:opacity-80"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              aria-label="Incident severity"
              value={incident.severity}
              onChange={(e) => handlePatch({ severity: e.target.value })}
              className="min-h-[44px] rounded-md border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
            >
              {SEVERITY_OPTIONS.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>

            {incident.status === "DRAFT" && (
              <button
                type="button"
                onClick={() => handlePatch({ status: "IN_REVIEW" })}
                className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
              >
                <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                Send to Incident Manager
              </button>
            )}

            {incident.status !== "FINALIZED" && isManager && (
              <button
                type="button"
                onClick={() => handlePatch({ status: "FINALIZED" })}
                className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-success px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                Approve and finalize PIR
              </button>
            )}

            {incident.status === "FINALIZED" && isManager && (
              <button
                type="button"
                onClick={() => handlePatch({ status: "IN_REVIEW" })}
                className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle"
              >
                Reopen for manager review
              </button>
            )}
          </div>
        </div>

        {/* 3-Stage Sequence Stepper (real sequence numbers allowed) */}
        <ol
          aria-label="Review lifecycle stages"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-md bg-surface-subtle p-2.5"
        >
          <li
            className={`rounded-sm px-3.5 py-2.5 text-xs font-semibold tabular-nums ${
              stepIndex >= 1
                ? "bg-surface text-ink border border-line"
                : "text-ink-muted"
            }`}
          >
            1. Teams add findings ({submittedTeamsCount}/
            {incident.teamAssignments.length})
          </li>
          <li
            className={`rounded-sm px-3.5 py-2.5 text-xs font-semibold ${
              stepIndex >= 2
                ? "bg-accent text-white"
                : "text-ink-muted"
            }`}
          >
            2. Incident Manager oversight
          </li>
          <li
            className={`rounded-sm px-3.5 py-2.5 text-xs font-semibold ${
              stepIndex === 3
                ? "bg-success text-white"
                : "text-ink-muted"
            }`}
          >
            3. Finalized by Incident Manager
          </li>
        </ol>

        {actionError && (
          <div
            role="alert"
            className="rounded-md border border-danger bg-surface-subtle px-4 py-3 text-xs font-semibold text-danger"
          >
            {actionError}
          </div>
        )}

        {/* Workspace Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Incident workspace sections"
          className="flex items-center gap-2 pt-1 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "TEAMS"}
            onClick={() => setTab("TEAMS")}
            className={`tb-interactive inline-flex min-h-[44px] items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              tab === "TEAMS"
                ? "bg-accent text-white"
                : "bg-surface-subtle text-ink-muted hover:text-ink"
            }`}
          >
            <Users className="h-4 w-4" strokeWidth={1.75} />
            Teams &amp; manager review ({submittedTeamsCount}/
            {incident.teamAssignments.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "REVIEW"}
            onClick={() => setTab("REVIEW")}
            className={`tb-interactive inline-flex min-h-[44px] items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              tab === "REVIEW"
                ? "bg-accent text-white"
                : "bg-surface-subtle text-ink-muted hover:text-ink"
            }`}
          >
            <FileText className="h-4 w-4" strokeWidth={1.75} />
            Structured PIR
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "TIMELINE"}
            onClick={() => setTab("TIMELINE")}
            className={`tb-interactive inline-flex min-h-[44px] items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              tab === "TIMELINE"
                ? "bg-accent text-white"
                : "bg-surface-subtle text-ink-muted hover:text-ink"
            }`}
          >
            <History className="h-4 w-4" strokeWidth={1.75} />
            Timeline ({incident.timelineEvents.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "ACTIONS"}
            onClick={() => setTab("ACTIONS")}
            className={`tb-interactive inline-flex min-h-[44px] items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              tab === "ACTIONS"
                ? "bg-accent text-white"
                : "bg-surface-subtle text-ink-muted hover:text-ink"
            }`}
          >
            <CheckSquare className="h-4 w-4" strokeWidth={1.75} />
            Action items ({openActionCount} open)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "COLLAB"}
            onClick={() => setTab("COLLAB")}
            className={`tb-interactive inline-flex min-h-[44px] items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              tab === "COLLAB"
                ? "bg-accent text-white"
                : "bg-surface-subtle text-ink-muted hover:text-ink"
            }`}
          >
            <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
            Sign-offs &amp; comments
            {openCommentCount > 0 && (
              <span className="rounded-full bg-success px-2 py-0.5 text-xs text-white tabular-nums">
                {openCommentCount}
              </span>
            )}
          </button>
        </div>
      </section>

      {tab === "TEAMS" && (
        <TeamAssignmentsPanel
          incident={incident}
          onRefresh={loadIncident}
          onPatchIncident={handlePatch}
          onCreateAction={() => setActionModalSection("TEAM")}
        />
      )}

      {tab === "REVIEW" && (
        <StructuredReviewEditor
          incident={incident}
          onPatch={handlePatch}
          onRefresh={loadIncident}
          onCreateAction={(sec: ReviewSectionKey) => setActionModalSection(sec)}
        />
      )}

      {tab === "TIMELINE" && (
        <TimelineBuilder
          incidentId={incident.id}
          occurredAt={incident.occurredAt}
          events={incident.timelineEvents}
          onRefresh={loadIncident}
          onCreateAction={() => setActionModalSection("TIMELINE")}
        />
      )}

      {tab === "ACTIONS" && (
        <IncidentActionsPanel
          actionItems={incident.actionItems}
          onRefresh={loadIncident}
          onCreateAction={() => setActionModalSection("GENERAL")}
        />
      )}

      {tab === "COLLAB" && (
        <CollaborationPanel incident={incident} onRefresh={loadIncident} />
      )}

      <QuickActionModal
        open={actionModalSection !== null}
        incidentId={incident.id}
        incidentKey={incident.incidentKey}
        defaultSection={actionModalSection ?? "GENERAL"}
        onClose={() => setActionModalSection(null)}
        onCreated={loadIncident}
      />
    </div>
  );
}
