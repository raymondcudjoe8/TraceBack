"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  ActionStatusBadge,
  DueHealthIndicator,
  PriorityBadge,
} from "@/components/Badges";
import { ACTION_STATUSES, statusLabel } from "@/lib/types";
import type { ActionItemRecord } from "./types";

interface IncidentActionsPanelProps {
  actionItems: ActionItemRecord[];
  onRefresh: () => void;
  onCreateAction: () => void;
}

export function IncidentActionsPanel({
  actionItems,
  onRefresh,
  onCreateAction,
}: IncidentActionsPanelProps) {
  const handleStatusChange = async (id: string, status: string) => {
    await fetch(`/api/actions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/actions/${id}`, { method: "DELETE" });
    onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4">
        <div>
          <h2 className="text-lg font-bold text-ink">
            Corrective and preventive actions
          </h2>
          <p className="text-sm text-success font-medium tabular-nums">
            {actionItems.filter((a) => a.status === "VERIFIED").length} of{" "}
            {actionItems.length} actions verified
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateAction}
          className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Add action item
        </button>
      </div>

      <div className="rounded-lg border border-line bg-surface overflow-hidden">
        {actionItems.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-muted">
            No follow-up action items linked to this PIR yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-surface-subtle text-xs font-semibold text-ink-muted">
                  <th className="py-3.5 px-4">Action item</th>
                  <th className="py-3.5 px-3">Source</th>
                  <th className="py-3.5 px-3">Priority</th>
                  <th className="py-3.5 px-3">Owner</th>
                  <th className="py-3.5 px-3">Due date</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-4 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {actionItems.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-subtle">
                    <td className="py-3.5 px-4 max-w-sm align-top">
                      <div className="font-semibold text-ink">
                        {item.title}
                      </div>
                      {item.description && (
                        <div className="text-xs text-ink-muted mt-1 line-clamp-2">
                          {item.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap align-top">
                      <span className="rounded-sm bg-surface-subtle border border-line px-2 py-0.5 font-mono text-xs text-ink">
                        {item.sourceSection}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap align-top">
                      <PriorityBadge priority={item.priority} />
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-sm text-ink align-top">
                      {item.owner?.name ?? "Unassigned"}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap align-top">
                      <DueHealthIndicator
                        dueDate={item.dueDate}
                        status={item.status}
                      />
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap align-top">
                      <div className="flex items-center gap-2">
                        <ActionStatusBadge status={item.status} />
                        <select
                          aria-label={`Update status for ${item.title}`}
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(item.id, e.target.value)
                          }
                          className="min-h-[38px] rounded-sm border border-line-strong bg-surface px-2 py-1 text-xs font-medium text-ink focus:border-accent focus:outline-none"
                        >
                          {ACTION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {statusLabel(st)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap align-top">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label="Delete action item"
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-sm text-ink-muted hover:bg-surface-subtle hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
