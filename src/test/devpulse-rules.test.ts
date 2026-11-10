import { describe, expect, it } from "vitest";
import { DSA_SECTIONS } from "@/data/dsa-sheet";
import { computeProgress } from "@/lib/dsa";
import { addActiveDay, computeStreak, streakWarning } from "@/lib/streak";
import { topActiveTasks, type Todo } from "@/lib/todos";
import { mergeEntry } from "@/lib/sync-merge";
import { hasQuestionNote, notedQuestionIds, saveQuestionNote } from "@/lib/question-notes";
import { addSubject, removeSubject } from "@/lib/subjects";
import { BREAK_MS, WORK_MS, displayMs, initialTimer, pause, start, switchMode, tick } from "@/lib/timer";

const ALL = DSA_SECTIONS.flatMap((s) => s.questions);

describe("DSA sheet data", () => {
  it("has 453 A2Z questions and 100 appendix questions from the PDF", () => {
    const a2z = DSA_SECTIONS.filter((s) => !s.appendix).flatMap((s) => s.questions);
    const extra = DSA_SECTIONS.filter((s) => s.appendix).flatMap((s) => s.questions);
    expect(a2z).toHaveLength(453);
    expect(extra).toHaveLength(100);
    expect(DSA_SECTIONS.filter((s) => !s.appendix)).toHaveLength(20);
  });

  it("gives every question a practice link and a unique id", () => {
    expect(ALL.every((q) => q.url.startsWith("https://"))).toBe(true);
    expect(new Set(ALL.map((q) => q.id)).size).toBe(553);
  });
});

describe("DSA progress counts", () => {
  it("updates solved, remaining and percent when questions are ticked", () => {
    const solved = { [ALL[0]!.id]: true, [ALL[1]!.id]: true };
    expect(computeProgress(ALL, solved)).toEqual({ total: 553, solved: 2, remaining: 551, percent: 0.4 });
    expect(computeProgress(ALL, {})).toMatchObject({ solved: 0, remaining: 553, percent: 0 });
  });
});

describe("per-question notes", () => {
  it("saves a note under its question id and removes it once emptied", () => {
    let m = saveQuestionNote({}, "a2z-1", { text: "use two pointers" }, 10);
    expect(m["a2z-1"]).toEqual({ text: "use two pointers", code: "", updatedAt: 10 });
    expect(hasQuestionNote(m, "a2z-2")).toBe(false);
    m = saveQuestionNote(m, "x-5", { code: "int x;" }, 20);
    expect(notedQuestionIds(m)).toEqual(["x-5", "a2z-1"]);
    m = saveQuestionNote(m, "a2z-1", { text: "  " }, 30);
    expect(m["a2z-1"]).toBeUndefined();
  });
});

describe("note subjects", () => {
  it("adds new subjects but ignores blanks and case-insensitive duplicates", () => {
    expect(addSubject(["Java"], "  Operating   Systems ")).toEqual(["Java", "Operating Systems"]);
    expect(addSubject(["Java"], "java")).toEqual(["Java"]);
    expect(addSubject(["Java"], "   ")).toEqual(["Java"]);
  });

  it("only removes a subject when no note uses it", () => {
    const notes = [{ category: "SQL" }];
    expect(removeSubject(["SQL", "OS"], "SQL", notes)).toEqual(["SQL", "OS"]);
    expect(removeSubject(["SQL", "OS"], "OS", notes)).toEqual(["SQL"]);
  });
});

describe("coding streak", () => {
  it("counts consecutive days and survives until a full day is missed", () => {
    const today = new Date(2026, 10, 9);
    expect(computeStreak(["2026-11-07", "2026-11-08", "2026-11-09"], today)).toBe(3);
    expect(computeStreak(["2026-11-07", "2026-11-08"], today)).toBe(2);
    expect(computeStreak(["2026-11-06"], today)).toBe(0);
  });
});

describe("streak history", () => {
  it("keeps every active day forever, even after more than 400 days", () => {
    const start = new Date(2025, 0, 1);
    let days: string[] = [];
    for (let i = 0; i < 500; i++) days = addActiveDay(days, new Date(2025, 0, 1 + i));
    expect(days).toHaveLength(500);
    expect(days[0]).toBe("2025-01-01");
    expect(addActiveDay(days, start)).toHaveLength(500);
    expect(computeStreak(days, new Date(2025, 0, 500))).toBe(500);
  });
});

describe("online sync merge", () => {
  it("never loses a streak day: days from this browser and online are combined", () => {
    const out = mergeEntry(
      "activity-days",
      { value: ["2026-11-08", "2026-11-10"], ts: 5 },
      { value: ["2026-11-09"], ts: 9 },
    );
    expect(out?.value).toEqual(["2026-11-08", "2026-11-09", "2026-11-10"]);
    expect(out?.toLocal).toBe(true);
    expect(out?.toCloud).toBe(true);
  });

  it("for everything else the most recently changed copy wins", () => {
    expect(mergeEntry("todos", { value: [1], ts: 20 }, { value: [2], ts: 10 })).toMatchObject({ value: [1], toCloud: true, toLocal: false });
    expect(mergeEntry("todos", { value: [1], ts: 10 }, { value: [2], ts: 20 })).toMatchObject({ value: [2], toCloud: false, toLocal: true });
    expect(mergeEntry("theme", { value: "light", ts: 1 }, undefined)).toMatchObject({ toCloud: true });
    expect(mergeEntry("theme", undefined, { value: "dark", ts: 1 })).toMatchObject({ toLocal: true });
  });
});

describe("streak warning", () => {
  it("warns only when nothing is done today and 4 hours or less are left", () => {
    expect(streakWarning([], new Date(2026, 10, 9, 20, 0))).toBe(4 * 3_600_000);
    expect(streakWarning([], new Date(2026, 10, 9, 19, 59))).toBeNull();
    expect(streakWarning(["2026-11-09"], new Date(2026, 10, 9, 23, 0))).toBeNull();
  });
});

describe("top 3 active tasks", () => {
  it("shows the 3 most important unfinished tasks, High first", () => {
    const t = (id: string, priority: Todo["priority"], done = false, createdAt = 0): Todo => ({
      id, text: id, priority, done, createdAt,
    });
    const todos = [t("low", "Low"), t("doneHigh", "High", true), t("med", "Medium"), t("high", "High"), t("low2", "Low", false, 5)];
    expect(topActiveTasks(todos).map((x) => x.id)).toEqual(["high", "med", "low2"]);
  });
});

describe("focus timer", () => {
  it("pomodoro is 25 minutes of work then a 5 minute break", () => {
    expect(WORK_MS).toBe(25 * 60_000);
    expect(BREAK_MS).toBe(5 * 60_000);
    const running = start(initialTimer, 0);
    const { state, finished } = tick(running, WORK_MS);
    expect(finished).toBe("work");
    expect(state.phase).toBe("break");
    expect(state.completedPomodoros).toBe(1);
    expect(displayMs(state, WORK_MS)).toBe(BREAK_MS);
  });

  it("infinite mode counts up past any limit and keeps time across pause", () => {
    let s = start(switchMode(initialTimer, "stopwatch"), 0);
    const threeHours = 3 * 60 * 60_000;
    expect(tick(s, threeHours).finished).toBeNull();
    s = pause(s, threeHours);
    expect(displayMs(s, threeHours + 99_999)).toBe(threeHours);
  });
});
