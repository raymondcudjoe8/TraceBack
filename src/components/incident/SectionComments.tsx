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
    <div className="mt-3 rounded-md bg-surface-subtle p-3.5 space-y-3">
      {comments.length === 0 ? (
        <div className="text-xs text-ink-muted">
          No discussion threads here yet. Start a review note below.
        </div>
      ) : (
        <div className="space-y-2.5">
          {comments.map((c) => (
            <div
              key={c.id}
              className={`rounded-sm border p-3 text-xs ${
                c.resolved
                  ? "border-line bg-surface/70 opacity-80"
                  : "border-line bg-surface"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className="h-6 w-6 rounded-full text-xs font-semibold text-white flex items-center justify-center"
                    style={{ backgroundColor: c.author.avatarColor }}
                  >
                    {c.author.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")}
                  </span>
                  <span className="font-semibold text-ink">
                    {c.author.name}
                  </span>
                  <span className="rounded-sm bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-hover">
                    {c.author.role}
                  </span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {new Date(c.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleResolve(c)}
                  className={`tb-interactive inline-flex min-h-[34px] items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-semibold ${
                    c.resolved
                      ? "bg-success-soft text-success"
                      : "bg-surface-subtle text-ink hover:bg-accent-soft"
                  }`}
                >
                  {c.resolved ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Resolved
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Resolve
                    </>
                  )}
                </button>
              </div>
              <p className="measure-prose text-sm text-ink leading-relaxed">
                {c.body}
              </p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handlePost} className="flex items-center gap-2 pt-1">
        <input
          aria-label="Write a review comment"
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={
            activeUser
              ? `Comment as ${activeUser.name} (${activeUser.role})`
              : "Add a contextual review comment"
          }
          className="min-h-[44px] flex-1 rounded-sm border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={submitting || !body.trim()}
          className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
          {submitting ? "Posting…" : "Post note"}
        </button>
      </form>
    </div>
  );
}
