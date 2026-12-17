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
        setActionError(data.error ?? "Update failed");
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
      <div className="p-12 text-center text-sm text-blue-700">
        Loading PIR workspace...
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="rounded-2xl border border-blue-100 bg-white p-12 text-center space-y-3">
        <div className="text-base font-semibold text-slate-800">
          Incident not found
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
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
    <div className="space-y-5">
      {/* Top Breadcrumb + Save State */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to PIR Dashboard
        </Link>

        <div className="flex items-center gap-2 text-xs">
          {saveState === "saving" && (
            <span className="inline-flex items-center gap-1 text-blue-600 font-medium">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving changes...
            </span>
          )}
          {saveState === "saved" && (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <Check className="h-3.5 w-3.5" />
              All changes saved
            </span>
          )}
        </div>
      </div>

      {/* Incident Header Card + Workflow Stepper */}
      <div className="rounded-2xl border border-blue-200/80 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                {incident.incidentKey}
              </span>
              <SeverityBadge severity={incident.severity} />
              <PirStatusBadge status={incident.status} />
              <span className="inline-flex items-center gap-1 text-xs text-slate-500 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-blue-400" />
                MTTD {formatMinutes(metrics.mttdMinutes)} · MTTR{" "}
                {formatMinutes(metrics.mttrMinutes)}
              </span>
            </div>

            <input
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => {
                if (titleDraft.trim() && titleDraft !== incident.title) {
                  handlePatch({ title: titleDraft.trim() });
                }
              }}
              className="w-full rounded-lg border border-transparent px-1 -mx-1 py-0.5 text-xl font-bold tracking-tight text-blue-950 hover:border-blue-200 focus:border-blue-500 focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <Crown className="h-3.5 w-3.5 text-emerald-600" />
                <span>Overseeing Incident Manager:</span>
                <select
                  aria-label="Overseeing Incident Manager"
                  value={incident.incidentManagerId ?? ""}
                  disabled={!isManager}
                  onChange={(e) =>
                    handlePatch({ incidentManagerId: e.target.value })
                  }
                  className="rounded-md border border-emerald-200 bg-emerald-50/50 px-2 py-0.5 text-xs font-semibold text-emerald-900 disabled:opacity-80"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Lifecycle Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Incident severity"
              value={incident.severity}
              onChange={(e) => handlePatch({ severity: e.target.value })}
              className="rounded-xl border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-900 focus:border-blue-500 focus:outline-none"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Send className="h-3.5 w-3.5" />
                Submit for Manager Review
              </button>
            )}

            {incident.status !== "FINALIZED" && isManager && (
              <button
                type="button"
                onClick={() => handlePatch({ status: "FINALIZED" })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Finalize PIR
              </button>
            )}

            {incident.status === "FINALIZED" && isManager && (
              <button
                type="button"
                onClick={() => handlePatch({ status: "IN_REVIEW" })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50"
              >
                Reopen Review
              </button>
            )}
          </div>
        </div>

        {/* 3-Stage Operational Stepper */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl border border-blue-100 bg-blue-50/40 p-2.5">
          <div
            className={`rounded-lg px-3 py-2 text-xs ${
              stepIndex >= 1
                ? "bg-white border border-blue-200 text-blue-950 font-semibold shadow-2xs"
                : "text-slate-500"
            }`}
          >
            1. Teams Add Findings ({submittedTeamsCount}/
            {incident.teamAssignments.length})
          </div>
          <div
            className={`rounded-lg px-3 py-2 text-xs ${
              stepIndex >= 2
                ? "bg-blue-600 text-white font-semibold shadow-2xs"
                : "text-slate-500"
            }`}
          >
            2. Incident Manager Oversight
          </div>
          <div
            className={`rounded-lg px-3 py-2 text-xs ${
              stepIndex === 3
                ? "bg-emerald-600 text-white font-semibold shadow-2xs"
                : "text-slate-500"
            }`}
          >
            3. Finalized by Incident Manager
          </div>
        </div>

        {actionError && (
          <div className="rounded-xl border border-blue-700 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-900">
            {actionError}
          </div>
        )}

        {/* Workspace Navigation Tabs */}
        <div className="flex items-center gap-1 border-t border-blue-100 pt-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab("TEAMS")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === "TEAMS"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-blue-50 hover:text-blue-800"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Teams &amp; Manager Review ({submittedTeamsCount}/
            {incident.teamAssignments.length})
            <span className="opacity-70 font-mono text-[10px]">1</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("REVIEW")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === "REVIEW"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-blue-50 hover:text-blue-800"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Structured PIR
            <span className="opacity-70 font-mono text-[10px]">2</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("TIMELINE")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === "TIMELINE"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-blue-50 hover:text-blue-800"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Timeline ({incident.timelineEvents.length})
            <span className="opacity-70 font-mono text-[10px]">3</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("ACTIONS")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === "ACTIONS"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-blue-50 hover:text-blue-800"
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            Action Items ({openActionCount} open)
            <span className="opacity-70 font-mono text-[10px]">4</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("COLLAB")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === "COLLAB"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-blue-50 hover:text-blue-800"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Sign-offs &amp; Comments
            {openCommentCount > 0 && (
              <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] text-white">
                {openCommentCount}
              </span>
            )}
            <span className="opacity-70 font-mono text-[10px]">5</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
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
