export interface DurationMetrics {
  mttdMinutes: number | null;
  mttrMinutes: number | null;
  totalDurationMinutes: number | null;
}

export function computeIncidentMetrics(
  occurredAt: Date | string,
  detectedAt: Date | string,
  resolvedAt?: Date | string | null
): DurationMetrics {
  const occurred = new Date(occurredAt).getTime();
  const detected = new Date(detectedAt).getTime();
  const resolved = resolvedAt ? new Date(resolvedAt).getTime() : null;

  const mttdMinutes =
    Number.isFinite(occurred) && Number.isFinite(detected)
      ? Math.max(0, Math.round((detected - occurred) / 60000))
      : null;

  const mttrMinutes =
    resolved !== null && Number.isFinite(detected) && Number.isFinite(resolved)
      ? Math.max(0, Math.round((resolved - detected) / 60000))
      : null;

  const totalDurationMinutes =
    resolved !== null && Number.isFinite(occurred) && Number.isFinite(resolved)
      ? Math.max(0, Math.round((resolved - occurred) / 60000))
      : null;

  return { mttdMinutes, mttrMinutes, totalDurationMinutes };
}

export function formatMinutes(minutes: number | null): string {
  if (minutes === null) return "Ongoing";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours}h` : `${hours}h ${rem}m`;
}

export type DueHealth = "VERIFIED" | "OVERDUE" | "DUE_SOON" | "ON_TRACK";

export function getActionDueHealth(
  dueDate: Date | string,
  status: string,
  now: Date = new Date()
): { health: DueHealth; diffDays: number } {
  if (status === "VERIFIED") {
    return { health: "VERIFIED", diffDays: 0 };
  }
  const due = new Date(dueDate).getTime();
  const diffMs = due - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) {
    return { health: "OVERDUE", diffDays };
  }
  if (diffMs <= 48 * 60 * 60 * 1000) {
    return { health: "DUE_SOON", diffDays };
  }
  return { health: "ON_TRACK", diffDays };
}
