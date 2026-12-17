"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  CheckSquare,
  Crown,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { TeamStatusBadge } from "@/components/Badges";
import { useActiveUser } from "@/components/UserContext";
import { isIncidentManagerRole, OPERATIONAL_TEAMS } from "@/lib/types";
import type { IncidentDetail, TeamAssignmentRecord } from "./types";

interface TeamAssignmentsPanelProps {
  incident: IncidentDetail;
  onRefresh: () => void;
  onPatchIncident: (patch: Record<string, unknown>) => Promise<void>;
  onCreateAction: () => void;
}

interface TeamDraft {
  whatHappened: string;
  mitigationTaken: string;
  preventiveRecommendations: string;
  assigneeId: string;
  managerFeedback: string;
}

export function TeamAssignmentsPanel({
  incident,
  onRefresh,
  onPatchIncident,
  onCreateAction,
}: TeamAssignmentsPanelProps) {
  const { users, activeUser } = useActiveUser();
  const isManager = isIncidentManagerRole(activeUser?.role);

  const [drafts, setDrafts] = useState<Record<string, TeamDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [newTeam, setNewTeam] = useState<string>("");
  const [managerNotes, setManagerNotes] = useState(
    incident.managerReviewNotes ?? ""
  );
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const next: Record<string, TeamDraft> = {};
    for (const a of incident.teamAssignments) {
      next[a.id] = {
        whatHappened: a.whatHappened,
        mitigationTaken: a.mitigationTaken,
        preventiveRecommendations: a.preventiveRecommendations,
        assigneeId: a.assigneeId ?? "",
        managerFeedback: a.managerFeedback,
      };
    }
    setDrafts(next);
    setManagerNotes(incident.managerReviewNotes ?? "");
  }, [incident.id, incident.teamAssignments, incident.managerReviewNotes]);

  const unassignedTeams = OPERATIONAL_TEAMS.filter(
    (t) => !incident.teamAssignments.some((a) => a.teamName === t)
  );

  const handleAssignTeam = async () => {
    const targetTeam = newTeam || unassignedTeams[0];
    if (!targetTeam) return;
    setErrorMsg("");
    await fetch(`/api/incidents/${incident.id}/teams`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamName: targetTeam }),
    });
    setNewTeam("");
    onRefresh();
  };

  const handleSaveTeam = async (
    assignment: TeamAssignmentRecord,
    nextStatus?: string
  ) => {
    const d = drafts[assignment.id];
    if (!d) return;
    setSavingId(assignment.id);
    setErrorMsg("");

    try {
      const res = await fetch(`/api/incidents/${incident.id}/teams`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: assignment.id,
          whatHappened: d.whatHappened,
          mitigationTaken: d.mitigationTaken,
          preventiveRecommendations: d.preventiveRecommendations,
          assigneeId: d.assigneeId || null,
          managerFeedback: d.managerFeedback,
          ...(nextStatus ? { status: nextStatus } : {}),
          actorUserId: activeUser?.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to update team report");
        return;
      }
      onRefresh();
    } finally {
      setSavingId(null);
    }
  };

  const handleRemoveTeam = async (assignmentId: string) => {
    await fetch(`/api/incidents/${incident.id}/teams/${assignmentId}`, {
      method: "DELETE",
    });
    onRefresh();
  };

  const updateDraft = (
    id: string,
    field: keyof TeamDraft,
    value: string
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] ?? {
          whatHappened: "",
          mitigationTaken: "",
          preventiveRecommendations: "",
          assigneeId: "",
          managerFeedback: "",
        }),
        [field]: value,
      },
    }));
  };

  const submittedOrApproved = incident.teamAssignments.filter(
    (t) => t.status === "SUBMITTED" || t.status === "APPROVED"
  ).length;
  const approvedTeams = incident.teamAssignments.filter(
    (t) => t.status === "APPROVED"
  ).length;
  const openComments = incident.comments.filter((c) => !c.resolved).length;

  return (
    <div className="space-y-6">
      {/* Incident Manager Oversight Banner */}
      <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-emerald-100 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              <Crown className="h-3.5 w-3.5 text-emerald-600" />
              Incident Manager Final Review &amp; Oversight
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Assigned Teams Report Here for Incident Manager Sign-Off
            </h2>
            <p className="text-xs text-slate-600">
              Overseeing Incident Manager:{" "}
              <strong className="font-semibold text-blue-900">
                {incident.incidentManager?.name ?? "Unassigned"}
              </strong>{" "}
              · Every assigned team documents what happened at their end, then submits for final review.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2 text-center">
              <div className="text-[11px] font-medium text-blue-700">
                Submitted
              </div>
              <div className="text-base font-bold tabular-nums text-blue-950">
                {submittedOrApproved}/{incident.teamAssignments.length}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-center">
              <div className="text-[11px] font-medium text-emerald-700">
                IM Approved
              </div>
              <div className="text-base font-bold tabular-nums text-emerald-900">
                {approvedTeams}/{incident.teamAssignments.length}
              </div>
            </div>
            <div className="rounded-xl border border-blue-100 bg-white px-3 py-2 text-center">
              <div className="text-[11px] font-medium text-slate-500">
                Open Threads
              </div>
              <div className="text-base font-bold tabular-nums text-slate-900">
                {openComments}
              </div>
            </div>
          </div>
        </div>

        {/* Manager Notes & Finalize Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-end">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Incident Manager Oversight Summary / Final Verdict
            </label>
            <textarea
              rows={2}
              value={managerNotes}
              disabled={!isManager}
              onChange={(e) => setManagerNotes(e.target.value)}
              onBlur={() => {
                if (isManager && managerNotes !== incident.managerReviewNotes) {
                  onPatchIncident({ managerReviewNotes: managerNotes });
                }
              }}
              placeholder={
                isManager
                  ? "Record oversight notes across Network, Database, Cloud, and Support submissions..."
                  : "Only the Incident Manager can edit the final oversight verdict."
              }
              className="w-full rounded-xl border border-blue-200 bg-blue-50/20 p-2.5 text-xs text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap lg:flex-col gap-2">
            {isManager ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onPatchIncident({
                      status: "FINALIZED",
                      managerReviewNotes: managerNotes,
                    })
                  }
                  disabled={incident.status === "FINALIZED"}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {incident.status === "FINALIZED"
                    ? "PIR Finalized by Incident Manager"
                    : "Approve & Finalize PIR"}
                </button>
                {incident.status === "FINALIZED" && (
                  <button
                    type="button"
                    onClick={() => onPatchIncident({ status: "IN_REVIEW" })}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reopen for Manager Review
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => onPatchIncident({ status: "IN_REVIEW" })}
                disabled={incident.status !== "DRAFT"}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {incident.status === "DRAFT"
                  ? "Send to Incident Manager"
                  : incident.status === "FINALIZED"
                    ? "Finalized by Incident Manager"
                    : "In Incident Manager Review"}
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-blue-700 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-900">
            {errorMsg}
          </div>
        )}
      </section>

      {/* Assign Additional Team Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white p-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-blue-600" />
          <span className="text-sm font-semibold text-slate-900">
            Assigned Team Post-Incident Reports ({incident.teamAssignments.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unassignedTeams.length > 0 && (
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Select team to assign"
                value={newTeam || unassignedTeams[0]}
                onChange={(e) => setNewTeam(e.target.value)}
                className="rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
              >
                {unassignedTeams.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAssignTeam}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Assign Team
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onCreateAction}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-50"
          >
            <CheckSquare className="h-3.5 w-3.5" />
            Add Action Item
          </button>
        </div>
      </div>

      {/* Team Cards Grid */}
      {incident.teamAssignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-10 text-center text-sm text-slate-500">
          No teams assigned yet. Use &ldquo;Assign Team&rdquo; above to assign Network, Database, Cloud Infrastructure, or Support.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {incident.teamAssignments.map((assignment) => {
            const draft = drafts[assignment.id] ?? {
              whatHappened: assignment.whatHappened,
              mitigationTaken: assignment.mitigationTaken,
              preventiveRecommendations: assignment.preventiveRecommendations,
              assigneeId: assignment.assigneeId ?? "",
              managerFeedback: assignment.managerFeedback,
            };
            const isSaving = savingId === assignment.id;

            return (
              <div
                key={assignment.id}
                className="rounded-2xl border border-blue-200/80 bg-white shadow-xs overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-blue-100 bg-blue-50/50 px-5 py-3.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-sm font-bold text-blue-950">
                        {assignment.teamName} Team
                      </span>
                      <TeamStatusBadge status={assignment.status} />
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Team lead for ${assignment.teamName}`}
                        value={draft.assigneeId}
                        onChange={(e) =>
                          updateDraft(assignment.id, "assigneeId", e.target.value)
                        }
                        className="rounded-lg border border-blue-200 bg-white px-2 py-1 text-xs text-slate-700"
                      >
                        <option value="">Unassigned lead</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({u.role})
                          </option>
                        ))}
                      </select>
                      {isManager && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTeam(assignment.id)}
                          aria-label={`Remove ${assignment.teamName} team`}
                          className="rounded p-1 text-slate-400 hover:bg-blue-100 hover:text-blue-800"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-5 space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-blue-950 mb-1">
                        What Happened at Our End
                      </label>
                      <textarea
                        rows={3}
                        value={draft.whatHappened}
                        onChange={(e) =>
                          updateDraft(
                            assignment.id,
                            "whatHappened",
                            e.target.value
                          )
                        }
                        placeholder={`Describe what ${assignment.teamName} observed (connection drops, logs, blast radius)...`}
                        className="w-full rounded-xl border border-blue-200 p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-blue-950 mb-1">
                        Mitigation &amp; Recovery Steps Taken
                      </label>
                      <textarea
                        rows={2}
                        value={draft.mitigationTaken}
                        onChange={(e) =>
                          updateDraft(
                            assignment.id,
                            "mitigationTaken",
                            e.target.value
                          )
                        }
                        placeholder="Immediate actions taken to restore connectivity or stability..."
                        className="w-full rounded-xl border border-blue-200 p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-blue-950 mb-1">
                        Preventive Recommendations
                      </label>
                      <textarea
                        rows={2}
                        value={draft.preventiveRecommendations}
                        onChange={(e) =>
                          updateDraft(
                            assignment.id,
                            "preventiveRecommendations",
                            e.target.value
                          )
                        }
                        placeholder="Guardrails, failover improvements, or monitoring needed..."
                        className="w-full rounded-xl border border-blue-200 p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    {/* Incident Manager Feedback Section */}
                    {(isManager || draft.managerFeedback) && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-1.5">
                        <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                          <Crown className="h-3 w-3 text-emerald-600" />
                          Incident Manager Review Feedback
                        </label>
                        <textarea
                          rows={2}
                          disabled={!isManager}
                          value={draft.managerFeedback}
                          onChange={(e) =>
                            updateDraft(
                              assignment.id,
                              "managerFeedback",
                              e.target.value
                            )
                          }
                          placeholder="Feedback or approval note from Incident Manager..."
                          className="w-full rounded-lg border border-emerald-200 bg-white p-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none disabled:bg-emerald-50/40"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="border-t border-blue-100 bg-blue-50/30 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() =>
                        handleSaveTeam(
                          assignment,
                          assignment.status === "ASSIGNED"
                            ? "IN_PROGRESS"
                            : undefined
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save Draft
                    </button>

                    <button
                      type="button"
                      disabled={isSaving || !draft.whatHappened.trim()}
                      onClick={() => handleSaveTeam(assignment, "SUBMITTED")}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Submit to IM
                    </button>
                  </div>

                  {isManager && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveTeam(assignment, "APPROVED")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() =>
                          handleSaveTeam(assignment, "REVISION_REQUESTED")
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-700 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                      >
                        Request Revision
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
