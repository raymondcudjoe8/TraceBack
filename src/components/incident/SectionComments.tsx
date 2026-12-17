"use client";

import React, { useState } from "react";
import { CheckCircle2, RotateCcw, Send } from "lucide-react";
import { useActiveUser } from "@/components/UserContext";
import type { CommentRecord } from "./types";

interface SectionCommentsProps {
  incidentId: string;
  targetType: "SECTION" | "TIMELINE_EVENT";
  targetSection?: string;
  timelineEventId?: string;
  comments: CommentRecord[];
  onRefresh: () => void;
}

export function SectionComments({
  incidentId,
  targetType,
  targetSection,
  timelineEventId,
  comments,
  onRefresh,
}: SectionCommentsProps) {
  const { activeUser } = useActiveUser();
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || !activeUser) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/incidents/${incidentId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorId: activeUser.id,
          targetType,
          targetSection,
          timelineEventId,
          body: body.trim(),
        }),
      });
      if (res.ok) {
        setBody("");
        onRefresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const toggleResolve = async (comment: CommentRecord) => {
    await fetch(`/api/comments/${comment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resolved: !comment.resolved,
        resolvedById: activeUser?.id,
      }),
    });
    onRefresh();
  };

  return (
    <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/40 p-3 space-y-2.5">
      {comments.length === 0 ? (
        <div className="text-xs text-slate-400">
          No discussion threads here yet. Start a review note below.
        </div>
      ) : (
        <div className="space-y-2">
          {comments.map((c) => (
            <div
              key={c.id}
              className={`rounded-xl border p-2.5 text-xs transition-colors ${
                c.resolved
                  ? "border-blue-100 bg-white/70 opacity-80"
                  : "border-blue-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-5 w-5 rounded-full text-[10px] font-semibold text-white flex items-center justify-center"
                    style={{ backgroundColor: c.author.avatarColor }}
                  >
                    {c.author.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {c.author.name}
                  </span>
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                    {c.author.role}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(c.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleResolve(c)}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                    c.resolved
                      ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                  }`}
                >
                  {c.resolved ? (
                    <>
                      <RotateCcw className="h-3 w-3" />
                      Resolved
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

      <form onSubmit={handlePost} className="flex items-center gap-2 pt-1">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={
            activeUser
              ? `Comment as ${activeUser.name} (${activeUser.role})...`
              : "Add a contextual review comment..."
          }
          className="flex-1 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={submitting || !body.trim()}
          className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
        >
          <Send className="h-3 w-3" />
          Post
        </button>
      </form>
    </div>
  );
}
