import { describe, expect, it } from "vitest";
import { buildAnswer, countFillers, fluencyGrade, paceLabel, wordsPerMinute } from "@/lib/fluency";
import { pickIndianVoice, splitForSpeech } from "@/lib/speech";
import { HR_BUILDERS } from "@/data/english-hub";
import { ALL_PLAN_DAYS, COMMUNICATION_PLAN } from "@/data/communication-plan";
import { countDone, levelOfDay, nextDay, toggleDay } from "@/lib/curriculum";
import {
  countdown,
  fromLocalInput,
  nextMock,
  toLocalInput,
  upsertMock,
  validateMock,
  type MockEntry,
} from "@/lib/mock-schedule";

describe("70-day communication plan", () => {
  it("has 70 days in 7 levels of 10, numbered 1 to 70", () => {
    expect(COMMUNICATION_PLAN).toHaveLength(7);
    expect(COMMUNICATION_PLAN.every((l) => l.days.length === 10)).toBe(true);
    expect(ALL_PLAN_DAYS.map((d) => d.day)).toEqual(Array.from({ length: 70 }, (_, i) => i + 1));
  });
  it("covers workplace fluency, code explanations, STAR answers and interview drills", () => {
    const kinds = new Set(ALL_PLAN_DAYS.map((d) => d.kind));
    expect([...kinds].sort()).toEqual(["code", "drill", "star", "workplace"]);
  });
  it("maps days to levels", () => {
    expect(levelOfDay(1)).toBe(1);
    expect(levelOfDay(10)).toBe(1);
    expect(levelOfDay(11)).toBe(2);
    expect(levelOfDay(70)).toBe(7);
  });
  it("ticking and unticking a day updates progress", () => {
    let done = toggleDay({}, 1);
    done = toggleDay(done, 2);
    expect(countDone(ALL_PLAN_DAYS, done)).toEqual({ done: 2, total: 70, percent: 3 });
    expect(nextDay(ALL_PLAN_DAYS, done)?.day).toBe(3);
    done = toggleDay(done, 1);
    expect(done).toEqual({ 2: true });
    expect(nextDay(ALL_PLAN_DAYS, done)?.day).toBe(1);
  });
  it("has no next day once all 70 are done", () => {
    const all = Object.fromEntries(ALL_PLAN_DAYS.map((d) => [d.day, true]));
    expect(nextDay(ALL_PLAN_DAYS, all)).toBeNull();
    expect(countDone(ALL_PLAN_DAYS, all).percent).toBe(100);
  });
});

describe("mock interview schedule", () => {
  const NOW = new Date(2026, 10, 14, 9, 0).getTime();
  const entry = (id: string, at: number, done = false): MockEntry => ({
    id,
    topic: id,
    at,
    done,
    createdAt: 0,
  });

  it("counts down days, hours and minutes", () => {
    const at = NOW + 2 * 86_400_000 + 5 * 3_600_000 + 30 * 60_000 + 15_000;
    expect(countdown(at, NOW)).toEqual({
      days: 2,
      hours: 5,
      minutes: 30,
      seconds: 15,
      started: false,
    });
  });
  it("stops at zero once the mock starts", () => {
    expect(countdown(NOW - 1000, NOW)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      started: true,
    });
  });
  it("needs a topic and a future date and time", () => {
    expect(validateMock("  ", NOW + 60_000, NOW)).toBe("Enter a mock topic.");
    expect(validateMock("DSA Arrays", null, NOW)).toBe("Pick a date and time.");
    expect(validateMock("DSA Arrays", NOW - 60_000, NOW)).toBe(
      "Pick a date and time in the future.",
    );
    expect(validateMock("DSA Arrays", NOW + 60_000, NOW)).toBeNull();
  });
  it("counts down to the soonest mock that isn't done or past", () => {
    const list = [
      entry("later", NOW + 7_200_000),
      entry("done", NOW + 60_000, true),
      entry("past", NOW - 60_000),
      entry("soon", NOW + 3_600_000),
    ];
    expect(nextMock(list, NOW)?.id).toBe("soon");
    expect(nextMock([entry("past", NOW - 1)], NOW)).toBeNull();
  });
  it("editing replaces the entry and keeps date order", () => {
    let list = upsertMock([], entry("a", NOW + 2000));
    list = upsertMock(list, entry("b", NOW + 1000));
    list = upsertMock(list, { ...entry("a", NOW + 500), topic: "System Design" });
    expect(list.map((m) => m.id)).toEqual(["a", "b"]);
    expect(list[0]!.topic).toBe("System Design");
  });
  it("round-trips the date and time input in local time", () => {
    expect(toLocalInput(NOW)).toBe("2026-11-14T09:00");
    expect(fromLocalInput("2026-11-14T09:00")).toBe(NOW);
    expect(fromLocalInput("")).toBeNull();
  });
});

describe("Indian English voice", () => {
  const voices = [
    { name: "Google US English", lang: "en-US", voiceURI: "us" },
    { name: "Microsoft Ravi - English (India)", lang: "en-IN", voiceURI: "ravi" },
  ];
  it("prefers an en-IN voice, but the saved choice wins", () => {
    expect(pickIndianVoice(voices)?.voiceURI).toBe("ravi");
    expect(pickIndianVoice(voices, "us")?.voiceURI).toBe("us");
  });
  it("splits long text into sentence chunks", () => {
    expect(splitForSpeech("One. Two. Three.", 8)).toEqual(["One.", "Two.", "Three."]);
  });
});

describe("filler words", () => {
  it("counts single words and phrases", () => {
    const r = countFillers("Um, basically I mean we lock the seat, you know, basically.");
    expect(r.total).toBe(5);
    expect(r.byWord[0]).toEqual({ word: "basically", count: 2 });
    expect(r.words).toBe(11);
    expect(r.rate).toBe(45.5);
  });
  it("finds nothing in a clean answer", () => {
    expect(countFillers("We lock the seat inside a transaction.").total).toBe(0);
  });
  it("grades by fillers per 100 words", () => {
    expect(fluencyGrade(2)).toBe("Crisp");
    expect(fluencyGrade(5)).toBe("Good");
    expect(fluencyGrade(10)).toBe("Noticeable");
    expect(fluencyGrade(10.1)).toBe("Heavy");
  });
  it("measures pace in words per minute", () => {
    expect(wordsPerMinute(140, 60)).toBe(140);
    expect(wordsPerMinute(10, 3)).toBeNull();
    expect(paceLabel(100)).toBe("Too slow");
    expect(paceLabel(140)).toBe("Clear pace");
    expect(paceLabel(180)).toBe("Too fast");
  });
});

describe("HR answer builder", () => {
  it("joins filled parts after their openers and skips empty ones", () => {
    const fields = HR_BUILDERS.find((b) => b.id === "strength")!.fields;
    expect(
      buildAnswer(fields, {
        strength: "staying calm under deadlines.",
        result: "we shipped on time",
      }),
    ).toBe(
      "I'd say my biggest strength is staying calm under deadlines. As a result, we shipped on time.",
    );
    expect(buildAnswer(fields, {})).toBe("");
  });
});
