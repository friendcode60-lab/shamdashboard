import { useCallback, useEffect, useRef, useState } from "react";

const PREFIX = "devpulse:";
const META_KEY = "devpulse-sync:meta"; // per-key "last changed" times, not itself synced
const EVENT = "devpulse-storage";
const WRITE_EVENT = "devpulse-write";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function readMeta(): Record<string, number> {
  try {
    return JSON.parse(window.localStorage.getItem(META_KEY) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}

/** Every saved key (without prefix) with its value and last-changed time. */
export function readAllLocal(): Record<string, { value: unknown; ts: number }> {
  const meta = readMeta();
  const out: Record<string, { value: unknown; ts: number }> = {};
  for (let i = 0; i < window.localStorage.length; i++) {
    const full = window.localStorage.key(i);
    if (!full?.startsWith(PREFIX)) continue;
    const key = full.slice(PREFIX.length);
    try {
      out[key] = { value: JSON.parse(window.localStorage.getItem(full) ?? "null"), ts: meta[key] ?? 0 };
    } catch {
      /* skip unreadable entry */
    }
  }
  return out;
}

export function readLocalEntry(key: string): { value: unknown; ts: number } | undefined {
  const raw = window.localStorage.getItem(PREFIX + key);
  if (raw == null) return undefined;
  try {
    return { value: JSON.parse(raw), ts: readMeta()[key] ?? 0 };
  } catch {
    return undefined;
  }
}

/**
 * Save one value and notify every hook using that key.
 * `fromSync` writes come from the online copy and keep its timestamp; they are not pushed back.
 */
export function writeLocal(key: string, value: unknown, opts?: { fromSync?: boolean; ts?: number }) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    const meta = readMeta();
    meta[key] = opts?.ts ?? Date.now();
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    return; /* storage full or unavailable */
  }
  queueMicrotask(() => {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { key } }));
    window.dispatchEvent(new CustomEvent(WRITE_EVENT, { detail: { key, fromSync: !!opts?.fromSync } }));
  });
}

/** Listen for local edits (used by the online sync). Returns an unsubscribe function. */
export function onLocalWrite(cb: (key: string, fromSync: boolean) => void) {
  const handler = (e: Event) => {
    const d = (e as CustomEvent<{ key: string; fromSync: boolean }>).detail;
    if (d) cb(d.key, d.fromSync);
  };
  window.addEventListener(WRITE_EVENT, handler);
  return () => window.removeEventListener(WRITE_EVENT, handler);
}

/**
 * localStorage-backed state. Renders `initial` on the server and the first client
 * render, then loads the saved value after hydration (avoids hydration mismatch).
 * Instances sharing a key stay in sync within the tab.
 */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  const initialRef = useRef(initial);

  useEffect(() => {
    setValue(read(key, initialRef.current));
    setLoaded(true);
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<{ key: string }>).detail;
      if (detail?.key === key) setValue(read(key, initialRef.current));
    };
    window.addEventListener(EVENT, onSync);
    return () => window.removeEventListener(EVENT, onSync);
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        writeLocal(key, resolved);
        return resolved;
      });
    },
    [key],
  );

  return [value, update, loaded] as const;
}

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
