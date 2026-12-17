"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, FileText, Sparkles, Users, X } from "lucide-react";
import { PIR_TEMPLATES } from "@/lib/templates";
import {
  isIncidentManagerRole,
  OPERATIONAL_TEAMS,
  ROOT_CAUSE_CATEGORIES,
  SEVERITY_OPTIONS,
  type OperationalTeam,
  type Severity,
  type TemplateType,
} from "@/lib/types";
import { useActiveUser } from "./UserContext";

interface CreateIncidentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

export function CreateIncidentModal({
  open,
  onClose,
  onCreated,
}: CreateIncidentModalProps) {
  const router = useRouter();
  const { users, activeUser } = useActiveUser();

  const defaultManager =
    users.find((u) => isIncidentManagerRole(u.role)) ?? users[0];

  const [mode, setMode] = useState<"TEMPLATE" | "SCRATCH">("TEMPLATE");
  const [templateType, setTemplateType] =
    useState<TemplateType>("INFRASTRUCTURE");
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<Severity>("SEV-1");
  const [rootCauseCategory, setRootCauseCategory] = useState("Networking");
  const [affectedServices, setAffectedServices] = useState("");
  const [assignedTeams, setAssignedTeams] = useState<OperationalTeam[]>([
    "Network",
    "Database",
    "Cloud Infrastructure",
  ]);
  const [incidentManagerId, setIncidentManagerId] = useState(
    defaultManager?.id ?? ""
  );
  const [occurredAt, setOccurredAt] = useState(() =>
    new Date(Date.now() - 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [detectedAt, setDetectedAt] = useState(() =>
    new Date(Date.now() - 50 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [resolvedAt, setResolvedAt] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const toggleTeam = (team: OperationalTeam) => {
    setAssignedTeams((prev) =>
      prev.includes(team) ? prev.filter((t) => t !== team) : [...prev, team]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please provide an incident title.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          severity,
          templateType,
          useTemplateDefaults: mode === "TEMPLATE",
          rootCauseCategory,
          affectedServices,
          assignedTeams,
          incidentManagerId:
            incidentManagerId || defaultManager?.id || activeUser?.id,
          leadId:
            incidentManagerId || defaultManager?.id || activeUser?.id,
          occurredAt: new Date(occurredAt).toISOString(),
          detectedAt: new Date(detectedAt).toISOString(),
          resolvedAt: resolvedAt ? new Date(resolvedAt).toISOString() : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create PIR");
        return;
      }

      onCreated?.();
      onClose();
      router.push(`/incidents/${data.incident.id}`);
    } catch {
      setError("Network error while creating PIR.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/35 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-blue-200 bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/60 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-blue-950">
              Start New Post-Incident Review
            </h2>
            <p className="text-xs text-blue-700">
              Assign affected teams to report findings and route final review to the Incident Manager.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-blue-500 hover:bg-blue-100 hover:text-blue-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-5 max-h-[82vh] overflow-y-auto"
        >
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode("TEMPLATE")}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                mode === "TEMPLATE"
                  ? "border-blue-600 bg-blue-50/70 ring-1 ring-blue-600"
                  : "border-blue-100 hover:bg-blue-50/30"
              }`}
            >
              <Sparkles className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Standardized Template
                </div>
                <div className="text-[11px] text-slate-500">
                  Pre-populates 5-Whys prompts &amp; RCA sections
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMode("SCRATCH")}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                mode === "SCRATCH"
                  ? "border-blue-600 bg-blue-50/70 ring-1 ring-blue-600"
                  : "border-blue-100 hover:bg-blue-50/30"
              }`}
            >
              <FileText className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Blank PIR Document
                </div>
                <div className="text-[11px] text-slate-500">
                  Start from scratch with clean empty sections
                </div>
              </div>
            </button>
          </div>

          {mode === "TEMPLATE" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Template Preset
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {Object.values(PIR_TEMPLATES).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setTemplateType(tpl.id);
                      setRootCauseCategory(tpl.defaultCategory);
                    }}
                    className={`rounded-xl border p-2.5 text-left transition-colors ${
                      templateType === tpl.id
                        ? "border-blue-600 bg-blue-50"
                        : "border-blue-100 hover:border-blue-300"
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900">
                      {tpl.name}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                      {tpl.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Incident Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Core Network Partition Causing Database & Cloud Environment Connection Loss"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-blue-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          {/* Assigned Teams Multi-Select */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
              <Users className="h-3.5 w-3.5 text-blue-600" />
              Assign Teams to Contribute Findings
            </label>
            <div className="flex flex-wrap gap-2">
              {OPERATIONAL_TEAMS.map((team) => {
                const selected = assignedTeams.includes(team);
                return (
                  <button
                    key={team}
                    type="button"
                    onClick={() => toggleTeam(team)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-blue-200 bg-white text-blue-800 hover:bg-blue-50"
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                    {team}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Severity
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as Severity)}
                className="w-full rounded-lg border border-blue-200 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
              >
                {SEVERITY_OPTIONS.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Root Cause Category
              </label>
              <select
                value={rootCauseCategory}
                onChange={(e) => setRootCauseCategory(e.target.value)}
                className="w-full rounded-lg border border-blue-200 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
              >
                {ROOT_CAUSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Overseeing Incident Manager
              </label>
              <select
                value={incidentManagerId || defaultManager?.id || ""}
                onChange={(e) => setIncidentManagerId(e.target.value)}
                className="w-full rounded-lg border border-emerald-300 bg-emerald-50/40 px-3 py-2 text-sm font-medium text-emerald-950 focus:border-emerald-600 focus:outline-none"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Affected Systems / Cloud &amp; DB Resources (comma-separated)
            </label>
            <input
              type="text"
              placeholder="core-transit-gateway, postgres-primary, cloud-vpc-east"
              value={affectedServices}
              onChange={(e) => setAffectedServices(e.target.value)}
              className="w-full rounded-lg border border-blue-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Occurred At
              </label>
              <input
                type="datetime-local"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="w-full rounded-lg border border-blue-200 px-2.5 py-2 text-xs tabular-nums focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Detected At
              </label>
              <input
                type="datetime-local"
                value={detectedAt}
                onChange={(e) => setDetectedAt(e.target.value)}
                className="w-full rounded-lg border border-blue-200 px-2.5 py-2 text-xs tabular-nums focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Resolved At (optional)
              </label>
              <input
                type="datetime-local"
                value={resolvedAt}
                onChange={(e) => setResolvedAt(e.target.value)}
                className="w-full rounded-lg border border-blue-200 px-2.5 py-2 text-xs tabular-nums focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-blue-700 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-900">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-blue-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-blue-200 bg-white px-4 py-2 text-xs font-medium text-blue-800 hover:bg-blue-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? "Creating PIR..." : "Create & Assign Teams"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
