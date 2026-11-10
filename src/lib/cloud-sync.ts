import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { onLocalWrite, readAllLocal, readLocalEntry, writeLocal } from "./storage";
import { mergeEntry, type SyncEntry } from "./sync-merge";

/* ---------- tiny shared store for auth user + sync status ---------- */

export type SyncState = "signed-out" | "syncing" | "synced" | "error";
interface Snapshot {
  user: User | null;
  ready: boolean;
  state: SyncState;
  lastSynced: number | null;
}

let snap: Snapshot = { user: null, ready: false, state: "signed-out", lastSynced: null };
const listeners = new Set<() => void>();
function set(patch: Partial<Snapshot>) {
  snap = { ...snap, ...patch };
  listeners.forEach((l) => l());
}

export function useCloud() {
  const [s, setS] = useState(snap);
  useEffect(() => {
    const l = () => setS(snap);
    listeners.add(l);
    l();
    return () => {
      listeners.delete(l);
    };
  }, []);
  return s;
}

/* ---------- sync ---------- */

type Row = { key: string; value: unknown; updated_at: number };

async function fullSync(userId: string) {
  set({ state: "syncing" });
  const { data, error } = await supabase.from("user_data").select("key, value, updated_at");
  if (error) {
    console.error("Cloud sync (download) failed", error);
    set({ state: "error" });
    return;
  }
  const remote: Record<string, SyncEntry> = {};
  for (const r of (data ?? []) as Row[]) remote[r.key] = { value: r.value, ts: Number(r.updated_at) };
  const local = readAllLocal();

  const uploads: { user_id: string; key: string; value: never; updated_at: number }[] = [];
  for (const key of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const out = mergeEntry(key, local[key], remote[key]);
    if (!out) continue;
    if (out.toLocal) writeLocal(key, out.value, { fromSync: true, ts: out.ts });
    if (out.toCloud) uploads.push({ user_id: userId, key, value: out.value as never, updated_at: out.ts });
  }

  if (uploads.length) {
    const { error: upErr } = await supabase.from("user_data").upsert(uploads);
    if (upErr) {
      console.error("Cloud sync (upload) failed", upErr);
      set({ state: "error" });
      return;
    }
  }
  set({ state: "synced", lastSynced: Date.now() });
}

async function pushKey(userId: string, key: string) {
  const entry = readLocalEntry(key);
  if (!entry) return;
  // Streak days must merge with other devices, so go through the full merge for them.
  if (key === "activity-days") return fullSync(userId);
  set({ state: "syncing" });
  const { error } = await supabase
    .from("user_data")
    .upsert({ user_id: userId, key, value: entry.value as never, updated_at: entry.ts });
  if (error) {
    console.error("Cloud sync failed", error);
    set({ state: "error" });
  } else set({ state: "synced", lastSynced: Date.now() });
}

let currentUserId: string | null = null;

/** Run a full sync now (the "Sync now" button). */
export function syncNow() {
  if (currentUserId) void fullSync(currentUserId);
}

/** Mount once: keeps this browser and the online copy in step while signed in. */
export function CloudSync() {
  useEffect(() => {
    const timers = new Map<string, ReturnType<typeof setTimeout>>();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      const id = user?.id ?? null;
      set({ user, ready: true, ...(id ? {} : { state: "signed-out" as const, lastSynced: null }) });
      if (id && id !== currentUserId) {
        currentUserId = id;
        // Defer: Supabase calls inside this callback can deadlock.
        setTimeout(() => void fullSync(id), 0);
      }
      if (!id) currentUserId = null;
    });

    const off = onLocalWrite((key, fromSync) => {
      if (fromSync || !currentUserId) return;
      const uid = currentUserId;
      clearTimeout(timers.get(key));
      timers.set(key, setTimeout(() => void pushKey(uid, key), 800));
    });

    // Pick up changes made on another device when coming back to this tab.
    const onVisible = () => {
      if (document.visibilityState === "visible" && currentUserId) void fullSync(currentUserId);
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      sub.subscription.unsubscribe();
      off();
      document.removeEventListener("visibilitychange", onVisible);
      timers.forEach(clearTimeout);
    };
  }, []);
  return null;
}
