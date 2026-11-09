import { useEffect, useMemo, useState } from "react";
import { Flame, Terminal, Trophy, Sparkles } from "lucide-react";
import avatar from "@/assets/yogesh-avatar.jpg.asset.json";
import { useActivity } from "@/lib/activity";
import { computeStreak } from "@/lib/streak";
import { usePersistentState } from "@/lib/storage";
import { DSA_SECTIONS } from "@/data/dsa-sheet";
import { computeProgress, type SolvedMap } from "@/lib/dsa";

const CODE_QUOTES = [
  "while (!success) { tryAgain(); }",
  "if (tired) { learnToRest(); } else { keepCoding(); }",
  "return consistency > motivation;",
  "for (int day = 1; ; day++) solve(problemOfTheDay);",
  "catch (Exception e) { learnFrom(e); }",
  "git commit -m \"one more problem, one step closer\"",
  "Optional.of(effort).map(Skill::grow).orElseThrow();",
  "@Scheduled(cron = \"0 0 6 * * *\") void dailyGrind() {}",
];

const ALL_QUESTIONS = DSA_SECTIONS.flatMap((s) => s.questions);

// Guard: if the photo pointer is ever empty (e.g. mid-replacement), show initials instead of crashing.
const AVATAR_URL: string | undefined = (avatar as { url?: string } | undefined)?.url;

function greetingFor(hour: number) {
  if (hour < 5) return "Burning the midnight oil";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Late-night grind";
}

export function CommandBar() {
  const { days } = useActivity();
  const [solved] = usePersistentState<SolvedMap>("dsa-solved", {});
  const [now, setNow] = useState<Date | null>(null);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Typewriter effect for the live code line, rotating every few seconds
  useEffect(() => {
    const quote = CODE_QUOTES[quoteIdx] ?? "";
    let i = 0;
    setTyped("");
    const type = setInterval(() => {
      i++;
      setTyped(quote.slice(0, i));
      if (i >= quote.length) clearInterval(type);
    }, 45);
    const next = setTimeout(() => setQuoteIdx((q) => (q + 1) % CODE_QUOTES.length), 7000);
    return () => {
      clearInterval(type);
      clearTimeout(next);
    };
  }, [quoteIdx]);

  const streak = now ? computeStreak(days, now) : 0;
  const progress = useMemo(() => computeProgress(ALL_QUESTIONS, solved), [solved]);

  return (
    <header className="glass relative overflow-hidden rounded-2xl">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="relative flex flex-col gap-5 p-5 md:flex-row md:items-center md:p-6">
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0">
            <div className="avatar-ring absolute inset-0 rounded-full" aria-hidden />
            {AVATAR_URL ? (
              <img
                src={AVATAR_URL}
                alt="Yogesh Ganesh Gawande"
                className="absolute inset-[3px] h-[calc(100%-6px)] w-[calc(100%-6px)] rounded-full border-2 border-background object-cover"
              />
            ) : (
              <div className="absolute inset-[3px] grid place-content-center rounded-full border-2 border-background bg-surface font-mono text-xl font-bold text-primary">
                YG
              </div>
            )}
            <span
              className="animate-pulse-dot absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-background bg-primary"
              title="Online"
              aria-label="Online"
            />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-xs text-muted-foreground">
              <span className="text-primary">~/devpulse</span> $ whoami
            </p>
            <h1 className="truncate text-xl font-bold md:text-2xl">
              {now ? greetingFor(now.getHours()) : "Hello"},{" "}
              <span className="text-gradient-neon">Yogesh</span>
            </h1>
            <p className="text-sm text-muted-foreground">
              Yogesh Ganesh Gawande · SDE · Java Backend
            </p>
          </div>
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-3 md:justify-end">
          <StatPill
            icon={<Flame className="h-4 w-4 text-warning" />}
            label="Streak"
            value={`${streak} day${streak === 1 ? "" : "s"}`}
          />
          <StatPill
            icon={<Trophy className="h-4 w-4 text-primary" />}
            label="DSA solved"
            value={`${progress.solved}/${progress.total}`}
          />
          <div className="rounded-lg border border-border bg-background/50 px-3 py-2 font-mono text-sm tabular-nums text-accent">
            {now ? now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "--:--:--"}
          </div>
        </div>
      </div>

      <div className="relative grid gap-px border-t border-border bg-border md:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-2 bg-surface/90 px-5 py-3 text-sm">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="font-medium">Consistency is your compiler to success, Yogesh!</span>
        </div>
        <div className="flex min-w-0 items-center gap-2 bg-background/80 px-5 py-3 font-mono text-sm">
          <Terminal className="h-4 w-4 shrink-0 text-accent" />
          <span className="text-muted-foreground">&gt;</span>
          <code className="caret truncate text-primary">{typed}</code>
        </div>
      </div>
    </header>
  );
}

function StatPill({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-background/50 px-3 py-2">
      {icon}
      <div className="leading-tight">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="font-mono text-sm font-semibold tabular-nums">{value}</p>
      </div>
    </div>
  );
}
