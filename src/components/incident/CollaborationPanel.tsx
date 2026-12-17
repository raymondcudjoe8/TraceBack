"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { useActiveUser } from "@/components/UserContext";
import { SIGN_OFF_TEAMS } from "@/lib/types";
import type { IncidentDetail } from "./types";

interface CollaborationPanelProps {
  incident: IncidentDetail;
  onRefresh: () => void;
}

export function CollaborationPanel({
  incident,
  onRefresh,
}: CollaborationPanelProps) {
  const { activeUser } = useActiveUser();
  const [notesByTeam, setNotesByTeam] = useState<Record<string, string>>({});
  const [savingTeam, setSavingTeam] = useState<string | null>(null);

  const handleSignOff = async (
    team: string,
    status: "APPROVED" | "CHANGES_REQUESTED" | "PENDING"
  ) => {
    if (!activeUser) return;
    setSavingTeam(team);
    try {
      const existing = incident.signOffs.find((s) => s.team === team);
      await fetch(`/api/incidents/${incident.id}/signoffs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          team,
          userId: activeUser.id,
          status,
          note: notesByTeam[team] ?? existing?.note ?? "",
        }),
      });
      onRefresh();
    } finally {
      setSavingTeam(null);
    }
  };

  const toggleComment = async (commentId: string, resolved: boolean) => {
    await fetch(`/api/comments/${commentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resolved: !resolved,
        resolvedById: activeUser?.id,
      }),
    });
    onRefresh();
  };

  const openComments = incident.comments.filter((c) => !c.resolved);
  const resolvedComments = incident.comments.filter((c) => c.resolved);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-line bg-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-success" strokeWidth={1.75} />
              Cross-team sign-off checklist
            </h2>
            <p className="text-sm text-ink-muted">
              Engineering, Operations, and Support sign-offs tracked ahead of Incident Manager finalization.
            </p>
          </div>
          <span className="text-xs font-semibold text-success tabular-nums">
            {incident.signOffs.filter((s) => s.status === "APPROVED").length} of{" "}
            {SIGN_OFF_TEAMS.length} approved
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SIGN_OFF_TEAMS.map((team) => {
            const record = incident.signOffs.find((s) => s.team === team);
            const currentStatus = record?.status ?? "PENDING";
            const noteVal = notesByTeam[team] ?? record?.note ?? "";

            return (
              <div
                key={team}
                className="rounded-md bg-surface-subtle p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-ink">{team}</h3>
                    {currentStatus === "APPROVED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Approved
                      </span>
                    ) : currentStatus === "CHANGES_REQUESTED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-danger px-2.5 py-0.5 text-xs font-semibold text-white">
                        <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Changes requested
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface border border-line px-2.5 py-0.5 text-xs font-medium text-ink-muted">
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Pending
                      </span>
                    )}
                  </div>

                  {record?.user && (
                    <div className="text-xs text-ink-muted">
                      Reviewer:{" "}
                      <span className="font-semibold text-ink">
                        {record.user.name}
                      </span>
                      {record.signedAt && (
                        <span>
                          {" "}
                          on{" "}
                          {new Date(record.signedAt).toLocaleDateString(
                            "en-US",
                            {
                              month: "short",
                              day: "numeric",
                            }
                          )}
                        </span>
                      )}
                    </div>
                  )}

                  <textarea
                    aria-label={`${team} sign-off note`}
                    rows={2}
                    value={noteVal}
                    onChange={(e) =>
                      setNotesByTeam((prev) => ({
                        ...prev,
                        [team]: e.target.value,
                      }))
                    }
                    placeholder="Add sign-off conditions or notes"
                    className="w-full rounded-sm border border-line-strong bg-surface p-2.5 text-xs text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingTeam === team}
                    onClick={() => handleSignOff(team, "APPROVED")}
                    className="tb-interactive flex-1 min-h-[44px] rounded-md bg-success px-3 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={savingTeam === team}
                    onClick={() => handleSignOff(team, "CHANGES_REQUESTED")}
                    className="tb-interactive flex-1 min-h-[44px] rounded-md border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-50"
                  >
                    Request changes
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-line bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <MessageSquare
              className="h-5 w-5 text-accent-hover"
              strokeWidth={1.75}
            />
            All contextual discussions
          </h2>
          <span className="text-xs font-medium text-ink-muted tabular-nums">
            {openComments.length} open, {resolvedComments.length} resolved
          </span>
        </div>

        {incident.comments.length === 0 ? (
          <div className="py-8 text-center text-sm text-ink-muted">
            No comments added yet. Open comments inside any review section or timeline event.
          </div>
        ) : (
          <div className="space-y-3">
            {incident.comments.map((c) => (
              <div
                key={c.id}
                className={`rounded-md p-4 text-sm ${
                  c.resolved
                    ? "bg-surface-subtle opacity-80"
                    : "border border-line bg-surface"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-ink">
                      {c.author.name}
                    </span>
                    <span className="rounded-sm bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-hover">
                      {c.author.role}
                    </span>
                    <span className="rounded-sm bg-success-soft px-2 py-0.5 font-mono text-xs text-success">
                      {c.targetType === "SECTION"
                        ? `Section: ${c.targetSection}`
                        : "Timeline event"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleComment(c.id, c.resolved)}
                    className={`tb-interactive inline-flex min-h-[36px] items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-semibold ${
                      c.resolved
                        ? "bg-success-soft text-success"
                        : "bg-surface-subtle text-ink hover:bg-accent-soft"
                    }`}
                  >
                    {c.resolved ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Reopen
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Resolve
                      </>
                    )}
                  </button>
                </div>
                <p className="measure-prose text-ink-muted leading-relaxed">
                  {c.body}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
