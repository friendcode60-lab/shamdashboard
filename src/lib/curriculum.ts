/** 70-day communication plan rules (pure, shared with tests). */

export type DayKind = "workplace" | "code" | "star" | "drill";

export interface PlanDay {
  day: number;
  title: string;
  task: string;
  minutes: number;
  kind: DayKind;
}

export interface PlanLevel {
  level: number;
  title: string;
  goal: string;
  days: PlanDay[];
}

export type DoneDays = Record<number, boolean>;

export const PLAN_LENGTH = 70;
export const DAYS_PER_LEVEL = 10;

export function levelOfDay(day: number): number {
  return Math.min(PLAN_LENGTH / DAYS_PER_LEVEL, Math.max(1, Math.ceil(day / DAYS_PER_LEVEL)));
}

export function countDone(
  days: PlanDay[],
  done: DoneDays,
): { done: number; total: number; percent: number } {
  const n = days.filter((d) => done[d.day]).length;
  return {
    done: n,
    total: days.length,
    percent: days.length ? Math.round((n / days.length) * 100) : 0,
  };
}

/** The first day not ticked yet, or null when the whole plan is complete. */
export function nextDay(days: PlanDay[], done: DoneDays): PlanDay | null {
  return days.find((d) => !done[d.day]) ?? null;
}

export function toggleDay(done: DoneDays, day: number): DoneDays {
  const next = { ...done };
  if (next[day]) delete next[day];
  else next[day] = true;
  return next;
}
