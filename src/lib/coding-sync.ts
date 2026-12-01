import { dayKey } from "./streak";

/** Turn activity timestamps (epoch ms) into local day keys, newest days included once. */
export function activityDays(timestamps: number[]): string[] {
  return [...new Set(timestamps.map((t) => dayKey(new Date(t))))].sort();
}

/** Count of activity timestamps that fall on the same local day as `today`. */
export function countToday(timestamps: number[], today: Date): number {
  const k = dayKey(today);
  return timestamps.filter((t) => dayKey(new Date(t)) === k).length;
}

/** Usernames: trimmed, only letters, digits, - and _. */
export function cleanUsername(raw: string): string {
  return raw.trim().replace(/^@/, "").replace(/[^A-Za-z0-9_-]/g, "");
}
