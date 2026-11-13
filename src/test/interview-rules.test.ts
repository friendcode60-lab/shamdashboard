import { describe, expect, it } from "vitest";
import {
  addSession,
  clampScore,
  keywordCoverage,
  MAX_SAVED_SESSIONS,
  resumeKind,
  scoreLabel,
  sessionScore,
  type InterviewSession,
} from "@/lib/interview";
import { buildAnswer, countFillers, fluencyGrade, paceLabel, wordsPerMinute } from "@/lib/fluency";
import { pickIndianVoice, splitForSpeech } from "@/lib/speech";
import { HR_BUILDERS } from "@/data/english-hub";

const evalWith = (score: number) => ({
  score,
  verdict: "",
  strengths: [],
  missingEdgeCases: [],
  expectedKeywords: [],
  improvements: [],
  communication: "",
  modelAnswer: "",
  followUp: null,
});
const q = { question: "Q", focus: "f", difficulty: "easy" as const };
const session = (id: string, scores: (number | null)[]): InterviewSession => ({
  id,
  round: "dsa",
  startedAt: 0,
  turns: scores.map((s) => ({
    question: q,
    answer: "a",
    evaluation: s == null ? null : evalWith(s),
  })),
});

describe("mock interview scoring", () => {
  it("clamps AI scores to whole numbers between 0 and 10", () => {
    expect(clampScore(11.6)).toBe(10);
    expect(clampScore(-2)).toBe(0);
    expect(clampScore(6.5)).toBe(7);
    expect(clampScore("8")).toBe(0);
  });

  it("averages only answered questions, to one decimal", () => {
    expect(sessionScore(session("a", [7, 8, null, 6]))).toBe(7);
    expect(sessionScore(session("b", [7, 8]))).toBe(7.5);
    expect(sessionScore(session("c", [null, null]))).toBeNull();
  });

  it("labels 7 and up as a hire", () => {
    expect(scoreLabel(8.5)).toBe("Strong hire");
    expect(scoreLabel(7)).toBe("Hire");
    expect(scoreLabel(5)).toBe("Borderline");
    expect(scoreLabel(4.9)).toBe("Needs work");
  });

  it("finds recruiter keywords in the answer regardless of case and punctuation", () => {
    const r = keywordCoverage("I'd use a hashmap, giving O(n) time. Then optimistic-locking.", [
      "HashMap",
      "O(n)",
      "optimistic locking",
      "Redis",
    ]);
    expect(r.used).toEqual(["HashMap", "O(n)", "optimistic locking"]);
    expect(r.missing).toEqual(["Redis"]);
  });

  it("does not count O(n) as O(n²)", () => {
    expect(keywordCoverage("This is O(n) time.", ["O(n²) time"]).used).toEqual([]);
    expect(keywordCoverage("Brute force is O(n^2) time.", ["O(n²) time"]).used).toEqual(["O(n²) time"]);
  });

  it("keeps newest interviews first and at most 30", () => {
    let list: InterviewSession[] = [];
    for (let i = 0; i < 35; i++) list = addSession(list, session(`s${i}`, [5]));
    expect(list).toHaveLength(MAX_SAVED_SESSIONS);
    expect(list[0]!.id).toBe("s34");
  });

  it("accepts only pdf, docx and txt resumes", () => {
    expect(resumeKind("Yogesh_CV.PDF")).toBe("pdf");
    expect(resumeKind("cv.docx")).toBe("docx");
    expect(resumeKind("cv.txt")).toBe("txt");
    expect(resumeKind("cv.doc")).toBeNull();
    expect(resumeKind("photo.png")).toBeNull();
  });
});

describe("Indian English voice", () => {
  const voices = [
    { name: "Google US English", lang: "en-US", voiceURI: "us" },
    { name: "Microsoft Ravi - English (India)", lang: "en-IN", voiceURI: "ravi" },
    { name: "Google हिन्दी", lang: "hi-IN", voiceURI: "hi" },
  ];
  it("prefers an en-IN voice, then the saved choice wins", () => {
    expect(pickIndianVoice(voices)?.voiceURI).toBe("ravi");
    expect(pickIndianVoice(voices, "us")?.voiceURI).toBe("us");
  });
  it("falls back to any English voice", () => {
    expect(pickIndianVoice([voices[0]!, voices[2]!])?.voiceURI).toBe("us");
  });
  it("splits long questions into sentence chunks", () => {
    const parts = splitForSpeech("One. Two. Three.", 8);
    expect(parts).toEqual(["One.", "Two.", "Three."]);
  });
});

describe("filler words", () => {
  it("counts single words and phrases once each", () => {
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
  it("measures pace in words per minute, 110–170 is clear", () => {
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
