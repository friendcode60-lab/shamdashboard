import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { usePersistentState } from "./storage";
import { recordWav } from "./record-wav";

/* ---------------- Indian English voice (browser speech synthesis) ---------------- */

export interface VoiceLike {
  name: string;
  lang: string;
  voiceURI: string;
}

/** Saved choice first, then any en-IN voice (female voices first), then any English voice. */
export function pickIndianVoice<T extends VoiceLike>(voices: T[], preferredURI?: string | null): T | null {
  if (preferredURI) {
    const saved = voices.find((v) => v.voiceURI === preferredURI);
    if (saved) return saved;
  }
  const lang = (v: VoiceLike) => v.lang.toLowerCase().replace("_", "-");
  const indian = voices.filter((v) => lang(v) === "en-in" || /india/i.test(v.name));
  const female = indian.find((v) => /female|heera|veena|neerja|swara|isha|priya|google/i.test(v.name));
  return female ?? indian[0] ?? voices.find((v) => lang(v).startsWith("en")) ?? null;
}

export function isIndianVoice(v: VoiceLike) {
  return v.lang.toLowerCase().replace("_", "-") === "en-in" || /india/i.test(v.name);
}

/** Long text is split into sentences: Chrome cuts off single utterances after ~15 seconds. */
export function splitForSpeech(text: string, max = 220): string[] {
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]*/g) ?? [];
  const out: string[] = [];
  let cur = "";
  for (const s of sentences.map((x) => x.trim()).filter(Boolean)) {
    if ((cur + " " + s).trim().length > max && cur) {
      out.push(cur);
      cur = s;
    } else cur = (cur + " " + s).trim();
  }
  if (cur) out.push(cur);
  return out;
}

export interface VoiceSettings {
  voiceURI: string | null;
  rate: number;
  autoSpeak: boolean;
}
const DEFAULT_VOICE: VoiceSettings = { voiceURI: null, rate: 0.95, autoSpeak: true };

export function useSpeaker() {
  const [settings, setSettings] = usePersistentState<VoiceSettings>("voice-settings", DEFAULT_VOICE);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);
  const token = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    setSupported(true);
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, []);

  const voice = pickIndianVoice(voices, settings.voiceURI);

  const stop = useCallback(() => {
    token.current++;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string, opts?: { rate?: number }) => {
      if (!supported) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const my = ++token.current;
      const parts = splitForSpeech(text);
      if (parts.length === 0) return;
      setSpeaking(true);
      parts.forEach((part, i) => {
        const u = new SpeechSynthesisUtterance(part);
        u.lang = voice?.lang ?? "en-IN";
        if (voice) u.voice = voice;
        u.rate = opts?.rate ?? settings.rate;
        u.pitch = 1;
        if (i === parts.length - 1) {
          u.onend = () => my === token.current && setSpeaking(false);
          u.onerror = () => my === token.current && setSpeaking(false);
        }
        synth.speak(u);
      });
    },
    [supported, voice, settings.rate],
  );

  return { supported, voices, voice, settings, setSettings, speak, stop, speaking };
}

/* ---------------- Spoken answers (record → Lovable AI transcription) ---------------- */

export async function transcribeRecording(file: File, signal?: AbortSignal): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in to use voice answers.");
  const form = new FormData();
  form.append("file", file, file.name);
  const res = await fetch("/api/transcribe", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
    ...(signal ? { signal } : {}),
  });
  const body = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!res.ok) throw new Error(body.error ?? "Voice answers are unavailable right now.");
  return (body.text ?? "").trim();
}

export type RecorderState = "idle" | "recording" | "transcribing";
export const MAX_RECORDING_SECONDS = 300;

/** Mic button logic: record, then hand the transcript to `onText`. */
export function useVoiceAnswer(onText: (text: string) => void) {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Awaited<ReturnType<typeof recordWav>> | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const abort = useRef<AbortController | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  const clearTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  const stop = useCallback(async () => {
    const r = rec.current;
    if (!r) return;
    rec.current = null;
    clearTimer();
    setState("transcribing");
    try {
      const file = await r.stop();
      abort.current = new AbortController();
      const text = await transcribeRecording(file, abort.current.signal);
      if (!text) setError("I couldn't hear any words. Try again a little closer to the mic.");
      else onTextRef.current(text);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally {
      abort.current = null;
      setState("idle");
    }
  }, []);

  const start = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser can't use the microphone.");
      return;
    }
    try {
      rec.current = await recordWav();
      setSeconds(0);
      setState("recording");
      timer.current = setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= MAX_RECORDING_SECONDS) void stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      setError("Microphone permission was blocked. Allow it in the browser's address bar and try again.");
    }
  }, [stop]);

  const cancel = useCallback(() => {
    rec.current?.cancel();
    rec.current = null;
    abort.current?.abort();
    clearTimer();
    setState("idle");
  }, []);

  useEffect(() => () => {
    rec.current?.cancel();
    abort.current?.abort();
    clearTimer();
  }, []);

  return { state, seconds, error, start, stop, cancel, clearError: () => setError(null) };
}
