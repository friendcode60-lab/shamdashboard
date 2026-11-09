export type Platform = "LeetCode" | "GFG" | "TakeUForward";

export interface DsaQuestion {
  id: string;
  no: number;
  title: string;
  lc: number | null;
  platform: Platform;
  url: string;
  companies: string[];
  pattern?: string;
}

export interface DsaSection {
  id: string;
  title: string;
  appendix: boolean;
  questions: DsaQuestion[];
}

export const COMPANIES = [
  "Google",
  "Amazon",
  "Microsoft",
  "Meta",
  "Apple",
  "Bloomberg",
  "TCS",
  "Infosys",
  "Adobe",
  "Uber",
] as const;

export type SolvedMap = Record<string, boolean>;

export interface Progress {
  total: number;
  solved: number;
  remaining: number;
  percent: number;
}

export function computeProgress(questions: DsaQuestion[], solved: SolvedMap): Progress {
  const total = questions.length;
  const done = questions.reduce((n, q) => n + (solved[q.id] ? 1 : 0), 0);
  return {
    total,
    solved: done,
    remaining: total - done,
    percent: total === 0 ? 0 : Math.round((done / total) * 1000) / 10,
  };
}

export type StatusFilter = "all" | "solved" | "unsolved";

export interface DsaFilters {
  query: string;
  status: StatusFilter;
  platform: Platform | "all";
  company: string | "all";
}

export function filterQuestions(
  questions: DsaQuestion[],
  solved: SolvedMap,
  f: DsaFilters,
): DsaQuestion[] {
  const q = f.query.trim().toLowerCase();
  return questions.filter((item) => {
    if (f.status === "solved" && !solved[item.id]) return false;
    if (f.status === "unsolved" && solved[item.id]) return false;
    if (f.platform !== "all" && item.platform !== f.platform) return false;
    if (f.company !== "all" && !item.companies.includes(f.company)) return false;
    if (q) {
      const hay = `${item.title} ${item.lc ?? ""} ${item.pattern ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
