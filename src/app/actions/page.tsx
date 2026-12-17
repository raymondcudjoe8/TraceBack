"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import {
  ActionStatusBadge,
  DueHealthIndicator,
  PriorityBadge,
  SeverityBadge,
} from "@/components/Badges";
import type { ActionItemRecord } from "@/components/incident/types";
import { useActiveUser } from "@/components/UserContext";
import { getActionDueHealth } from "@/lib/metrics";
import { ACTION_PRIORITIES, ACTION_STATUSES, statusLabel } from "@/lib/types";

interface IncidentOption {
  id: string;
  incidentKey: string;
  title: string;
}

export default function GlobalActionsPage() {
  const { users, activeUser } = useActiveUser();
  const [items, setItems] = useState<ActionItemRecord[]>([]);
  const [incidents, setIncidents] = useState<IncidentOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [onlyMine, setOnlyMine] = useState(false);
  const [ownerFilter, setOwnerFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [healthFilter, setHealthFilter] = useState("ALL");
  const [query, setQuery] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [newIncidentId, setNewIncidentId] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState("P1");
  const [newOwnerId, setNewOwnerId] = useState("");
  const [newDueDate, setNewDueDate] = useState(() =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [actionsRes, incRes] = await Promise.all([
        fetch("/api/actions"),
        fetch("/api/incidents"),
      ]);
      const actionsData = await actionsRes.json();
      const incData = await incRes.json();
      setItems(actionsData.actionItems ?? []);
      const incList = incData.incidents ?? [];
      setIncidents(incList);
      if (!newIncidentId && incList.length > 0) {
        setNewIncidentId(incList[0].id);
      }
    } catch (err) {
      console.error("Failed to load global actions:", err);
    } finally {
      setLoading(false);
    }
  }, [newIncidentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (id: string, status: string) => {
    await fetch(`/api/actions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const handleCreateAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIncidentId || !newTitle.trim()) return;
    const res = await fetch("/api/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        incidentId: newIncidentId,
        title: newTitle.trim(),
        description: newDescription.trim(),
        priority: newPriority,
        ownerId: newOwnerId || activeUser?.id || users[0]?.id,
        dueDate: new Date(`${newDueDate}T17:00:00Z`).toISOString(),
      }),
    });
    if (res.ok) {
      setCreateOpen(false);
      setNewTitle("");
      setNewDescription("");
      loadData();
    }
  };

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (onlyMine && activeUser && item.ownerId !== activeUser.id) {
        return false;
      }
      if (!onlyMine && ownerFilter !== "ALL" && item.ownerId !== ownerFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && item.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== "ALL" && item.priority !== priorityFilter) {
        return false;
      }
      if (healthFilter !== "ALL") {
        const { health } = getActionDueHealth(item.dueDate, item.status);
        if (health !== healthFilter) return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${item.title} ${item.description} ${
          item.incident?.incidentKey ?? ""
        } ${item.incident?.title ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    items,
    onlyMine,
    activeUser,
    ownerFilter,
    statusFilter,
    priorityFilter,
    healthFilter,
    query,
  ]);

  const overdueCount = items.filter(
    (i) => getActionDueHealth(i.dueDate, i.status).health === "OVERDUE"
  ).length;
  const dueSoonCount = items.filter(
    (i) => getActionDueHealth(i.dueDate, i.status).health === "DUE_SOON"
  ).length;
  const blockedCount = items.filter((i) => i.status === "BLOCKED").length;
  const verifiedCount = items.filter((i) => i.status === "VERIFIED").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-blue-950">
            Action Items Tracker
          </h1>
          <p className="text-sm text-slate-600">
            Verify corrective and preventive follow-ups across all post-incident reviews.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          disabled={incidents.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          New Action Item
        </button>
      </div>

      {/* Health KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() =>
            setHealthFilter((prev) => (prev === "OVERDUE" ? "ALL" : "OVERDUE"))
          }
          className={`rounded-2xl border p-4 text-left transition-colors ${
            healthFilter === "OVERDUE"
              ? "border-blue-800 bg-blue-50"
              : "border-blue-100 bg-white hover:bg-blue-50/40"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-blue-700">
            <span>Overdue Tasks</span>
            <AlertTriangle className="h-4 w-4 text-blue-800" />
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-blue-950">
            {overdueCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setHealthFilter((prev) => (prev === "DUE_SOON" ? "ALL" : "DUE_SOON"))
          }
          className={`rounded-2xl border p-4 text-left transition-colors ${
            healthFilter === "DUE_SOON"
              ? "border-blue-600 bg-blue-50"
              : "border-blue-100 bg-white hover:bg-blue-50/40"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-blue-700">
            <span>Due Within 48h</span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-blue-900">
            {dueSoonCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "BLOCKED" ? "ALL" : "BLOCKED"))
          }
          className={`rounded-2xl border p-4 text-left transition-colors ${
            statusFilter === "BLOCKED"
              ? "border-blue-700 bg-blue-50"
              : "border-blue-100 bg-white hover:bg-blue-50/40"
          }`}
        >
          <div className="text-xs font-medium text-blue-700">Blocked</div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-blue-950">
            {blockedCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "VERIFIED" ? "ALL" : "VERIFIED"))
          }
          className={`rounded-2xl border p-4 text-left transition-colors ${
            statusFilter === "VERIFIED"
              ? "border-emerald-600 bg-emerald-50"
              : "border-emerald-200 bg-white hover:bg-emerald-50/40"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
            <span>Verified Closed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-700">
            {verifiedCount}
          </div>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between rounded-2xl border border-blue-100 bg-white p-3.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search action items or linked incident..."
            className="w-full rounded-xl border border-blue-100 bg-blue-50/40 pl-9 pr-3 py-2 text-xs focus:bg-white focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyMine((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              onlyMine
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-blue-200 bg-white text-blue-800 hover:bg-blue-50"
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            My Tasks
          </button>

          {!onlyMine && (
            <select
              aria-label="Filter by owner"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="rounded-xl border border-blue-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="ALL">All Owners</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-blue-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            {ACTION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border border-blue-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="ALL">All Priorities</option>
            {ACTION_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {(healthFilter !== "ALL" ||
            statusFilter !== "ALL" ||
            priorityFilter !== "ALL" ||
            ownerFilter !== "ALL" ||
            onlyMine ||
            query) && (
            <button
              type="button"
              onClick={() => {
                setHealthFilter("ALL");
                setStatusFilter("ALL");
                setPriorityFilter("ALL");
                setOwnerFilter("ALL");
                setOnlyMine(false);
                setQuery("");
              }}
              className="text-xs font-semibold text-blue-600 hover:underline px-1"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Actions Table */}
      <div className="rounded-2xl border border-blue-100 bg-white overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-blue-700">
            Loading action items...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No action items match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-blue-100 bg-blue-50/60 text-[11px] font-bold uppercase tracking-wider text-blue-800">
                  <th className="py-3 px-4">Task</th>
                  <th className="py-3 px-3">Linked Incident</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3">Owner</th>
                  <th className="py-3 px-3">Due / Reminder</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-blue-50/30">
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-medium text-slate-900">
                        {item.title}
                      </div>
                      {item.description && (
                        <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                          {item.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {item.incident ? (
                        <Link
                          href={`/incidents/${item.incident.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/50 px-2 py-1 text-xs font-medium text-blue-900 hover:border-blue-400 hover:bg-white"
                        >
                          <span className="font-mono font-bold">
                            {item.incident.incidentKey}
                          </span>
                          <SeverityBadge severity={item.incident.severity} />
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <PriorityBadge priority={item.priority} />
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-xs text-slate-700">
                      {item.owner?.name ?? "Unassigned"}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <DueHealthIndicator
                        dueDate={item.dueDate}
                        status={item.status}
                      />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <ActionStatusBadge status={item.status} />
                        <select
                          aria-label={`Change status for ${item.title}`}
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(item.id, e.target.value)
                          }
                          className="rounded-lg border border-blue-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                        >
                          {ACTION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {statusLabel(st)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Action Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/35 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-blue-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/60 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-blue-950">
                Create Corrective Action Item
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-blue-500 hover:bg-blue-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateAction} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Linked Incident
                </label>
                <select
                  value={newIncidentId}
                  onChange={(e) => setNewIncidentId(e.target.value)}
                  className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                >
                  {incidents.map((inc) => (
                    <option key={inc.id} value={inc.id}>
                      {inc.incidentKey} — {inc.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Corrective or preventive task..."
                  className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full rounded-xl border border-blue-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Owner
                  </label>
                  <select
                    value={newOwnerId || activeUser?.id || ""}
                    onChange={(e) => setNewOwnerId(e.target.value)}
                    className="w-full rounded-xl border border-blue-200 bg-white px-2.5 py-2 text-xs"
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
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                    className="w-full rounded-xl border border-blue-200 bg-white px-2.5 py-2 text-xs"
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
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full rounded-xl border border-blue-200 px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-blue-100">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
