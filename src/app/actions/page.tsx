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
  const [creating, setCreating] = useState(false);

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
    setCreating(true);
    try {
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
    } finally {
      setCreating(false);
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
    <div className="space-y-8 tb-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">
            Corrective action tracker
          </h1>
          <p className="measure-prose text-base text-ink-muted">
            Monitor overdue items, verify preventive fixes across incidents, and keep owners accountable before reviews close.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          disabled={incidents.length === 0}
          className="tb-interactive inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50 shrink-0"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Add action item
        </button>
      </div>

      {/* Health Filter Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() =>
            setHealthFilter((prev) => (prev === "OVERDUE" ? "ALL" : "OVERDUE"))
          }
          className={`tb-interactive min-h-[84px] rounded-md border p-4 text-left ${
            healthFilter === "OVERDUE"
              ? "border-danger bg-surface-subtle"
              : "border-line bg-surface hover:bg-surface-subtle"
          }`}
        >
          <div className="flex items-center justify-between text-sm font-medium text-ink-muted">
            <span>Overdue tasks</span>
            <AlertTriangle className="h-4 w-4 text-danger" strokeWidth={1.75} />
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-danger">
            {overdueCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setHealthFilter((prev) => (prev === "DUE_SOON" ? "ALL" : "DUE_SOON"))
          }
          className={`tb-interactive min-h-[84px] rounded-md border p-4 text-left ${
            healthFilter === "DUE_SOON"
              ? "border-accent bg-accent-soft"
              : "border-line bg-surface hover:bg-surface-subtle"
          }`}
        >
          <div className="flex items-center justify-between text-sm font-medium text-ink-muted">
            <span>Due within 48h</span>
            <Clock className="h-4 w-4 text-accent-hover" strokeWidth={1.75} />
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-accent-hover">
            {dueSoonCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "BLOCKED" ? "ALL" : "BLOCKED"))
          }
          className={`tb-interactive min-h-[84px] rounded-md border p-4 text-left ${
            statusFilter === "BLOCKED"
              ? "border-danger bg-surface-subtle"
              : "border-line bg-surface hover:bg-surface-subtle"
          }`}
        >
          <div className="text-sm font-medium text-ink-muted">Blocked</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-ink">
            {blockedCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "VERIFIED" ? "ALL" : "VERIFIED"))
          }
          className={`tb-interactive min-h-[84px] rounded-md border p-4 text-left ${
            statusFilter === "VERIFIED"
              ? "border-success bg-success-soft"
              : "border-line bg-surface hover:bg-surface-subtle"
          }`}
        >
          <div className="flex items-center justify-between text-sm font-medium text-success">
            <span>Verified closed</span>
            <CheckCircle2 className="h-4 w-4 text-success" strokeWidth={1.75} />
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-success">
            {verifiedCount}
          </div>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <label htmlFor="actions-search" className="sr-only">
            Search action items
          </label>
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
            strokeWidth={1.75}
          />
          <input
            id="actions-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search action items or linked incident key"
            className="min-h-[44px] w-full rounded-md border border-line-strong bg-surface pl-10 pr-4 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setOnlyMine((v) => !v)}
            className={`tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold ${
              onlyMine
                ? "border-accent bg-accent text-white"
                : "border-line-strong bg-surface text-ink hover:bg-surface-subtle"
            }`}
          >
            <UserCheck className="h-4 w-4" strokeWidth={1.75} />
            Assigned to me
          </button>

          {!onlyMine && (
            <select
              aria-label="Filter by owner"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="min-h-[44px] rounded-md border border-line-strong bg-surface px-3 py-2 text-xs font-medium text-ink"
            >
              <option value="ALL">All owners</option>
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
            className="min-h-[44px] rounded-md border border-line-strong bg-surface px-3 py-2 text-xs font-medium text-ink"
          >
            <option value="ALL">All statuses</option>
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
            className="min-h-[44px] rounded-md border border-line-strong bg-surface px-3 py-2 text-xs font-medium text-ink"
          >
            <option value="ALL">All priorities</option>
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
              className="min-h-[44px] px-2 text-xs font-semibold text-accent-hover hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Actions Table */}
      <div className="rounded-lg border border-line bg-surface overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-ink-muted">
            Loading action items…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-ink-muted">
            No action items match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-surface-subtle text-xs font-semibold text-ink-muted">
                  <th className="py-3.5 px-4">Task</th>
                  <th className="py-3.5 px-3">Linked incident</th>
                  <th className="py-3.5 px-3">Priority</th>
                  <th className="py-3.5 px-3">Owner</th>
                  <th className="py-3.5 px-3">Due date</th>
                  <th className="py-3.5 px-4">Verification status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-subtle">
                    <td className="py-4 px-4 max-w-md align-top">
                      <div className="font-semibold text-ink">
                        {item.title}
                      </div>
                      {item.description && (
                        <div className="text-xs text-ink-muted mt-1 line-clamp-2">
                          {item.description}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap align-top">
                      {item.incident ? (
                        <Link
                          href={`/incidents/${item.incident.id}`}
                          className="inline-flex min-h-[36px] items-center gap-2 rounded-sm border border-line bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink hover:border-line-strong"
                        >
                          <span className="font-mono text-accent-hover">
                            {item.incident.incidentKey}
                          </span>
                          <SeverityBadge severity={item.incident.severity} />
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap align-top">
                      <PriorityBadge priority={item.priority} />
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap text-sm text-ink align-top">
                      {item.owner?.name ?? "Unassigned"}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap align-top">
                      <DueHealthIndicator
                        dueDate={item.dueDate}
                        status={item.status}
                      />
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap align-top">
                      <div className="flex items-center gap-2">
                        <ActionStatusBadge status={item.status} />
                        <select
                          aria-label={`Change status for ${item.title}`}
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(item.id, e.target.value)
                          }
                          className="min-h-[38px] rounded-sm border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink focus:border-accent focus:outline-none"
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
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-global-action-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-danger/45 p-4"
        >
          <div className="w-full max-w-lg rounded-lg border border-line bg-surface overflow-hidden">
            <div className="flex items-center justify-between bg-surface-subtle px-6 py-4">
              <h2
                id="create-global-action-title"
                className="text-lg font-bold text-ink"
              >
                Create corrective action
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setCreateOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <form onSubmit={handleCreateAction} className="p-6 space-y-4">
              <div>
                <label
                  htmlFor="action-incident"
                  className="block text-sm font-semibold text-ink mb-1.5"
                >
                  Linked incident
                </label>
                <select
                  id="action-incident"
                  value={newIncidentId}
                  onChange={(e) => setNewIncidentId(e.target.value)}
                  className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {incidents.map((inc) => (
                    <option key={inc.id} value={inc.id}>
                      {inc.incidentKey} — {inc.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="action-title"
                  className="block text-sm font-semibold text-ink mb-1.5"
                >
                  Action title
                </label>
                <input
                  id="action-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="For example: Enable 300ms BFD timers on Transit Gateway peers"
                  className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="action-desc"
                  className="block text-sm font-semibold text-ink mb-1.5"
                >
                  Verification criteria
                </label>
                <textarea
                  id="action-desc"
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="What proves this preventive fix is complete"
                  className="w-full rounded-sm border border-line-strong bg-surface p-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="action-owner"
                    className="block text-sm font-semibold text-ink mb-1.5"
                  >
                    Owner
                  </label>
                  <select
                    id="action-owner"
                    value={newOwnerId || activeUser?.id || ""}
                    onChange={(e) => setNewOwnerId(e.target.value)}
                    className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-sm text-ink"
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
                    htmlFor="action-priority"
                    className="block text-sm font-semibold text-ink mb-1.5"
                  >
                    Priority
                  </label>
                  <select
                    id="action-priority"
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                    className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-sm text-ink"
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
                    htmlFor="action-due"
                    className="block text-sm font-semibold text-ink mb-1.5"
                  >
                    Due date
                  </label>
                  <input
                    id="action-due"
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-sm tabular-nums text-ink"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="tb-interactive min-h-[44px] rounded-md border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="tb-interactive min-h-[44px] rounded-md bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  {creating ? "Creating…" : "Create action"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
