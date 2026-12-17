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
      setError("Enter an incident title before creating the review.");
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
        setError(data.error ?? "Could not create the incident review.");
        return;
      }

      onCreated?.();
      onClose();
      router.push(`/incidents/${data.incident.id}`);
    } catch {
      setError("Network error while creating the incident review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-pir-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-danger/45 p-4"
    >
      <div className="w-full max-w-2xl rounded-lg border border-line bg-surface overflow-hidden">
        <div className="flex items-center justify-between bg-surface-subtle px-6 py-4">
          <div>
            <h2
              id="create-pir-heading"
              className="text-lg font-bold text-ink"
            >
              Start a post-incident review
            </h2>
            <p className="text-sm text-ink-muted">
              Assign affected teams to report findings and route final sign-off to the Incident Manager.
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

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-5 max-h-[82vh] overflow-y-auto"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode("TEMPLATE")}
              className={`tb-interactive flex min-h-[60px] items-start gap-3 rounded-md border p-3.5 text-left ${
                mode === "TEMPLATE"
                  ? "border-accent bg-accent-soft"
                  : "border-line bg-surface hover:bg-surface-subtle"
              }`}
            >
              <Sparkles
                className="h-4 w-4 text-accent-hover mt-0.5 shrink-0"
                strokeWidth={1.75}
              />
              <div>
                <div className="text-sm font-semibold text-ink">
                  Standardized template
                </div>
                <div className="text-xs text-ink-muted">
                  Pre-populates 5-Whys prompts and RCA sections
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode("SCRATCH")}
              className={`tb-interactive flex min-h-[60px] items-start gap-3 rounded-md border p-3.5 text-left ${
                mode === "SCRATCH"
                  ? "border-accent bg-accent-soft"
                  : "border-line bg-surface hover:bg-surface-subtle"
              }`}
            >
              <FileText
                className="h-4 w-4 text-success mt-0.5 shrink-0"
                strokeWidth={1.75}
              />
              <div>
                <div className="text-sm font-semibold text-ink">
                  Blank PIR document
                </div>
                <div className="text-xs text-ink-muted">
                  Start from scratch with empty review sections
                </div>
              </div>
            </button>
          </div>

          {mode === "TEMPLATE" && (
            <div className="space-y-2">
              <div className="text-sm font-semibold text-ink">
                Template preset
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {Object.values(PIR_TEMPLATES).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setTemplateType(tpl.id);
                      setRootCauseCategory(tpl.defaultCategory);
                    }}
                    className={`tb-interactive min-h-[44px] rounded-md border p-3 text-left ${
                      templateType === tpl.id
                        ? "border-accent bg-accent-soft"
                        : "border-line bg-surface hover:bg-surface-subtle"
                    }`}
                  >
                    <div className="text-xs font-semibold text-ink">
                      {tpl.name}
                    </div>
                    <div className="mt-1 text-xs text-ink-muted line-clamp-2">
                      {tpl.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="pir-title"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Incident title
            </label>
            <input
              id="pir-title"
              type="text"
              required
              placeholder="Core network transit flap causing database and cloud VPC connection loss"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError("");
              }}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-semibold text-danger">
                {error}
              </p>
            )}
          </div>

          {/* Assigned Teams */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Users className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
              <span>Assign teams to contribute findings</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {OPERATIONAL_TEAMS.map((team) => {
                const selected = assignedTeams.includes(team);
                return (
                  <button
                    key={team}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleTeam(team)}
                    className={`tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold ${
                      selected
                        ? "border-success bg-success text-white"
                        : "border-line-strong bg-surface text-ink hover:bg-surface-subtle"
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" strokeWidth={1.75} />}
                    {team}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="pir-severity"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                Severity
              </label>
              <select
                id="pir-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as Severity)}
                className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {SEVERITY_OPTIONS.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="pir-category"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                Category
              </label>
              <select
                id="pir-category"
                value={rootCauseCategory}
                onChange={(e) => setRootCauseCategory(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {ROOT_CAUSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="pir-manager"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                Incident Manager
              </label>
              <select
                id="pir-manager"
                value={incidentManagerId || defaultManager?.id || ""}
                onChange={(e) => setIncidentManagerId(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-success bg-success-soft px-3 py-2 text-sm font-semibold text-ink focus:border-accent focus:outline-none"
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
            <label
              htmlFor="pir-services"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Affected systems (comma-separated)
            </label>
            <input
              id="pir-services"
              type="text"
              placeholder="core-transit-gateway, postgres-primary, cloud-vpc-east"
              value={affectedServices}
              onChange={(e) => setAffectedServices(e.target.value)}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="pir-occurred"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                Occurred at
              </label>
              <input
                id="pir-occurred"
                type="datetime-local"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs tabular-nums text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="pir-detected"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                Detected at
              </label>
              <input
                id="pir-detected"
                type="datetime-local"
                value={detectedAt}
                onChange={(e) => setDetectedAt(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs tabular-nums text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="pir-resolved"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                Resolved at (optional)
              </label>
              <input
                id="pir-resolved"
                type="datetime-local"
                value={resolvedAt}
                onChange={(e) => setResolvedAt(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-xs tabular-nums text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="tb-interactive min-h-[44px] rounded-md border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="tb-interactive min-h-[44px] rounded-md bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {submitting ? "Creating PIR…" : "Create and assign teams"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
