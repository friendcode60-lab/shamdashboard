import type { GithubResult } from "./coding-sync.functions";

/** Fetch public GitHub activity from the browser, so the rate limit is the user's own (not the shared server's). */
export async function fetchGithubInBrowser(user: string): Promise<GithubResult | null> {
  try {
    const res = await fetch(`https://api.github.com/users/${user}/events/public?per_page=100`, {
      headers: { Accept: "application/vnd.github+json" },
      cache: "no-store",
    });
    if (res.status === 404) return { ok: false, pushes: [], commits: 0, error: "GitHub user not found" };
    if (!res.ok) return null;
    const events = (await res.json()) as { type: string; created_at: string; payload?: { size?: number } }[];
    const push = events.filter((e) => e.type === "PushEvent" || e.type === "CreateEvent" || e.type === "PullRequestEvent");
    return { ok: true, pushes: push.map((e) => Date.parse(e.created_at)), commits: push.reduce((s, e) => s + (e.payload?.size ?? 0), 0) };
  } catch {
    return null;
  }
}
