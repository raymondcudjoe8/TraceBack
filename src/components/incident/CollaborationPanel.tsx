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
      <section className="rounded-2xl border border-blue-100 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-blue-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-blue-950 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Cross-Team Sign-Off Checklist
            </h2>
            <p className="text-xs text-slate-500">
              Engineering, Operations, and Support sign-offs tracked ahead of Incident Manager finalization.
            </p>
          </div>
          <span className="text-xs font-semibold text-emerald-700 tabular-nums">
            {incident.signOffs.filter((s) => s.status === "APPROVED").length} /{" "}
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
                className="rounded-xl border border-blue-100 bg-blue-50/30 p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-blue-950">
                      {team}
                    </span>
                    {currentStatus === "APPROVED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Approved
                      </span>
                    ) : currentStatus === "CHANGES_REQUESTED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white border-2 border-blue-700 px-2 py-0.5 text-[11px] font-bold text-blue-900">
                        <AlertCircle className="h-3 w-3" />
                        Changes Requested
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white border border-blue-200 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                        <Clock className="h-3 w-3" />
                        Pending
                      </span>
                    )}
                  </div>

                  {record?.user && (
                    <div className="text-xs text-slate-500">
                      Reviewer: <span className="font-medium text-slate-700">{record.user.name}</span>
                      {record.signedAt && (
                        <span>
                          {" "}
                          ·{" "}
                          {new Date(record.signedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                  )}

                  <textarea
                    rows={2}
                    value={noteVal}
                    onChange={(e) =>
                      setNotesByTeam((prev) => ({
                        ...prev,
                        [team]: e.target.value,
                      }))
                    }
                    placeholder="Add sign-off conditions or notes..."
                    className="w-full rounded-lg border border-blue-200 bg-white p-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingTeam === team}
                    onClick={() => handleSignOff(team, "APPROVED")}
                    className="flex-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={savingTeam === team}
                    onClick={() => handleSignOff(team, "CHANGES_REQUESTED")}
                    className="flex-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                  >
                    Request Changes
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-blue-100 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-blue-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-blue-950 flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-blue-600" />
              All Contextual Discussions
            </h2>
            <p className="text-xs text-slate-500">
              {openComments.length} open · {resolvedComments.length} resolved
            </p>
          </div>
        </div>

        {incident.comments.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No comments added yet. Open comments inside any review section or timeline event.
          </div>
        ) : (
          <div className="space-y-2.5">
            {incident.comments.map((c) => (
              <div
                key={c.id}
                className={`rounded-xl border p-3 text-xs ${
                  c.resolved
                    ? "border-blue-100 bg-blue-50/30 opacity-80"
                    : "border-blue-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-900">
                      {c.author.name}
                    </span>
                    <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                      {c.author.role}
                    </span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700">
                      {c.targetType === "SECTION"
                        ? `Section: ${c.targetSection}`
                        : "Timeline Event"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleComment(c.id, c.resolved)}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                      c.resolved
                        ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "bg-blue-50 text-blue-800 hover:bg-blue-100"
                    }`}
                  >
                    {c.resolved ? (
                      <>
                        <RotateCcw className="h-3 w-3" />
                        Reopen
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3 w-3" />
                        Resolve
                      </>
                    )}
                  </button>
                </div>
                <p className="text-slate-700 leading-relaxed">{c.body}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
