export type IncidentStatus = "DRAFT" | "IN_REVIEW" | "FINALIZED";
export type Severity = "SEV-1" | "SEV-2" | "SEV-3" | "SEV-4";
export type TemplateType = "STANDARD" | "DEPLOYMENT" | "INFRASTRUCTURE";
export type TimelineEventType =
  | "ALERT"
  | "STATUS_CHANGE"
  | "ACTION"
  | "NOTE"
  | "COMMUNICATION"
  | "MITIGATION";
export type ReviewSectionKey = "SUMMARY" | "IMPACT" | "RCA" | "RETRO";
export type ActionPriority = "P0" | "P1" | "P2" | "P3";
export type ActionStatus = "OPEN" | "IN_PROGRESS" | "BLOCKED" | "VERIFIED";
export type SignOffTeam = "Engineering" | "Operations" | "Support";
export type SignOffStatus = "PENDING" | "APPROVED" | "CHANGES_REQUESTED";

export type OperationalTeam =
  | "Network"
  | "Database"
  | "Cloud Infrastructure"
  | "Engineering"
  | "Operations"
  | "Support";

export type TeamAssignmentStatus =
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "APPROVED"
  | "REVISION_REQUESTED";

export interface FiveWhyItem {
  level: number;
  question: string;
  answer: string;
}

export const SEVERITY_OPTIONS: Severity[] = ["SEV-1", "SEV-2", "SEV-3", "SEV-4"];

export const STATUS_OPTIONS: IncidentStatus[] = [
  "DRAFT",
  "IN_REVIEW",
  "FINALIZED",
];

export const ROOT_CAUSE_CATEGORIES = [
  "Networking",
  "Database",
  "Cloud Infrastructure",
  "Deployment",
  "Capacity",
  "Configuration",
  "Third-Party",
  "Security",
  "Other",
] as const;

export const OPERATIONAL_TEAMS: OperationalTeam[] = [
  "Network",
  "Database",
  "Cloud Infrastructure",
  "Engineering",
  "Operations",
  "Support",
];

export const SIGN_OFF_TEAMS: SignOffTeam[] = [
  "Engineering",
  "Operations",
  "Support",
];

export const ACTION_PRIORITIES: ActionPriority[] = ["P0", "P1", "P2", "P3"];
export const ACTION_STATUSES: ActionStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "BLOCKED",
  "VERIFIED",
];

export const TIMELINE_EVENT_TYPES: TimelineEventType[] = [
  "ALERT",
  "STATUS_CHANGE",
  "ACTION",
  "MITIGATION",
  "COMMUNICATION",
  "NOTE",
];

export function parseJsonArray<T>(raw: string | null | undefined, fallback: T[] = []): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function isIncidentManagerRole(role?: string | null): boolean {
  return role === "Incident Manager";
}

export function statusLabel(status: string): string {
  switch (status) {
    case "DRAFT":
      return "Draft";
    case "IN_REVIEW":
      return "Manager Review";
    case "FINALIZED":
      return "Finalized";
    case "OPEN":
      return "Open";
    case "IN_PROGRESS":
      return "In Progress";
    case "BLOCKED":
      return "Blocked";
    case "VERIFIED":
      return "Verified";
    case "ASSIGNED":
      return "Assigned";
    case "SUBMITTED":
      return "Submitted to IM";
    case "APPROVED":
      return "IM Approved";
    case "REVISION_REQUESTED":
      return "Revision Requested";
    default:
      return status;
  }
}
