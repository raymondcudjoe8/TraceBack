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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/35 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-blue-200 bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/60 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-blue-950">
              New Corrective Action Item
            </h3>
            <p className="text-xs text-blue-700">
              Linked to {incidentKey} · Section: {defaultSection}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-blue-500 hover:bg-blue-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Action Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Enable BFD 300ms timers on Transit Gateway peers"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Verification Criteria / Description
            </label>
            <textarea
              rows={3}
              placeholder="Define what 'Verified' looks like..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Owner
              </label>
              <select
                value={ownerId || activeUser?.id || ""}
                onChange={(e) => setOwnerId(e.target.value)}
                className="w-full rounded-xl border border-blue-200 bg-white px-2.5 py-2 text-xs focus:border-blue-600 focus:outline-none"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-xl border border-blue-200 bg-white px-2.5 py-2 text-xs focus:border-blue-600 focus:outline-none"
              >
                {ACTION_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-blue-200 px-2.5 py-2 text-xs tabular-nums focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-blue-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Create Action"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
