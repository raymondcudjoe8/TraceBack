import React from "react";
import clsx from "clsx";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { getActionDueHealth } from "@/lib/metrics";
import { statusLabel } from "@/lib/types";

export function SeverityBadge({ severity }: { severity: string }) {
  const styles: Record<string, string> = {
    "SEV-1": "bg-blue-800 text-white border-blue-900 shadow-xs",
    "SEV-2": "bg-blue-100 text-blue-900 border-blue-300",
    "SEV-3": "bg-sky-50 text-sky-800 border-sky-200",
    "SEV-4": "bg-white text-slate-700 border-blue-200",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold tracking-tight",
        styles[severity] ?? "bg-white text-slate-700 border-blue-200"
      )}
    >
      {severity === "SEV-1" && <ShieldAlert className="h-3 w-3" />}
      {severity}
    </span>
  );
}

export function PirStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    DRAFT: "bg-white text-blue-800 border-blue-200",
    IN_REVIEW: "bg-blue-50 text-blue-700 border-blue-300",
    FINALIZED: "bg-emerald-50 text-emerald-700 border-emerald-300",
  };
  const dots: Record<string, string> = {
    DRAFT: "bg-blue-300",
    IN_REVIEW: "bg-blue-600",
    FINALIZED: "bg-emerald-600",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        styles[status] ?? "bg-white text-blue-800 border-blue-200"
      )}
    >
      <span
        className={clsx(
          "h-1.5 w-1.5 rounded-full",
          dots[status] ?? "bg-blue-400"
        )}
      />
      {statusLabel(status)}
    </span>
  );
}

export function TeamStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ASSIGNED: "bg-white text-blue-800 border-blue-200",
    IN_PROGRESS: "bg-sky-50 text-sky-800 border-sky-200",
    SUBMITTED: "bg-blue-600 text-white border-blue-700",
    APPROVED: "bg-emerald-600 text-white border-emerald-700",
    REVISION_REQUESTED:
      "bg-white text-blue-900 border-2 border-blue-700 font-bold",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        styles[status] ?? "bg-white text-blue-800 border-blue-200"
      )}
    >
      {status === "SUBMITTED" && <Send className="h-2.5 w-2.5" />}
      {status === "APPROVED" && <ShieldCheck className="h-3 w-3" />}
      {status === "REVISION_REQUESTED" && (
        <AlertTriangle className="h-3 w-3 text-blue-700" />
      )}
      {statusLabel(status)}
    </span>
  );
}

export function ActionStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    OPEN: "bg-white text-blue-800 border-blue-200",
    IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
    BLOCKED: "bg-blue-900 text-white border-blue-900",
    VERIFIED: "bg-emerald-50 text-emerald-700 border-emerald-300",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
        styles[status] ?? "bg-white text-blue-800 border-blue-200"
      )}
    >
      {status === "VERIFIED" && <CheckCircle2 className="h-3 w-3" />}
      {statusLabel(status)}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    P0: "bg-blue-800 text-white border-blue-900",
    P1: "bg-blue-100 text-blue-800 border-blue-200",
    P2: "bg-sky-50 text-sky-700 border-sky-200",
    P3: "bg-white text-slate-600 border-blue-200",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold",
        styles[priority] ?? "bg-white text-slate-700 border-blue-200"
      )}
    >
      {priority}
    </span>
  );
}

export function DueHealthIndicator({
  dueDate,
  status,
}: {
  dueDate: Date | string;
  status: string;
}) {
  const { health, diffDays } = getActionDueHealth(dueDate, status);
  const formatted = new Date(dueDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  if (health === "VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Verified
      </span>
    );
  }
  if (health === "OVERDUE") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-blue-900 px-2 py-0.5 text-xs font-semibold text-white">
        <AlertTriangle className="h-3 w-3" />
        Overdue ({Math.abs(diffDays)}d) · {formatted}
      </span>
    );
  }
  if (health === "DUE_SOON") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-800 border border-blue-300">
        <Clock className="h-3 w-3" />
        Due soon · {formatted}
      </span>
    );
  }
  return (
    <span className="tabular-nums text-xs text-slate-600">{formatted}</span>
  );
}
