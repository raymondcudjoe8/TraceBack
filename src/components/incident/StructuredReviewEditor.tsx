"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckSquare, MessageSquare, Plus, Trash2 } from "lucide-react";
import { computeIncidentMetrics, formatMinutes } from "@/lib/metrics";
import {
  ROOT_CAUSE_CATEGORIES,
  type FiveWhyItem,
  type ReviewSectionKey,
} from "@/lib/types";
import { SectionComments } from "./SectionComments";
import type { IncidentDetail } from "./types";

interface StructuredReviewEditorProps {
  incident: IncidentDetail;
  onPatch: (patch: Record<string, unknown>) => Promise<void>;
  onRefresh: () => void;
  onCreateAction: (section: ReviewSectionKey) => void;
}

export function StructuredReviewEditor({
  incident,
  onPatch,
  onRefresh,
  onCreateAction,
}: StructuredReviewEditorProps) {
  const [executiveSummary, setExecutiveSummary] = useState(
    incident.executiveSummary
  );
  const [userImpact, setUserImpact] = useState(incident.userImpact);
  const [detectionMethod, setDetectionMethod] = useState(
    incident.detectionMethod
  );
  const [primaryRootCause, setPrimaryRootCause] = useState(
    incident.primaryRootCause
  );
  const [contributingFactors, setContributingFactors] = useState(
    incident.contributingFactors
  );
  const [rootCauseCategory, setRootCauseCategory] = useState(
    incident.rootCauseCategory
  );
  const [servicesInput, setServicesInput] = useState(
    incident.affectedServices.join(", ")
  );
  const [fiveWhys, setFiveWhys] = useState<FiveWhyItem[]>(incident.fiveWhys);
  const [wentWell, setWentWell] = useState(incident.wentWell);
  const [couldBeImproved, setCouldBeImproved] = useState(
    incident.couldBeImproved
  );
  const [gotLucky, setGotLucky] = useState(incident.gotLucky);

  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setExecutiveSummary(incident.executiveSummary);
    setUserImpact(incident.userImpact);
    setDetectionMethod(incident.detectionMethod);
    setPrimaryRootCause(incident.primaryRootCause);
    setContributingFactors(incident.contributingFactors);
    setRootCauseCategory(incident.rootCauseCategory);
    setServicesInput(incident.affectedServices.join(", "));
    setFiveWhys(incident.fiveWhys);
    setWentWell(incident.wentWell);
    setCouldBeImproved(incident.couldBeImproved);
    setGotLucky(incident.gotLucky);
  }, [incident.id]);

  const schedulePatch = (patch: Record<string, unknown>) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onPatch(patch);
    }, 550);
  };

  const sectionComments = (sec: ReviewSectionKey) =>
    incident.comments.filter(
      (c) => c.targetType === "SECTION" && c.targetSection === sec
    );

  const metrics = computeIncidentMetrics(
    incident.occurredAt,
    incident.detectedAt,
    incident.resolvedAt
  );

  const renderSectionHeader = (
    section: ReviewSectionKey,
    title: string,
    subtitle: string
  ) => {
    const comments = sectionComments(section);
    const openCount = comments.filter((c) => !c.resolved).length;
    const isExpanded = Boolean(openComments[section]);

    return (
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          <p className="text-sm text-ink-muted">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onCreateAction(section)}
            className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            <CheckSquare className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
            Add action
          </button>
          <button
            type="button"
            onClick={() =>
              setOpenComments((prev) => ({ ...prev, [section]: !isExpanded }))
            }
            className={`tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold ${
              isExpanded || openCount > 0
                ? "border-accent bg-accent-soft text-accent-hover"
                : "border-line-strong bg-surface text-ink-muted hover:bg-surface-subtle"
            }`}
          >
            <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
            Comments ({comments.length})
            {openCount > 0 && (
              <span className="rounded-full bg-success px-2 py-0.5 text-xs text-white tabular-nums">
                {openCount}
              </span>
            )}
          </button>
        </div>
      </div>
    );
  };

  const updateWhy = (index: number, field: "question" | "answer", value: string) => {
    const next = fiveWhys.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    setFiveWhys(next);
    schedulePatch({ fiveWhys: next });
  };

  const addWhyStep = () => {
    const next: FiveWhyItem[] = [
      ...fiveWhys,
      {
        level: fiveWhys.length + 1,
        question: `Why did step ${fiveWhys.length} happen?`,
        answer: "",
      },
    ];
    setFiveWhys(next);
    onPatch({ fiveWhys: next });
  };

  const removeWhyStep = (index: number) => {
    const next = fiveWhys
      .filter((_, idx) => idx !== index)
      .map((item, idx) => ({ ...item, level: idx + 1 }));
    setFiveWhys(next);
    onPatch({ fiveWhys: next });
  };

  return (
    <div className="space-y-6">
      {/* Executive Summary */}
      <section className="rounded-lg border border-line bg-surface p-5 sm:p-6 space-y-4">
        {renderSectionHeader(
          "SUMMARY",
          "Incident summary and executive overview",
          "Plain narrative of what broke, blast radius, and how service returned."
        )}
        <div>
          <label htmlFor="pir-exec-summary" className="sr-only">
            Executive summary
          </label>
          <textarea
            id="pir-exec-summary"
            rows={4}
            value={executiveSummary}
            onChange={(e) => {
              setExecutiveSummary(e.target.value);
              schedulePatch({ executiveSummary: e.target.value });
            }}
            placeholder="Summarize the incident for engineering, leadership, and support stakeholders"
            className="w-full rounded-sm border border-line-strong bg-surface p-3.5 text-base leading-relaxed text-ink focus:border-accent focus:outline-none"
          />
        </div>
        {openComments.SUMMARY && (
          <SectionComments
            incidentId={incident.id}
            targetType="SECTION"
            targetSection="SUMMARY"
            comments={sectionComments("SUMMARY")}
            onRefresh={onRefresh}
          />
        )}
      </section>

      {/* Service Impact & Metrics */}
      <section className="rounded-lg border border-line bg-surface p-5 sm:p-6 space-y-5">
        {renderSectionHeader(
          "IMPACT",
          "Service impact and response metrics",
          "Quantify affected systems, customer experience, and detection-to-resolution latency."
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-md bg-surface-subtle p-4">
          <div>
            <div className="text-xs font-medium text-ink-muted">
              Time to detect (MTTD)
            </div>
            <div className="text-xl font-bold tabular-nums text-ink">
              {formatMinutes(metrics.mttdMinutes)}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-ink-muted">
              Time to resolve (MTTR)
            </div>
            <div className="text-xl font-bold tabular-nums text-success">
              {formatMinutes(metrics.mttrMinutes)}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-ink-muted">
              Total outage duration
            </div>
            <div className="text-xl font-bold tabular-nums text-ink">
              {formatMinutes(metrics.totalDurationMinutes)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="impact-occurred"
              className="block text-xs font-semibold text-ink mb-1"
            >
              Occurred at (UTC)
            </label>
            <input
              id="impact-occurred"
              type="datetime-local"
              defaultValue={new Date(incident.occurredAt).toISOString().slice(0, 16)}
              onBlur={(e) => {
                if (e.target.value) {
                  onPatch({ occurredAt: new Date(`${e.target.value}Z`).toISOString() });
                }
              }}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-xs tabular-nums text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="impact-detected"
              className="block text-xs font-semibold text-ink mb-1"
            >
              Detected at (UTC)
            </label>
            <input
              id="impact-detected"
              type="datetime-local"
              defaultValue={new Date(incident.detectedAt).toISOString().slice(0, 16)}
              onBlur={(e) => {
                if (e.target.value) {
                  onPatch({ detectedAt: new Date(`${e.target.value}Z`).toISOString() });
                }
              }}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-xs tabular-nums text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="impact-resolved"
              className="block text-xs font-semibold text-ink mb-1"
            >
              Resolved at (UTC)
            </label>
            <input
              id="impact-resolved"
              type="datetime-local"
              defaultValue={
                incident.resolvedAt
                  ? new Date(incident.resolvedAt).toISOString().slice(0, 16)
                  : ""
              }
              onBlur={(e) => {
                onPatch({
                  resolvedAt: e.target.value
                    ? new Date(`${e.target.value}Z`).toISOString()
                    : null,
                });
              }}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-xs tabular-nums text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="impact-services"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Affected systems (comma-separated)
            </label>
            <input
              id="impact-services"
              type="text"
              value={servicesInput}
              onChange={(e) => {
                setServicesInput(e.target.value);
                schedulePatch({ affectedServices: e.target.value });
              }}
              placeholder="core-transit-gateway, postgres-primary, cloud-vpc-east"
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="impact-detection"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Detection method
            </label>
            <input
              id="impact-detection"
              type="text"
              value={detectionMethod}
              onChange={(e) => {
                setDetectionMethod(e.target.value);
                schedulePatch({ detectionMethod: e.target.value });
              }}
              placeholder="Synthetic probe, CloudWatch alert, customer report"
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="impact-users"
            className="block text-sm font-semibold text-ink mb-1.5"
          >
            Customer and business impact
          </label>
          <textarea
            id="impact-users"
            rows={3}
            value={userImpact}
            onChange={(e) => {
              setUserImpact(e.target.value);
              schedulePatch({ userImpact: e.target.value });
            }}
            placeholder="Describe affected customer cohorts, error counts, SLA breaches, and support tickets"
            className="w-full rounded-sm border border-line-strong bg-surface p-3.5 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
          />
        </div>

        {openComments.IMPACT && (
          <SectionComments
            incidentId={incident.id}
            targetType="SECTION"
            targetSection="IMPACT"
            comments={sectionComments("IMPACT")}
            onRefresh={onRefresh}
          />
        )}
      </section>

      {/* Root Cause Analysis & 5-Whys */}
      <section className="rounded-lg border border-line bg-surface p-5 sm:p-6 space-y-5">
        {renderSectionHeader(
          "RCA",
          "Root cause analysis and 5-Whys",
          "Trace proximate triggers, contributing system factors, and deeper causal links."
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="rca-category"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Root cause category
            </label>
            <select
              id="rca-category"
              value={rootCauseCategory}
              onChange={(e) => {
                setRootCauseCategory(e.target.value);
                onPatch({ rootCauseCategory: e.target.value });
              }}
              className="min-h-[44px] w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {ROOT_CAUSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label
              htmlFor="rca-primary"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Primary root cause
            </label>
            <textarea
              id="rca-primary"
              rows={2}
              value={primaryRootCause}
              onChange={(e) => {
                setPrimaryRootCause(e.target.value);
                schedulePatch({ primaryRootCause: e.target.value });
              }}
              placeholder="State the technical and systemic root cause"
              className="w-full rounded-sm border border-line-strong bg-surface p-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="rca-factors"
            className="block text-sm font-semibold text-ink mb-1.5"
          >
            Contributing factors
          </label>
          <textarea
            id="rca-factors"
            rows={3}
            value={contributingFactors}
            onChange={(e) => {
              setContributingFactors(e.target.value);
              schedulePatch({ contributingFactors: e.target.value });
            }}
            placeholder="List missing guardrails, alert gaps, or configuration drift"
            className="w-full rounded-sm border border-line-strong bg-surface p-3 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-ink">
              5-Whys causal chain
            </h3>
            <button
              type="button"
              onClick={addWhyStep}
              className="tb-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Add step
            </button>
          </div>

          {fiveWhys.length === 0 ? (
            <div className="rounded-md border border-dashed border-line-strong p-4 text-center text-sm text-ink-muted">
              No 5-Whys steps yet. Select &ldquo;Add step&rdquo; to trace causal depth.
            </div>
          ) : (
            <ol className="space-y-3">
              {fiveWhys.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-md bg-surface-subtle p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 flex-1">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white tabular-nums">
                        {item.level}
                      </span>
                      <input
                        aria-label={`Why step ${item.level} question`}
                        type="text"
                        value={item.question}
                        onChange={(e) => updateWhy(idx, "question", e.target.value)}
                        placeholder={`Why step ${item.level} question`}
                        className="min-h-[40px] w-full rounded-sm border border-line-strong bg-surface px-3 py-1.5 text-sm font-semibold text-ink focus:border-accent focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeWhyStep(idx)}
                      aria-label={`Remove Why ${item.level}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                  <textarea
                    aria-label={`Why step ${item.level} answer`}
                    rows={2}
                    value={item.answer}
                    onChange={(e) => updateWhy(idx, "answer", e.target.value)}
                    placeholder="Answer with observed evidence"
                    className="w-full rounded-sm border border-line-strong bg-surface p-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </li>
              ))}
            </ol>
          )}
        </div>

        {openComments.RCA && (
          <SectionComments
            incidentId={incident.id}
            targetType="SECTION"
            targetSection="RCA"
            comments={sectionComments("RCA")}
            onRefresh={onRefresh}
          />
        )}
      </section>

      {/* Retrospective Sections */}
      <section className="rounded-lg border border-line bg-surface p-5 sm:p-6 space-y-5">
        {renderSectionHeader(
          "RETRO",
          "Blameless retrospective",
          "Capture what helped recovery, where friction slowed responders, and near-miss luck."
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-md bg-success-soft p-4 space-y-2">
            <label
              htmlFor="retro-well"
              className="block text-sm font-semibold text-success"
            >
              What went well
            </label>
            <textarea
              id="retro-well"
              rows={4}
              value={wentWell}
              onChange={(e) => {
                setWentWell(e.target.value);
                schedulePatch({ wentWell: e.target.value });
              }}
              placeholder="Fast detection, clear runbooks, steady comms"
              className="w-full rounded-sm border border-line bg-surface p-3 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="rounded-md bg-surface-subtle p-4 space-y-2">
            <label
              htmlFor="retro-improve"
              className="block text-sm font-semibold text-ink"
            >
              What could be improved
            </label>
            <textarea
              id="retro-improve"
              rows={4}
              value={couldBeImproved}
              onChange={(e) => {
                setCouldBeImproved(e.target.value);
                schedulePatch({ couldBeImproved: e.target.value });
              }}
              placeholder="Slow diagnostics, missing isolation, noisy alerts"
              className="w-full rounded-sm border border-line bg-surface p-3 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="rounded-md bg-accent-soft p-4 space-y-2">
            <label
              htmlFor="retro-lucky"
              className="block text-sm font-semibold text-accent-hover"
            >
              Where we got lucky
            </label>
            <textarea
              id="retro-lucky"
              rows={4}
              value={gotLucky}
              onChange={(e) => {
                setGotLucky(e.target.value);
                schedulePatch({ gotLucky: e.target.value });
              }}
              placeholder="Off-peak traffic, manual intervention available"
              className="w-full rounded-sm border border-line bg-surface p-3 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {openComments.RETRO && (
          <SectionComments
            incidentId={incident.id}
            targetType="SECTION"
            targetSection="RETRO"
            comments={sectionComments("RETRO")}
            onRefresh={onRefresh}
          />
        )}
      </section>
    </div>
  );
}
