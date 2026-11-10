import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Flame, ListTodo, Sparkles, Terminal, Trophy } from "lucide-react";
import avatar from "@/assets/yogesh-avatar.jpg.asset.json";
import { useActivity } from "@/lib/activity";
import { computeStreak, streakWarning } from "@/lib/streak";
import { usePersistentState } from "@/lib/storage";
import { DSA_SECTIONS } from "@/data/dsa-sheet";
import { computeProgress, type SolvedMap } from "@/lib/dsa";
import { PRIORITY_STYLE, SEED_TODOS, topActiveTasks, type Todo } from "@/lib/todos";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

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
const A2Z = DSA_SECTIONS.filter((s) => !s.appendix).flatMap((s) => s.questions);

// Guard: if the photo pointer is ever empty (e.g. mid-replacement), show initials instead of crashing.
const AVATAR_URL: string | undefined = (avatar as { url?: string } | undefined)?.url;

function greetingFor(hour: number) {
  if (hour < 5) return "Burning the midnight oil";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Late-night grind";
}

function formatLeft(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60000));
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

/** Dashboard header: welcome card, sheet progress ring, top 3 tasks and the late-day streak warning. */
export function CommandBar() {
  const { days, markActive } = useActivity();
  const [solved] = usePersistentState<SolvedMap>("dsa-solved", {});
  const [todos, setTodos] = usePersistentState<Todo[]>("todos", SEED_TODOS);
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
  const warningMs = now ? streakWarning(days, now) : null;
  const progress = useMemo(() => computeProgress(ALL_QUESTIONS, solved), [solved]);
  const a2z = useMemo(() => computeProgress(A2Z, solved), [solved]);
  const top = useMemo(() => topActiveTasks(todos), [todos]);
  const openCount = todos.filter((t) => !t.done).length;

  const complete = (id: string) => {
    setTodos((ts) => ts.map((t) => (t.id === id ? { ...t, done: true } : t)));
    markActive();
  };

  return (
    <section className="flex flex-col gap-4" aria-label="Today at a glance">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* Welcome */}
        <div className="bg-hero relative overflow-hidden rounded-2xl p-5 md:col-span-2 lg:col-span-1 text-hero-foreground shadow-[var(--shadow-glass)] md:p-6">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden />
          <div className="relative flex items-center gap-4">
            <div className="relative h-[72px] w-[72px] shrink-0">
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
                className="animate-pulse-dot absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-2 border-background bg-primary"
                title="Online"
                aria-label="Online"
              />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-xs text-hero-muted">~/devpulse $ whoami</p>
              <h1 className="text-xl font-bold leading-tight md:text-2xl lg:text-xl">
                {now ? greetingFor(now.getHours()) : "Hello"}, Yogesh
              </h1>
              <p className="text-sm text-hero-muted">Yogesh Ganesh Gawande · SDE · Java Backend</p>
            </div>
          </div>

          <p className="relative mt-4 flex items-center gap-2 text-sm font-medium">
            <Sparkles className="h-4 w-4 shrink-0" />
            Consistency is your compiler to success, Yogesh!
          </p>
          <div className="relative mt-3 flex min-w-0 items-center gap-2 rounded-lg bg-hero-chip px-3 py-2 font-mono text-xs">
            <Terminal className="h-3.5 w-3.5 shrink-0" />
            <span className="text-hero-muted">&gt;</span>
            <code className="caret truncate">{typed}</code>
          </div>

          <div className="relative mt-3 flex flex-wrap gap-2 text-xs">
            <span className="flex items-center gap-1.5 rounded-full bg-hero-chip px-2.5 py-1">
              <Flame className="h-3.5 w-3.5" /> {streak} day streak
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-hero-chip px-2.5 py-1 font-mono tabular-nums">
              {now ? now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "--:--:--"}
            </span>
          </div>
        </div>

        {/* Progress ring */}
        <div className="glass flex flex-col rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Sheet health</h2>
            <Trophy className="h-4 w-4 text-primary" />
          </div>
          <div className="flex flex-1 items-center gap-4 pt-3 lg:flex-col lg:justify-center lg:gap-2">
            <ProgressRing percent={progress.percent} />
            <div className="lg:text-center">
              <p className="font-mono text-lg font-bold tabular-nums">
                {progress.solved}
                <span className="text-sm font-medium text-muted-foreground"> / {progress.total}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                A2Z {a2z.solved}/{a2z.total} · {progress.remaining} to go
              </p>
            </div>
          </div>
        </div>

        {/* Top 3 tasks */}
        <div className="glass flex flex-col rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <ListTodo className="h-4 w-4 text-accent" /> Top 3 active tasks
            </h2>
            <span className="font-mono text-xs text-muted-foreground">{openCount} open</span>
          </div>
          <ul className="mt-3 flex flex-1 flex-col gap-2">
            {top.length === 0 && (
              <li className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
                All clear — nothing pending 🎉
              </li>
            )}
            {top.map((t) => (
              <li
                key={t.id}
                className="flex items-center gap-2.5 rounded-lg border border-border bg-surface-raised/50 px-3 py-2"
              >
                <Checkbox
                  aria-label={`Mark "${t.text}" done`}
                  checked={false}
                  onCheckedChange={() => complete(t.id)}
                />
                <span className="min-w-0 flex-1 truncate text-sm">{t.text}</span>
                <span
                  className={cn("shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px]", PRIORITY_STYLE[t.priority])}
                >
                  {t.priority}
                </span>
              </li>
            ))}
          </ul>
          <Link
            to="/focus"
            className="mt-3 flex items-center gap-1 self-end text-xs font-medium text-accent hover:underline"
          >
            All tasks in Focus Hub <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {warningMs != null && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-warning/50 bg-warning/10 px-4 py-3 text-sm"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
          <p className="min-w-0 flex-1">
            <span className="font-mono font-bold text-warning">{formatLeft(warningMs)} left today!</span>{" "}
            Solve a DSA problem, finish a task or a focus session to keep your streak, Yogesh!
          </p>
        </div>
      )}
    </section>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const dash = (Math.min(100, Math.max(0, percent)) / 100) * c;
  return (
    <div className="relative h-24 w-24 shrink-0 lg:h-28 lg:w-28">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--neon)" />
            <stop offset="100%" stopColor="var(--cyan)" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeOpacity={dash === 0 ? 0 : 1}
          strokeDasharray={`${dash} ${c}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="font-mono text-lg font-bold tabular-nums text-primary">{percent}%</span>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">solved</span>
      </div>
    </div>
  );
}
