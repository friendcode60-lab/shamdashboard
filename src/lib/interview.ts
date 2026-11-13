/** Mock interview rules shared by the browser and the server (no secrets, no AI calls here). */

export type RoundId = "dsa" | "java-lld" | "system-design" | "hr";

export interface Round {
  id: RoundId;
  no: number;
  title: string;
  short: string;
  blurb: string;
  focus: string[];
}

export const ROUNDS: Round[] = [
  {
    id: "dsa",
    no: 1,
    title: "DSA Screening",
    short: "DSA",
    blurb: "Problem solving out loud: approach, edge cases, time and space complexity.",
    focus: ["Arrays & strings", "Hashing", "Two pointers", "Trees & graphs", "DP basics"],
  },
  {
    id: "java-lld",
    no: 2,
    title: "Core Java & LLD",
    short: "Java + LLD",
    blurb: "OOP, collections, concurrency, JVM, Spring Boot and low-level class design.",
    focus: ["OOP & SOLID", "Collections", "Multithreading", "Spring Boot", "Class design"],
  },
  {
    id: "system-design",
    no: 3,
    title: "System Design & Architecture",
    short: "System Design",
    blurb: "Architecture of your projects, scaling, caching, databases and trade-offs.",
    focus: ["APIs & data model", "Scaling", "Caching", "Consistency", "MySQL design"],
  },
  {
    id: "hr",
    no: 4,
    title: "HR & Behavioral",
    short: "HR",
    blurb: "Strengths, weaknesses, conflicts and career story in the STAR format.",
    focus: ["Introduction", "Strengths", "Weakness", "Conflict", "Why this company"],
  },
];

export const ROUND_BY_ID: Record<RoundId, Round> = Object.fromEntries(ROUNDS.map((r) => [r.id, r])) as Record<
  RoundId,
  Round
>;

export interface ResumeProject {
  name: string;
  summary: string;
  stack: string[];
}

export interface ResumeProfile {
  name: string | null;
  headline: string;
  experience: string | null;
  skills: string[];
  projects: ResumeProject[];
  highlights: string[];
}

/** Used until a resume is uploaded, built from what Yogesh already told the dashboard. */
export const DEFAULT_PROFILE: ResumeProfile = {
  name: "Yogesh Ganesh Gawande",
  headline: "Software Development Engineer · Java backend",
  experience: null,
  skills: ["Java", "Spring Boot", "MySQL", "React", "REST APIs", "Docker", "DSA"],
  projects: [
    {
      name: "Tixify",
      summary: "Movie ticket booking web app with shows, seat selection, seat locking and payments.",
      stack: ["Java", "Spring Boot", "React", "MySQL", "Docker"],
    },
    {
      name: "Sheti Bandhu",
      summary: "AgriTech app helping farmers with crop information, market prices and advice.",
      stack: ["Java", "Spring Boot", "React", "MySQL"],
    },
  ],
  highlights: [],
};

export type Difficulty = "easy" | "medium" | "hard";

export interface InterviewQuestion {
  question: string;
  focus: string;
  difficulty: Difficulty;
}

export interface Evaluation {
  score: number;
  verdict: string;
  strengths: string[];
  missingEdgeCases: string[];
  expectedKeywords: string[];
  improvements: string[];
  communication: string;
  modelAnswer: string;
  followUp: string | null;
}

export interface InterviewTurn {
  question: InterviewQuestion;
  answer: string;
  evaluation: Evaluation | null;
}

export interface InterviewSession {
  id: string;
  round: RoundId;
  startedAt: number;
  turns: InterviewTurn[];
}

export const QUESTION_COUNTS = [3, 5, 8] as const;
export const MAX_SAVED_SESSIONS = 30;
export const MIN_ANSWER_CHARS = 20;
export const MAX_ANSWER_CHARS = 6000;

/** Clamp any score the AI sends into a whole number from 0 to 10. */
export function clampScore(n: unknown): number {
  const v = typeof n === "number" && Number.isFinite(n) ? n : 0;
  return Math.max(0, Math.min(10, Math.round(v)));
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/²/g, " 2")
    .replace(/³/g, " 3")
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim();
}

/** Which of the recruiter keywords the answer actually mentions (case and punctuation ignored). */
export function keywordCoverage(answer: string, keywords: string[]): { used: string[]; missing: string[] } {
  const text = ` ${normalize(answer)} `;
  const used: string[] = [];
  const missing: string[] = [];
  for (const k of keywords) {
    const n = normalize(k);
    if (n && text.includes(` ${n} `)) used.push(k);
    else missing.push(k);
  }
  return { used, missing };
}

/** Average score (0–10, one decimal) over the answers that were evaluated; null when none were. */
export function sessionScore(session: Pick<InterviewSession, "turns">): number | null {
  const scores = session.turns.flatMap((t) => (t.evaluation ? [t.evaluation.score] : []));
  if (scores.length === 0) return null;
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
}

export function scoreLabel(score: number): "Strong hire" | "Hire" | "Borderline" | "Needs work" {
  if (score >= 8.5) return "Strong hire";
  if (score >= 7) return "Hire";
  if (score >= 5) return "Borderline";
  return "Needs work";
}

/** Newest first, capped so saved history never grows without bound. */
export function addSession(list: InterviewSession[], session: InterviewSession): InterviewSession[] {
  return [session, ...list.filter((s) => s.id !== session.id)].slice(0, MAX_SAVED_SESSIONS);
}

export type ResumeKind = "pdf" | "docx" | "txt";
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export function resumeKind(fileName: string): ResumeKind | null {
  const ext = fileName.toLowerCase().split(".").pop();
  return ext === "pdf" || ext === "docx" || ext === "txt" ? ext : null;
}
