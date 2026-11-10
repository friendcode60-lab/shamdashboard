/** Local calendar day key, e.g. "2026-11-09". */
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Consecutive coding days ending today. If today has no activity yet, the streak
 * still counts back from yesterday (it is not broken until a full day is missed).
 */
export function computeStreak(activeDays: string[], today: Date): number {
  const set = new Set(activeDays);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!set.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (set.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Hours (with fractions) left until local midnight. */
export function hoursLeftToday(now: Date): number {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return (midnight.getTime() - now.getTime()) / 3_600_000;
}

export const STREAK_WARNING_HOURS = 4;

/**
 * Warn when today has no coding activity yet and 4 hours or less remain before midnight.
 * Returns the ms left in the day, or null when no warning is needed.
 */
export function streakWarning(activeDays: string[], now: Date): number | null {
  if (activeDays.includes(dayKey(now))) return null;
  const hours = hoursLeftToday(now);
  return hours <= STREAK_WARNING_HOURS ? Math.round(hours * 3_600_000) : null;
}

/** Record today as active. History is kept forever (no cap), so old streaks are never trimmed. */
export function addActiveDay(activeDays: string[], today: Date): string[] {
  const k = dayKey(today);
  return activeDays.includes(k) ? activeDays : [...activeDays, k];
}
