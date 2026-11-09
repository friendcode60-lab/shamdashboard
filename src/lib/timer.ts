export type TimerMode = "pomodoro" | "stopwatch";
export type PomodoroPhase = "work" | "break";

export const WORK_MS = 25 * 60 * 1000;
export const BREAK_MS = 5 * 60 * 1000;

export interface TimerState {
  mode: TimerMode;
  phase: PomodoroPhase;
  /** Elapsed ms banked before the current run started. */
  banked: number;
  /** Epoch ms when the current run started, or null when paused. */
  startedAt: number | null;
  completedPomodoros: number;
}

export const initialTimer: TimerState = {
  mode: "pomodoro",
  phase: "work",
  banked: 0,
  startedAt: null,
  completedPomodoros: 0,
};

export function phaseLength(phase: PomodoroPhase) {
  return phase === "work" ? WORK_MS : BREAK_MS;
}

export function elapsed(s: TimerState, now: number): number {
  return s.banked + (s.startedAt != null ? Math.max(0, now - s.startedAt) : 0);
}

/** Value to show: countdown for pomodoro, count-up for the stopwatch (no limit). */
export function displayMs(s: TimerState, now: number): number {
  const e = elapsed(s, now);
  return s.mode === "pomodoro" ? Math.max(0, phaseLength(s.phase) - e) : e;
}

export function start(s: TimerState, now: number): TimerState {
  return s.startedAt != null ? s : { ...s, startedAt: now };
}

export function pause(s: TimerState, now: number): TimerState {
  return s.startedAt == null ? s : { ...s, banked: elapsed(s, now), startedAt: null };
}

export function reset(s: TimerState): TimerState {
  return { ...s, banked: 0, startedAt: null, phase: s.mode === "pomodoro" ? s.phase : "work" };
}

export function switchMode(s: TimerState, mode: TimerMode): TimerState {
  return { ...s, mode, phase: "work", banked: 0, startedAt: null };
}

/**
 * Pomodoro: when a phase runs out, flip work <-> break and keep running.
 * Finishing a work phase counts one completed pomodoro. Stopwatch never rolls over.
 */
export function tick(s: TimerState, now: number): { state: TimerState; finished: PomodoroPhase | null } {
  if (s.mode !== "pomodoro" || s.startedAt == null) return { state: s, finished: null };
  const e = elapsed(s, now);
  const len = phaseLength(s.phase);
  if (e < len) return { state: s, finished: null };
  const finished = s.phase;
  const nextPhase: PomodoroPhase = finished === "work" ? "break" : "work";
  return {
    finished,
    state: {
      ...s,
      phase: nextPhase,
      banked: 0,
      startedAt: now,
      completedPomodoros: s.completedPomodoros + (finished === "work" ? 1 : 0),
    },
  };
}

export function formatMs(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${String(h).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
}
