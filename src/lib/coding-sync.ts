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

/** Usernames: accepts a profile link (github.com/x, leetcode.com/u/x) or a bare name; keeps letters, digits, - and _. */
export function cleanUsername(raw: string): string {
  let s = raw.trim().replace(/^@/, "");
  if (/[/.]/.test(s)) {
    const parts = s.replace(/^https?:\/\//i, "").split(/[/?#]/).filter(Boolean);
    const host = parts[0]?.includes(".") ? parts.shift() : undefined;
    if (host && /leetcode/i.test(host) && (parts[0] === "u" || parts[0] === "profile")) parts.shift();
    s = parts[0] ?? "";
  }
  return s.replace(/[^A-Za-z0-9_-]/g, "");
}
