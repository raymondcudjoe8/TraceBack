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
        setErrorMsg(data.error ?? "Could not update team report.");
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

  const updateDraft = (id: string, field: keyof TeamDraft, value: string) => {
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
      {/* Incident Manager Oversight Section */}
      <section className="rounded-lg border border-success bg-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Crown className="h-5 w-5 text-success" strokeWidth={1.75} />
              Incident Manager final review
            </h2>
            <p className="measure-prose text-sm text-ink-muted">
              Overseen by{" "}
              <strong className="font-semibold text-ink">
                {incident.incidentManager?.name ?? "Unassigned"}
              </strong>
              . Every assigned team records what happened at their end, then submits for Incident Manager approval.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-md bg-surface-subtle px-3.5 py-2.5 text-center">
              <div className="text-xs font-medium text-ink-muted">
                Submitted
              </div>
              <div className="text-base font-bold tabular-nums text-ink">
                {submittedOrApproved}/{incident.teamAssignments.length}
              </div>
            </div>
            <div className="rounded-md bg-success-soft px-3.5 py-2.5 text-center">
              <div className="text-xs font-medium text-success">
                IM approved
              </div>
              <div className="text-base font-bold tabular-nums text-success">
                {approvedTeams}/{incident.teamAssignments.length}
              </div>
            </div>
            <div className="rounded-md bg-surface-subtle px-3.5 py-2.5 text-center">
              <div className="text-xs font-medium text-ink-muted">
                Open threads
              </div>
              <div className="text-base font-bold tabular-nums text-ink">
                {openComments}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-end">
          <div className="lg:col-span-2">
            <label
              htmlFor="manager-verdict-notes"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Incident Manager oversight summary
            </label>
            <textarea
              id="manager-verdict-notes"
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
                  ? "Summarize cross-team findings and confirm readiness before finalizing"
                  : "Only the Incident Manager can edit the final oversight summary."
              }
              className="w-full rounded-sm border border-line-strong bg-surface p-3 text-sm text-ink focus:border-accent focus:outline-none disabled:bg-surface-subtle disabled:text-ink-muted"
            />
          </div>

          <div className="flex flex-col gap-2">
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
                  className="tb-interactive w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-success px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                  {incident.status === "FINALIZED"
                    ? "Finalized by Incident Manager"
                    : "Approve and finalize PIR"}
                </button>
                {incident.status === "FINALIZED" && (
                  <button
                    type="button"
                    onClick={() => onPatchIncident({ status: "IN_REVIEW" })}
                    className="tb-interactive w-full inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Reopen for manager review
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => onPatchIncident({ status: "IN_REVIEW" })}
                disabled={incident.status !== "DRAFT"}
                className="tb-interactive w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                <Send className="h-4 w-4" strokeWidth={1.75} />
                {incident.status === "DRAFT"
                  ? "Send to Incident Manager"
                  : incident.status === "FINALIZED"
                    ? "Finalized by Incident Manager"
                    : "In Incident Manager review"}
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-sm border border-danger bg-surface-subtle px-3.5 py-2.5 text-xs font-semibold text-danger"
          >
            {errorMsg}
          </div>
        )}
      </section>

      {/* Assign Additional Team Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
          <h3 className="text-base font-bold text-ink">
            Assigned team reports ({incident.teamAssignments.length})
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {unassignedTeams.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                aria-label="Select team to assign"
                value={newTeam || unassignedTeams[0]}
                onChange={(e) => setNewTeam(e.target.value)}
                className="min-h-[44px] rounded-sm border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink"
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
                className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                Assign team
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onCreateAction}
            className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            <CheckSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
            Add action item
          </button>
        </div>
      </div>

      {/* Team Cards */}
      {incident.teamAssignments.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line-strong bg-surface p-10 text-center text-sm text-ink-muted">
          No teams assigned yet. Assign Network, Database, Cloud Infrastructure, or Support above.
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
              <article
                key={assignment.id}
                className="rounded-lg border border-line bg-surface overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-subtle px-5 py-3.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h4 className="font-display text-base font-bold text-ink">
                        {assignment.teamName}
                      </h4>
                      <TeamStatusBadge status={assignment.status} />
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Team lead for ${assignment.teamName}`}
                        value={draft.assigneeId}
                        onChange={(e) =>
                          updateDraft(assignment.id, "assigneeId", e.target.value)
                        }
                        className="min-h-[38px] rounded-sm border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink"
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
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div>
                      <label
                        htmlFor={`what-${assignment.id}`}
                        className="block text-sm font-semibold text-ink mb-1.5"
                      >
                        What happened at our end
                      </label>
                      <textarea
                        id={`what-${assignment.id}`}
                        rows={3}
                        value={draft.whatHappened}
                        onChange={(e) =>
                          updateDraft(
                            assignment.id,
                            "whatHappened",
                            e.target.value
                          )
                        }
                        placeholder={`Document what ${assignment.teamName} observed during the incident`}
                        className="w-full rounded-sm border border-line-strong bg-surface p-3 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`mitigation-${assignment.id}`}
                        className="block text-sm font-semibold text-ink mb-1.5"
                      >
                        Mitigation and recovery taken
                      </label>
                      <textarea
                        id={`mitigation-${assignment.id}`}
                        rows={2}
                        value={draft.mitigationTaken}
                        onChange={(e) =>
                          updateDraft(
                            assignment.id,
                            "mitigationTaken",
                            e.target.value
                          )
                        }
                        placeholder="Immediate actions taken to restore service"
                        className="w-full rounded-sm border border-line-strong bg-surface p-3 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`rec-${assignment.id}`}
                        className="block text-sm font-semibold text-ink mb-1.5"
                      >
                        Preventive recommendations
                      </label>
                      <textarea
                        id={`rec-${assignment.id}`}
                        rows={2}
                        value={draft.preventiveRecommendations}
                        onChange={(e) =>
                          updateDraft(
                            assignment.id,
                            "preventiveRecommendations",
                            e.target.value
                          )
                        }
                        placeholder="Guardrails, monitoring, or architectural fixes"
                        className="w-full rounded-sm border border-line-strong bg-surface p-3 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
                      />
                    </div>

                    {(isManager || draft.managerFeedback) && (
                      <div className="rounded-md bg-success-soft p-3.5 space-y-1.5">
                        <label
                          htmlFor={`feedback-${assignment.id}`}
                          className="flex items-center gap-1.5 text-xs font-semibold text-success"
                        >
                          <Crown className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Incident Manager feedback
                        </label>
                        <textarea
                          id={`feedback-${assignment.id}`}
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
                          placeholder="Approval note or requested revisions from the Incident Manager"
                          className="w-full rounded-sm border border-success bg-surface p-2.5 text-xs text-ink focus:border-accent focus:outline-none disabled:bg-surface-subtle"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-surface-subtle px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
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
                      className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {isSaving ? "Saving…" : "Save draft"}
                    </button>

                    <button
                      type="button"
                      disabled={isSaving || !draft.whatHappened.trim()}
                      onClick={() => handleSaveTeam(assignment, "SUBMITTED")}
                      className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Submit to IM
                    </button>
                  </div>

                  {isManager && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveTeam(assignment, "APPROVED")}
                        className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-success px-3 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() =>
                          handleSaveTeam(assignment, "REVISION_REQUESTED")
                        }
                        className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-50"
                      >
                        Request revision
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
