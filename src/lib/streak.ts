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

export function addActiveDay(activeDays: string[], today: Date): string[] {
  const k = dayKey(today);
  return activeDays.includes(k) ? activeDays : [...activeDays, k].slice(-400);
}
