import type { FiveWhyItem } from "@/lib/types";
import type { TeamUser } from "@/components/UserContext";

export interface CommentRecord {
  id: string;
  incidentId: string;
  authorId: string;
  author: TeamUser;
  targetType: "SECTION" | "TIMELINE_EVENT" | string;
  targetSection: string | null;
  timelineEventId: string | null;
  body: string;
  resolved: boolean;
  resolvedById: string | null;
  resolvedBy: TeamUser | null;
  createdAt: string;
}

export interface TimelineEventRecord {
  id: string;
  incidentId: string;
  timestamp: string;
  eventType: string;
  source: string;
  description: string;
  authorName: string;
  authorId: string | null;
  author: TeamUser | null;
  comments: CommentRecord[];
}

export interface TeamAssignmentRecord {
  id: string;
  incidentId: string;
  teamName: string;
  assigneeId: string | null;
  assignee: TeamUser | null;
  status: string;
  whatHappened: string;
  mitigationTaken: string;
  preventiveRecommendations: string;
  managerFeedback: string;
  submittedAt: string | null;
  reviewedAt: string | null;
}

export interface SignOffRecord {
  id: string;
  incidentId: string;
  userId: string;
  user: TeamUser;
  team: string;
  status: string;
  note: string;
  signedAt: string | null;
}

export interface ActionItemRecord {
  id: string;
  incidentId: string;
  title: string;
  description: string;
  sourceSection: string;
  ownerId: string | null;
  owner: TeamUser | null;
  priority: string;
  status: string;
  dueDate: string;
  verifiedAt: string | null;
  incident?: {
    id: string;
    incidentKey: string;
    title: string;
    severity: string;
    status: string;
  };
}

export interface IncidentDetail {
  id: string;
  incidentKey: string;
  title: string;
  status: string;
  severity: string;
  rootCauseCategory: string;
  affectedServices: string[];
  templateType: string;
  occurredAt: string;
  detectedAt: string;
  resolvedAt: string | null;
  executiveSummary: string;
  userImpact: string;
  detectionMethod: string;
  primaryRootCause: string;
  contributingFactors: string;
  fiveWhys: FiveWhyItem[];
  wentWell: string;
  couldBeImproved: string;
  gotLucky: string;
  leadId: string | null;
  lead: TeamUser | null;
  incidentManagerId: string | null;
  incidentManager: TeamUser | null;
  managerReviewNotes: string;
  submittedForReviewAt: string | null;
  finalizedAt: string | null;
  updatedAt: string;
  teamAssignments: TeamAssignmentRecord[];
  timelineEvents: TimelineEventRecord[];
  comments: CommentRecord[];
  signOffs: SignOffRecord[];
  actionItems: ActionItemRecord[];
}
