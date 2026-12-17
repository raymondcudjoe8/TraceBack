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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-blue-100">
        <div>
          <h2 className="text-sm font-bold text-blue-950">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onCreateAction(section)}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50"
          >
            <CheckSquare className="h-3.5 w-3.5 text-blue-600" />
            Add Action
          </button>
          <button
            type="button"
            onClick={() =>
              setOpenComments((prev) => ({ ...prev, [section]: !isExpanded }))
            }
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
              isExpanded || openCount > 0
                ? "border-blue-300 bg-blue-50 text-blue-800"
                : "border-blue-200 bg-white text-slate-600 hover:bg-blue-50"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Comments ({comments.length})
            {openCount > 0 && (
              <span className="ml-0.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] text-white">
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
    <div className="space-y-5">
      {/* 1. Executive Summary */}
      <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs space-y-4">
        {renderSectionHeader(
          "SUMMARY",
          "1. Incident Summary & Executive Overview",
          "High-level narrative of what happened, blast radius, and resolution."
        )}
        <textarea
          rows={4}
          value={executiveSummary}
          onChange={(e) => {
            setExecutiveSummary(e.target.value);
            schedulePatch({ executiveSummary: e.target.value });
          }}
          placeholder="Summarize the incident for engineering, leadership, and support stakeholders..."
          className="w-full rounded-xl border border-blue-200 p-3 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
        />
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

      {/* 2. Service Impact & Metrics */}
      <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs space-y-4">
        {renderSectionHeader(
          "IMPACT",
          "2. Service Impact & Detection-to-Resolution Metrics",
          "Quantify affected systems, customer impact, and operational response latency."
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
          <div>
            <div className="text-[11px] font-medium text-blue-700">
              Time to Detect (MTTD)
            </div>
            <div className="text-lg font-bold tabular-nums text-blue-950">
              {formatMinutes(metrics.mttdMinutes)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-blue-700">
              Time to Resolve (MTTR)
            </div>
            <div className="text-lg font-bold tabular-nums text-emerald-700">
              {formatMinutes(metrics.mttrMinutes)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-blue-700">
              Total Outage Duration
            </div>
            <div className="text-lg font-bold tabular-nums text-blue-950">
              {formatMinutes(metrics.totalDurationMinutes)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Occurred At (UTC)
            </label>
            <input
              type="datetime-local"
              defaultValue={new Date(incident.occurredAt).toISOString().slice(0, 16)}
              onBlur={(e) => {
                if (e.target.value) {
                  onPatch({ occurredAt: new Date(`${e.target.value}Z`).toISOString() });
                }
              }}
              className="w-full rounded-xl border border-blue-200 px-2.5 py-1.5 text-xs tabular-nums focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Detected At (UTC)
            </label>
            <input
              type="datetime-local"
              defaultValue={new Date(incident.detectedAt).toISOString().slice(0, 16)}
              onBlur={(e) => {
                if (e.target.value) {
                  onPatch({ detectedAt: new Date(`${e.target.value}Z`).toISOString() });
                }
              }}
              className="w-full rounded-xl border border-blue-200 px-2.5 py-1.5 text-xs tabular-nums focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Resolved At (UTC)
            </label>
            <input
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
              className="w-full rounded-xl border border-blue-200 px-2.5 py-1.5 text-xs tabular-nums focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Affected Services (comma-separated)
            </label>
            <input
              type="text"
              value={servicesInput}
              onChange={(e) => {
                setServicesInput(e.target.value);
                schedulePatch({ affectedServices: e.target.value });
              }}
              placeholder="core-transit-gateway, postgres-primary, cloud-vpc-east"
              className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Detection Method
            </label>
            <input
              type="text"
              value={detectionMethod}
              onChange={(e) => {
                setDetectionMethod(e.target.value);
                schedulePatch({ detectionMethod: e.target.value });
              }}
              placeholder="Synthetic probe, CloudWatch alert, customer report..."
              className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Customer &amp; Business Impact
          </label>
          <textarea
            rows={3}
            value={userImpact}
            onChange={(e) => {
              setUserImpact(e.target.value);
              schedulePatch({ userImpact: e.target.value });
            }}
            placeholder="Describe affected user cohorts, error counts, SLA breaches, and support volume..."
            className="w-full rounded-xl border border-blue-200 p-3 text-sm leading-relaxed focus:border-blue-600 focus:outline-none"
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

      {/* 3. Root Cause Analysis (RCA) & 5-Whys */}
      <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs space-y-4">
        {renderSectionHeader(
          "RCA",
          "3. Root Cause Analysis (RCA) & 5-Whys Breakdown",
          "Identify proximate triggers, systemic contributing factors, and deeper causal chain."
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Root Cause Category
            </label>
            <select
              value={rootCauseCategory}
              onChange={(e) => {
                setRootCauseCategory(e.target.value);
                onPatch({ rootCauseCategory: e.target.value });
              }}
              className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              {ROOT_CAUSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Primary Root Cause
            </label>
            <textarea
              rows={2}
              value={primaryRootCause}
              onChange={(e) => {
                setPrimaryRootCause(e.target.value);
                schedulePatch({ primaryRootCause: e.target.value });
              }}
              placeholder="State the core technical or systemic root cause..."
              className="w-full rounded-xl border border-blue-200 p-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Contributing Factors
          </label>
          <textarea
            rows={3}
            value={contributingFactors}
            onChange={(e) => {
              setContributingFactors(e.target.value);
              schedulePatch({ contributingFactors: e.target.value });
            }}
            placeholder="- Missing alert thresholds&#10;- Failover route drift..."
            className="w-full rounded-xl border border-blue-200 p-3 text-sm leading-relaxed focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-blue-700">
              5-Whys Causal Chain
            </label>
            <button
              type="button"
              onClick={addWhyStep}
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50"
            >
              <Plus className="h-3 w-3" />
              Add Why
            </button>
          </div>

          {fiveWhys.length === 0 ? (
            <div className="rounded-xl border border-dashed border-blue-200 p-4 text-center text-xs text-slate-400">
              No 5-Whys steps yet. Click &ldquo;Add Why&rdquo; to trace causal depth.
            </div>
          ) : (
            <div className="space-y-2.5">
              {fiveWhys.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-blue-100 bg-blue-50/40 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                        {item.level}
                      </span>
                      <input
                        type="text"
                        value={item.question}
                        onChange={(e) => updateWhy(idx, "question", e.target.value)}
                        placeholder={`Why #${item.level} question...`}
                        className="w-full rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeWhyStep(idx)}
                      aria-label={`Remove Why ${item.level}`}
                      className="rounded p-1 text-slate-400 hover:bg-blue-100 hover:text-blue-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={item.answer}
                    onChange={(e) => updateWhy(idx, "answer", e.target.value)}
                    placeholder="Answer with observed evidence..."
                    className="w-full rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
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

      {/* 4. Retrospective Sections */}
      <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs space-y-4">
        {renderSectionHeader(
          "RETRO",
          "4. Blameless Retrospective",
          "Capture operational strengths, friction points, and near-miss luck."
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 space-y-1.5">
            <label className="block text-xs font-semibold text-emerald-900">
              What Went Well
            </label>
            <textarea
              rows={4}
              value={wentWell}
              onChange={(e) => {
                setWentWell(e.target.value);
                schedulePatch({ wentWell: e.target.value });
              }}
              placeholder="Fast detection, effective runbooks, clear comms..."
              className="w-full rounded-lg border border-emerald-200 bg-white p-2.5 text-xs leading-relaxed text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3 space-y-1.5">
            <label className="block text-xs font-semibold text-blue-950">
              What Could Be Improved
            </label>
            <textarea
              rows={4}
              value={couldBeImproved}
              onChange={(e) => {
                setCouldBeImproved(e.target.value);
                schedulePatch({ couldBeImproved: e.target.value });
              }}
              placeholder="Slow diagnostics, missing isolation, noisy alerts..."
              className="w-full rounded-lg border border-blue-200 bg-white p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-3 space-y-1.5">
            <label className="block text-xs font-semibold text-sky-950">
              Where We Got Lucky
            </label>
            <textarea
              rows={4}
              value={gotLucky}
              onChange={(e) => {
                setGotLucky(e.target.value);
                schedulePatch({ gotLucky: e.target.value });
              }}
              placeholder="Off-peak traffic, manual intervention available..."
              className="w-full rounded-lg border border-sky-200 bg-white p-2.5 text-xs leading-relaxed text-slate-800 focus:border-sky-500 focus:outline-none"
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
