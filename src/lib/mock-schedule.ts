/** Scheduled mock interview rules (pure, shared with tests). */

export interface MockEntry {
  id: string;
  topic: string;
  /** Scheduled start, epoch ms. */
  at: number;
  done: boolean;
  createdAt: number;
}

export const MAX_TOPIC_CHARS = 120;

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  started: boolean;
}

export function countdown(at: number, now: number): Countdown {
  const diff = Math.max(0, at - now);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
    started: at <= now,
  };
}

/** Returns a message to show, or null when the form is valid. */
export function validateMock(topic: string, at: number | null, now: number): string | null {
  const t = topic.trim();
  if (!t) return "Enter a mock topic.";
  if (t.length > MAX_TOPIC_CHARS) return `Keep the topic under ${MAX_TOPIC_CHARS} characters.`;
  if (at == null || !Number.isFinite(at)) return "Pick a date and time.";
  if (at <= now) return "Pick a date and time in the future.";
  return null;
}

/** Adds or replaces an entry, keeping the list in date order. */
export function upsertMock(list: MockEntry[], entry: MockEntry): MockEntry[] {
  return [...list.filter((m) => m.id !== entry.id), entry].sort((a, b) => a.at - b.at);
}

/** The soonest mock that hasn't started or been marked done. */
export function nextMock(list: MockEntry[], now: number): MockEntry | null {
  return list.filter((m) => !m.done && m.at > now).sort((a, b) => a.at - b.at)[0] ?? null;
}

/** Value for an <input type="datetime-local"> in the browser's own time zone. */
export function toLocalInput(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function fromLocalInput(value: string): number | null {
  if (!value) return null;
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? t : null;
}
