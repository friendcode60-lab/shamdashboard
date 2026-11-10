/** How the browser copy and the online copy of one saved item are combined. */
export interface SyncEntry {
  value: unknown;
  /** Epoch ms of the last change. */
  ts: number;
}

export interface MergeOutcome {
  value: unknown;
  ts: number;
  /** Write the result into this browser. */
  toLocal: boolean;
  /** Save the result online. */
  toCloud: boolean;
}

/** Keys whose values are merged instead of "newest wins", so nothing is ever lost. */
export const UNION_KEYS = new Set(["activity-days"]);

function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Streak days are combined from both copies (a day coded on any device counts).
 * Everything else: the most recently changed copy wins.
 */
export function mergeEntry(key: string, local?: SyncEntry, remote?: SyncEntry): MergeOutcome | null {
  if (!local && !remote) return null;
  if (local && !remote) return { ...local, toLocal: false, toCloud: true };
  if (!local && remote) return { ...remote, toLocal: true, toCloud: false };
  const l = local!;
  const r = remote!;

  if (UNION_KEYS.has(key) && Array.isArray(l.value) && Array.isArray(r.value)) {
    const merged = [...new Set([...(l.value as string[]), ...(r.value as string[])])].sort();
    const ts = Math.max(l.ts, r.ts);
    return { value: merged, ts, toLocal: !same(merged, l.value), toCloud: !same(merged, r.value) };
  }

  if (same(l.value, r.value)) return { ...r, toLocal: false, toCloud: false };
  if (l.ts > r.ts) return { ...l, toLocal: false, toCloud: true };
  return { ...r, toLocal: true, toCloud: false };
}
