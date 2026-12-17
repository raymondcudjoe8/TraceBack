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
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-blue-100 bg-white p-4">
        <div>
          <h2 className="text-sm font-bold text-blue-950">
            Corrective &amp; Preventive Action Items
          </h2>
          <p className="text-xs text-emerald-700 font-medium">
            {actionItems.filter((a) => a.status === "VERIFIED").length} of{" "}
            {actionItems.length} actions verified
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateAction}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" />
          New Action Item
        </button>
      </div>

      <div className="rounded-2xl border border-blue-100 bg-white overflow-hidden">
        {actionItems.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No follow-up action items linked to this PIR yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-blue-100 bg-blue-50/60 text-[11px] font-bold uppercase tracking-wider text-blue-800">
                  <th className="py-3 px-4">Action Item</th>
                  <th className="py-3 px-3">Source</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3">Owner</th>
                  <th className="py-3 px-3">Due / Health</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50 text-sm">
                {actionItems.map((item) => (
                  <tr key={item.id} className="hover:bg-blue-50/30">
                    <td className="py-3 px-4 max-w-sm">
                      <div className="font-medium text-slate-900">
                        {item.title}
                      </div>
                      {item.description && (
                        <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                          {item.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="rounded bg-blue-50 border border-blue-100 px-1.5 py-0.5 font-mono text-[11px] text-blue-800">
                        {item.sourceSection}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <PriorityBadge priority={item.priority} />
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-xs text-slate-700">
                      {item.owner?.name ?? "Unassigned"}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <DueHealthIndicator
                        dueDate={item.dueDate}
                        status={item.status}
                      />
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <ActionStatusBadge status={item.status} />
                        <select
                          aria-label={`Update status for ${item.title}`}
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(item.id, e.target.value)
                          }
                          className="rounded-lg border border-blue-200 bg-white px-1.5 py-1 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                        >
                          {ACTION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {statusLabel(st)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label="Delete action item"
                        className="rounded p-1.5 text-slate-400 hover:bg-blue-100 hover:text-blue-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
