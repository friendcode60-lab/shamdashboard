import { useCallback, useEffect, useState } from "react";
import { Github, RefreshCw, Code2, AlertTriangle } from "lucide-react";
import { fetchGithubInBrowser } from "@/lib/github-client";
import { hoursLeftToday, STREAK_WARNING_HOURS } from "@/lib/streak";
import { useServerFn } from "@tanstack/react-start";
import { getGithubActivity, getLeetcodeActivity, type GithubResult, type LeetcodeResult } from "@/lib/coding-sync.functions";
import { activityDays, cleanUsername, countToday } from "@/lib/coding-sync";
import { usePersistentState } from "@/lib/storage";
import { useActivity } from "@/lib/activity";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const EVERY_MS = 60 * 1000;

/** GitHub + LeetCode activity, auto-refreshed; active days feed the coding streak. */
export function CodingSync() {
  const [names, setNames, loaded] = usePersistentState("coding-accounts", { github: "", leetcode: "" });
  const [draft, setDraft] = useState({ github: "", leetcode: "" });
  const [gh, setGh] = useState<GithubResult | null>(null);
  const [lc, setLc] = useState<LeetcodeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const { setDays } = useActivityDays();
  const ghFn = useServerFn(getGithubActivity);
  const lcFn = useServerFn(getLeetcodeActivity);

  useEffect(() => setDraft(names), [names]);

  const refresh = useCallback(async () => {
    if (!names.github && !names.leetcode) return;
    setBusy(true);
    const [g, l] = await Promise.all([
      names.github ? fetchGithubInBrowser(names.github).then((r) => r ?? ghFn({ data: { user: names.github } })) : Promise.resolve(null),
      names.leetcode ? lcFn({ data: { user: names.leetcode } }) : Promise.resolve(null),
    ]);
    setGh(g);
    setLc(l);
    setBusy(false);
    const found = activityDays([...(g?.pushes ?? []), ...(l?.submissions ?? [])]);
    if (found.length) setDays((d) => [...new Set([...d, ...found])].sort());
  }, [names, ghFn, lcFn, setDays]);

  useEffect(() => {
    if (!loaded) return;
    void refresh();
    const tick = () => { if (document.visibilityState === "visible") void refresh(); };
    const t = setInterval(tick, EVERY_MS);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); window.removeEventListener("focus", tick); document.removeEventListener("visibilitychange", tick); };
  }, [loaded, refresh]);

  const save = () => setNames({ github: cleanUsername(draft.github), leetcode: cleanUsername(draft.leetcode) });
  const now = new Date();
  const late = hoursLeftToday(now) <= STREAK_WARNING_HOURS;
  const missing = [
    names.github && gh?.ok && countToday(gh.pushes, now) === 0 ? "GitHub commit" : null,
    names.leetcode && lc?.ok && countToday(lc.submissions, now) === 0 ? "LeetCode problem" : null,
  ].filter(Boolean) as string[];
  const warn = late && missing.length > 0;
  const hrs = Math.floor(hoursLeftToday(now));
  const mins = Math.floor((hoursLeftToday(now) % 1) * 60);

  useEffect(() => {
    if (!warn || typeof Notification === "undefined") return;
    const key = `streak-alert-${now.toDateString()}`;
    if (localStorage.getItem(key)) return;
    const fire = () => {
      new Notification("DevPulse: no activity today!", { body: `No ${missing.join(" or ")} today. ${hrs}h ${mins}m left to keep your streak.` });
      localStorage.setItem(key, "1");
    };
    if (Notification.permission === "granted") fire();
    else if (Notification.permission === "default") void Notification.requestPermission().then((p) => p === "granted" && fire());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warn]);

  return (
    <section className="glass flex flex-col gap-4 rounded-xl p-4" aria-label="GitHub and LeetCode sync">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <h2 className="truncate font-mono text-sm font-semibold">GitHub + LeetCode auto-sync</h2>
        <Button size="sm" variant="outline" onClick={() => void refresh()} disabled={busy}>
          <RefreshCw className={busy ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Sync
        </Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Input aria-label="GitHub username" placeholder="GitHub username" value={draft.github} onChange={(e) => setDraft({ ...draft, github: e.target.value })} />
        <Input aria-label="LeetCode username" placeholder="LeetCode username" value={draft.leetcode} onChange={(e) => setDraft({ ...draft, leetcode: e.target.value })} />
        <Button onClick={save}>Save</Button>
      </div>
      {warn && (
        <div role="alert" className="flex items-center gap-3 rounded-lg border border-warning/50 bg-warning/10 px-3 py-2 text-sm">
          <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
          <span><b className="text-warning">Warning: no {missing.join(" or ")} today!</b> Only {hrs}h {mins}m left — do it now to keep your streak.</span>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-3 text-sm">
          <p className="mb-1 flex items-center gap-2 font-medium"><Github className="h-4 w-4" /> GitHub</p>
          {!names.github ? <p className="text-muted-foreground">Add your username to start.</p>
            : !gh ? <p className="text-muted-foreground">Loading…</p>
            : !gh.ok ? <p className="text-destructive">{gh.error}</p>
            : <p><span className="font-mono text-lg font-bold text-primary">{countToday(gh.pushes, now)}</span> pushes today · {gh.commits} recent commits · {activityDays(gh.pushes).length} active days</p>}
        </div>
        <div className="rounded-lg border border-border bg-surface p-3 text-sm">
          <p className="mb-1 flex items-center gap-2 font-medium"><Code2 className="h-4 w-4" /> LeetCode</p>
          {!names.leetcode ? <p className="text-muted-foreground">Add your username to start.</p>
            : !lc ? <p className="text-muted-foreground">Loading…</p>
            : !lc.ok ? <p className="text-destructive">{lc.error}</p>
            : <>
                <p><span className="font-mono text-lg font-bold text-primary">{lc.solved.all}</span> solved · E {lc.solved.easy} · M {lc.solved.medium} · H {lc.solved.hard}</p>
                {lc.recent[0] && <p className="truncate text-xs text-muted-foreground">Last: {lc.recent[0].title}</p>}
              </>}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Checks every minute while this tab is open, and as soon as you come back to it. In the last 4 hours of the day you get a warning (and a browser alert, if allowed) when there's no commit or LeetCode solve yet. Days you push code or solve on LeetCode count toward your streak.</p>
    </section>
  );
}

function useActivityDays() {
  const a = useActivity();
  const [, setDays] = usePersistentState<string[]>("activity-days", []);
  return { ...a, setDays };
}
