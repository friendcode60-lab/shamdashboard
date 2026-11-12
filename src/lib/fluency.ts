/** Speaking-practice rules for the English Hub (pure, shared with tests). */

/** Filler words and phrases interviewers notice most often, longest first so phrases win over single words. */
export const FILLER_WORDS = [
  "you know",
  "i mean",
  "kind of",
  "sort of",
  "basically",
  "actually",
  "literally",
  "obviously",
  "like",
  "umm",
  "um",
  "uhh",
  "uh",
  "hmm",
  "means",
] as const;

export interface FillerReport {
  words: number;
  total: number;
  /** Fillers per 100 words, one decimal. */
  rate: number;
  byWord: { word: string; count: number }[];
}

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function countFillers(text: string): FillerReport {
  const t = tokens(text);
  const counts = new Map<string, number>();
  let total = 0;
  let i = 0;
  while (i < t.length) {
    let matched = 0;
    for (const f of FILLER_WORDS) {
      const parts = f.split(" ");
      if (parts.every((p, j) => t[i + j] === p)) {
        counts.set(f, (counts.get(f) ?? 0) + 1);
        total++;
        matched = parts.length;
        break;
      }
    }
    i += matched || 1;
  }
  const byWord = [...counts.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
  const rate = t.length ? Math.round((total / t.length) * 1000) / 10 : 0;
  return { words: t.length, total, rate, byWord };
}

export type FluencyGrade = "Crisp" | "Good" | "Noticeable" | "Heavy";

/** Grade by fillers per 100 words. */
export function fluencyGrade(rate: number): FluencyGrade {
  if (rate <= 2) return "Crisp";
  if (rate <= 5) return "Good";
  if (rate <= 10) return "Noticeable";
  return "Heavy";
}

/** Words per minute; null when the clip is too short to judge. */
export function wordsPerMinute(words: number, seconds: number): number | null {
  if (seconds < 5 || words === 0) return null;
  return Math.round((words / seconds) * 60);
}

/** Interview speaking pace: 120–160 wpm is clear and confident. */
export function paceLabel(wpm: number): "Too slow" | "Clear pace" | "Too fast" {
  if (wpm < 110) return "Too slow";
  if (wpm > 170) return "Too fast";
  return "Clear pace";
}

/* ---------------- HR answer builder ---------------- */

export interface BuilderField {
  id: string;
  label: string;
  hint: string;
  /** Sentence opener; the user's text follows it. */
  lead: string;
}

/** Joins the filled parts into a spoken answer, skipping empty fields and tidying the punctuation. */
export function buildAnswer(fields: BuilderField[], values: Record<string, string>): string {
  return fields
    .map((f) => {
      const v = (values[f.id] ?? "").trim().replace(/[.\s]+$/, "");
      if (!v) return "";
      const lead = f.lead.trim();
      return `${lead ? `${lead} ` : ""}${v}.`;
    })
    .filter(Boolean)
    .join(" ");
}
