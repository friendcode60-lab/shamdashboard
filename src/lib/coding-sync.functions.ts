import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const name = z.string().regex(/^[A-Za-z0-9_-]{0,39}$/);

export interface GithubResult { ok: boolean; pushes: number[]; commits: number; error?: string }
export interface LeetcodeResult {
  ok: boolean;
  solved: { easy: number; medium: number; hard: number; all: number };
  submissions: number[];
  recent: { title: string; slug: string; ts: number }[];
  error?: string;
}

export const getGithubActivity = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ user: name }).parse(d))
  .handler(async ({ data }): Promise<GithubResult> => {
    try {
      const res = await fetch(`https://api.github.com/users/${data.user}/events/public?per_page=100`, {
        headers: { Accept: "application/vnd.github+json", "User-Agent": "devpulse" },
      });
      if (!res.ok) {
        console.error("GitHub", res.status, await res.text());
        return { ok: false, pushes: [], commits: 0, error: res.status === 404 ? "GitHub user not found" : "GitHub is busy, try later" };
      }
      const events = (await res.json()) as { type: string; created_at: string; payload?: { size?: number } }[];
      const push = events.filter((e) => e.type === "PushEvent" || e.type === "CreateEvent" || e.type === "PullRequestEvent");
      return {
        ok: true,
        pushes: push.map((e) => Date.parse(e.created_at)),
        commits: push.reduce((s, e) => s + (e.payload?.size ?? 0), 0),
      };
    } catch (e) {
      console.error(e);
      return { ok: false, pushes: [], commits: 0, error: "Couldn't reach GitHub" };
    }
  });

const LC_QUERY = `query($u:String!){ matchedUser(username:$u){ submitStatsGlobal{ acSubmissionNum{ difficulty count } } submissionCalendar }
 recentAcSubmissionList(username:$u, limit:15){ title titleSlug timestamp } }`;

export const getLeetcodeActivity = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ user: name }).parse(d))
  .handler(async ({ data }): Promise<LeetcodeResult> => {
    const empty = { easy: 0, medium: 0, hard: 0, all: 0 };
    try {
      const res = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json", Referer: "https://leetcode.com", "User-Agent": "Mozilla/5.0 devpulse" },
        body: JSON.stringify({ query: LC_QUERY, variables: { u: data.user } }),
      });
      if (!res.ok) {
        console.error("LeetCode", res.status, await res.text());
        return { ok: false, solved: empty, submissions: [], recent: [], error: "LeetCode is busy, try later" };
      }
      const j = (await res.json()) as {
        data?: {
          matchedUser: { submitStatsGlobal: { acSubmissionNum: { difficulty: string; count: number }[] }; submissionCalendar: string } | null;
          recentAcSubmissionList: { title: string; titleSlug: string; timestamp: string }[] | null;
        };
      };
      const u = j.data?.matchedUser;
      if (!u) return { ok: false, solved: empty, submissions: [], recent: [], error: "LeetCode user not found" };
      const c = (d: string) => u.submitStatsGlobal.acSubmissionNum.find((x) => x.difficulty === d)?.count ?? 0;
      const cal = JSON.parse(u.submissionCalendar || "{}") as Record<string, number>;
      const recent = (j.data?.recentAcSubmissionList ?? []).map((r) => ({ title: r.title, slug: r.titleSlug, ts: Number(r.timestamp) * 1000 }));
      return {
        ok: true,
        solved: { easy: c("Easy"), medium: c("Medium"), hard: c("Hard"), all: c("All") },
        submissions: [...Object.keys(cal).map((s) => Number(s) * 1000), ...recent.map((r) => r.ts)],
        recent,
      };
    } catch (e) {
      console.error(e);
      return { ok: false, solved: empty, submissions: [], recent: [], error: "Couldn't reach LeetCode" };
    }
  });
