import type { TimelineEventType } from "./types";

export interface ParsedTimelineEvent {
  timestamp: string; // ISO string
  eventType: TimelineEventType;
  source: string;
  description: string;
  authorName: string;
  rawLine: string;
}

function inferEventType(text: string, explicitTag?: string): TimelineEventType {
  const combined = `${explicitTag ?? ""} ${text}`.toLowerCase();
  if (
    combined.includes("[alert]") ||
    /\b(alert|paged|pagerduty|sev-[1-4]|alarm|threshold|triggered)\b/.test(combined)
  ) {
    return "ALERT";
  }
  if (
    combined.includes("[mitigation]") ||
    /\b(rollback|rolled back|mitigat|failover|scaled|restarted|disabled|reverted)\b/.test(
      combined
    )
  ) {
    return "MITIGATION";
  }
  if (
    combined.includes("[status]") ||
    combined.includes("[status_change]") ||
    /\b(resolved|mitigated|declared|escalated|incident commander|opened incident|closed)\b/.test(
      combined
    )
  ) {
    return "STATUS_CHANGE";
  }
  if (
    combined.includes("[comms]") ||
    combined.includes("[communication]") ||
    /\b(status page|customer|notified|email sent|announcement)\b/.test(combined)
  ) {
    return "COMMUNICATION";
  }
  if (
    combined.includes("[action]") ||
    /\b(deployed|applied|ran|executed|merged|updated config)\b/.test(combined)
  ) {
    return "ACTION";
  }
  return "NOTE";
}

function inferSource(text: string, explicitSource?: string): string {
  if (explicitSource) return explicitSource;
  const lower = text.toLowerCase();
  if (lower.includes("pagerduty")) return "PagerDuty";
  if (lower.includes("datadog")) return "Datadog";
  if (lower.includes("grafana")) return "Grafana";
  if (lower.includes("prometheus") || lower.includes("alertmanager")) {
    return "Prometheus";
  }
  if (lower.includes("argocd")) return "ArgoCD";
  if (lower.includes("github")) return "GitHub Actions";
  if (lower.includes("status page")) return "Status Page";
  if (lower.includes("slack") || /@[a-z0-9_.-]+/i.test(text)) return "Slack Import";
  return "Bulk Import";
}

function parseTimeOnDate(
  timeStr: string,
  baseDate: Date
): Date | null {
  const match = timeStr.match(
    /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i
  );
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = match[3] ? Number(match[3]) : 0;
  const meridiem = match[4]?.toUpperCase();

  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;

  if (hours > 23 || minutes > 59 || seconds > 59) return null;

  const dt = new Date(baseDate);
  dt.setUTCHours(hours, minutes, seconds, 0);
  return dt;
}

/**
 * Parses raw chat transcripts (Slack/Teams), alert dumps, or timestamped responder notes
 * into structured timeline event candidates.
 */
export function parseBulkTimelineInput(
  rawText: string,
  referenceDate: Date | string = new Date(),
  defaultAuthor = "Responder"
): ParsedTimelineEvent[] {
  const baseDate = new Date(referenceDate);
  const safeBaseDate = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;

  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const results: ParsedTimelineEvent[] = [];
  let lastTimestamp = new Date(safeBaseDate);

  for (const line of lines) {
    let working = line;
    let parsedDate: Date | null = null;
    let explicitTag: string | undefined;
    let explicitSource: string | undefined;
    let authorName = defaultAuthor;

    // 1. Match ISO-8601 prefix: 2026-11-18T14:17:00Z or 2026-11-18 14:17:00
    const isoMatch = working.match(
      /^\[?(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)\]?(?:\s*(?:UTC|GMT))?\s*[-–|]?\s*(.*)$/i
    );
    if (isoMatch) {
      const candidateStr = isoMatch[1].includes("T")
        ? isoMatch[1]
        : `${isoMatch[1].replace(" ", "T")}Z`;
      const d = new Date(candidateStr);
      if (!Number.isNaN(d.getTime())) {
        parsedDate = d;
        working = isoMatch[2].trim();
      }
    }

    // 2. Match HH:MM(:SS) (AM/PM) prefix if no ISO date matched
    if (!parsedDate) {
      const timeMatch = working.match(
        /^\[?(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)\]?(?:\s*(?:UTC|GMT))?\s*[-–|]?\s*(.*)$/i
      );
      if (timeMatch) {
        const d = parseTimeOnDate(timeMatch[1], safeBaseDate);
        if (d) {
          parsedDate = d;
          working = timeMatch[2].trim();
        }
      }
    }

    if (!parsedDate) {
      // Increment by 1 minute from previous event to preserve chronological order
      parsedDate = new Date(lastTimestamp.getTime() + 60 * 1000);
    }
    lastTimestamp = parsedDate;

    // 3. Extract leading bracketed tags like [ALERT] or [Datadog]
    for (let i = 0; i < 2; i++) {
      const bracketMatch = working.match(/^\[([^\]]+)\]\s*(.*)$/);
      if (!bracketMatch) break;
      const token = bracketMatch[1].trim();
      if (
        /^(alert|status|status_change|mitigation|action|note|comms|communication)$/i.test(
          token
        )
      ) {
        explicitTag = `[${token}]`;
      } else {
        explicitSource = token;
      }
      working = bracketMatch[2].trim();
    }

    // 4. Extract parenthetical source e.g. (PagerDuty)
    const parenSource = working.match(/^\(([^)]+)\)\s*(.*)$/);
    if (parenSource && !explicitSource) {
      explicitSource = parenSource[1].trim();
      working = parenSource[2].trim();
    }

    // 5. Extract @username: or "First Last:" author prefix
    const authorMatch = working.match(
      /^(@?[A-Za-z0-9_.-]+(?:\s+[A-Za-z0-9_.-]+)?):\s+(.+)$/
    );
    if (
      authorMatch &&
      !/^(alert|error|sev-[1-4]|http|https|note|update)$/i.test(authorMatch[1])
    ) {
      authorName = authorMatch[1].replace(/^@/, "").trim();
      working = authorMatch[2].trim();
    }

    if (!working) continue;

    results.push({
      timestamp: parsedDate.toISOString(),
      eventType: inferEventType(working, explicitTag),
      source: inferSource(line, explicitSource),
      description: working,
      authorName,
      rawLine: line,
    });
  }

  return results;
}
