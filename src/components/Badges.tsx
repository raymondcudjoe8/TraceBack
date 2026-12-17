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
    "SEV-1": "bg-danger text-white border-danger",
    "SEV-2": "bg-accent-soft text-accent-hover border-line-strong",
    "SEV-3": "bg-surface-subtle text-ink border-line",
    "SEV-4": "bg-surface text-ink-muted border-line",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-semibold tabular-nums",
        styles[severity] ?? "bg-surface text-ink-muted border-line"
      )}
    >
      {severity === "SEV-1" && (
        <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
      {severity}
    </span>
  );
}

export function PirStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    DRAFT: "bg-surface text-ink-muted border-line",
    IN_REVIEW: "bg-accent-soft text-accent-hover border-line-strong",
    FINALIZED: "bg-success-soft text-success border-success",
  };
  const dots: Record<string, string> = {
    DRAFT: "bg-line-strong",
    IN_REVIEW: "bg-accent",
    FINALIZED: "bg-success",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        styles[status] ?? "bg-surface text-ink-muted border-line"
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          "h-1.5 w-1.5 rounded-full",
          dots[status] ?? "bg-line-strong"
        )}
      />
      {statusLabel(status)}
    </span>
  );
}

export function TeamStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ASSIGNED: "bg-surface text-ink-muted border-line",
    IN_PROGRESS: "bg-surface-subtle text-ink border-line-strong",
    SUBMITTED: "bg-accent text-white border-accent",
    APPROVED: "bg-success text-white border-success",
    REVISION_REQUESTED: "bg-danger text-white border-danger",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        styles[status] ?? "bg-surface text-ink-muted border-line"
      )}
    >
      {status === "SUBMITTED" && (
        <Send className="h-3 w-3" strokeWidth={1.75} />
      )}
      {status === "APPROVED" && (
        <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
      {status === "REVISION_REQUESTED" && (
        <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
      {statusLabel(status)}
    </span>
  );
}

export function ActionStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    OPEN: "bg-surface text-ink-muted border-line",
    IN_PROGRESS: "bg-accent-soft text-accent-hover border-line-strong",
    BLOCKED: "bg-danger text-white border-danger",
    VERIFIED: "bg-success-soft text-success border-success",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-semibold",
        styles[status] ?? "bg-surface text-ink-muted border-line"
      )}
    >
      {status === "VERIFIED" && (
        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
      {statusLabel(status)}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    P0: "bg-danger text-white border-danger",
    P1: "bg-accent-soft text-accent-hover border-line-strong",
    P2: "bg-surface-subtle text-ink border-line",
    P3: "bg-surface text-ink-muted border-line",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-xs font-semibold tabular-nums",
        styles[priority] ?? "bg-surface text-ink-muted border-line"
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
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
        Verified
      </span>
    );
  }
  if (health === "OVERDUE") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-sm bg-danger px-2 py-0.5 text-xs font-semibold text-white tabular-nums">
        <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
        Overdue {Math.abs(diffDays)}d ({formatted})
      </span>
    );
  }
  if (health === "DUE_SOON") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-sm border border-line-strong bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-hover tabular-nums">
        <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
        Due {formatted}
      </span>
    );
  }
  return (
    <span className="tabular-nums text-xs text-ink-muted">{formatted}</span>
  );
}
