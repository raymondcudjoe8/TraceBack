"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { useActiveUser } from "@/components/UserContext";
import { ACTION_PRIORITIES } from "@/lib/types";

interface QuickActionModalProps {
  open: boolean;
  incidentId: string;
  incidentKey: string;
  defaultSection?: string;
  onClose: () => void;
  onCreated: () => void;
}

export function QuickActionModal({
  open,
  incidentId,
  incidentKey,
  defaultSection = "GENERAL",
  onClose,
  onCreated,
}: QuickActionModalProps) {
  const { users, activeUser } = useActiveUser();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("P1");
  const [ownerId, setOwnerId] = useState(activeUser?.id ?? "");
  const [dueDate, setDueDate] = useState(() =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incidentId,
          title: title.trim(),
          description: description.trim(),
          sourceSection: defaultSection,
          priority,
          ownerId: ownerId || activeUser?.id || users[0]?.id,
          dueDate: new Date(`${dueDate}T17:00:00Z`).toISOString(),
        }),
      });
      if (res.ok) {
        setTitle("");
        setDescription("");
        onCreated();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-action-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-danger/45 p-4"
    >
      <div className="w-full max-w-lg rounded-lg border border-line bg-surface overflow-hidden">
        <div className="flex items-center justify-between bg-surface-subtle px-6 py-4">
          <div>
            <h2 id="quick-action-title" className="text-lg font-bold text-ink">
              New corrective action
            </h2>
            <p className="text-xs text-ink-muted">
              Linked to {incidentKey} in section {defaultSection}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-ink"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="quick-action-name"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Action title
            </label>
            <input
              id="quick-action-name"
              type="text"
              required
              placeholder="Enable 300ms BFD timers on Transit Gateway peers"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="quick-action-desc"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Verification criteria
            </label>
            <textarea
              id="quick-action-desc"
              rows={3}
              placeholder="Define what proves this action is verified"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-sm border border-line-strong bg-surface p-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="quick-action-owner"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                Owner
              </label>
              <select
                id="quick-action-owner"
                value={ownerId || activeUser?.id || ""}
                onChange={(e) => setOwnerId(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs font-medium text-ink focus:border-accent focus:outline-none"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="quick-action-priority"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                Priority
              </label>
              <select
                id="quick-action-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs font-medium text-ink focus:border-accent focus:outline-none"
              >
                {ACTION_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="quick-action-due"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                Due date
              </label>
              <input
                id="quick-action-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs tabular-nums text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="tb-interactive min-h-[44px] rounded-md border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="tb-interactive min-h-[44px] rounded-md bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {saving ? "Saving…" : "Create action"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
