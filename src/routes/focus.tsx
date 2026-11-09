import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Coffee, Infinity as InfinityIcon, ListTodo, Pause, Play, RotateCcw, Timer, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import {
  displayMs,
  elapsed,
  formatMs,
  initialTimer,
  pause,
  phaseLength,
  reset,
  start,
  switchMode,
  tick,
  type TimerState,
} from "@/lib/timer";
import { dayKey } from "@/lib/streak";
import { newId, usePersistentState } from "@/lib/storage";
import { useActivity } from "@/lib/activity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/focus")({
  head: () => ({
    meta: [
      { title: "Focus Timer & To-Do | DevPulse" },
      {
        name: "description",
        content: "Pomodoro (25/5) and infinite stopwatch for deep coding sessions, plus a prioritised to-do list.",
      },
      { property: "og:title", content: "Focus Timer & To-Do | DevPulse" },
      { property: "og:description", content: "Pomodoro and count-up focus modes with a High / Medium / Low priority task list." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FocusPage,
});

function FocusPage() {
  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
      <FocusTimer />
      <TodoList />
    </div>
  );
}

/* ---------------- Timer ---------------- */

interface FocusLog {
  day: string;
  ms: number;
}

function FocusTimer() {
  const [timer, setTimer, loaded] = usePersistentState<TimerState>("focus-timer", initialTimer);
  const [log, setLog] = usePersistentState<FocusLog>("focus-log", { day: "", ms: 0 });
  const [now, setNow] = useState(() => 0);
  const { markActive } = useActivity();
  const timerRef = useRef(timer);
  timerRef.current = timer;

  const running = timer.startedAt != null;

  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const { state, finished } = tick(timerRef.current, t);
      if (finished) {
        setTimer(state);
        if (finished === "work") {
          addFocus(phaseLength("work"));
          markActive();
          toast.success("Pomodoro done! Take a 5 minute break ☕");
        } else toast("Break over — back to the code 💻");
      }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, loaded]);

  const addFocus = (ms: number) => {
    const today = dayKey(new Date());
    setLog((l) => (l.day === today ? { day: today, ms: l.ms + ms } : { day: today, ms }));
  };

  const onStart = () => setTimer((s) => start(s, Date.now()));
  const onPause = () => {
    const t = Date.now();
    if (timer.mode === "stopwatch" && timer.startedAt != null) {
      const run = t - timer.startedAt;
      addFocus(run);
      if (run > 60_000) markActive();
    }
    setTimer((s) => pause(s, t));
  };
  const onReset = () => {
    if (timer.mode === "stopwatch" && timer.startedAt != null) addFocus(Date.now() - timer.startedAt);
    setTimer((s) => reset(s));
  };

  const shown = loaded ? displayMs(timer, now || Date.now()) : timer.mode === "pomodoro" ? phaseLength("work") : 0;
  const isPomo = timer.mode === "pomodoro";
  const ratio = isPomo ? Math.min(1, elapsed(timer, now || 0) / phaseLength(timer.phase)) : ((shown / 1000) % 60) / 60;
  const todayMs = log.day === (now ? dayKey(new Date(now)) : "") ? log.ms : 0;

  const R = 120;
  const C = 2 * Math.PI * R;

  return (
    <section className="glass flex flex-col items-center gap-6 rounded-2xl p-6">
      <div className="flex w-full items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Timer className="h-5 w-5 text-primary" /> Focus Timer
        </h2>
        <div className="flex rounded-lg border border-border bg-background/60 p-1">
          <ModeButton active={isPomo} onClick={() => setTimer((s) => switchMode(s, "pomodoro"))}>
            <Zap className="h-3.5 w-3.5" /> Pomodoro
          </ModeButton>
          <ModeButton active={!isPomo} onClick={() => setTimer((s) => switchMode(s, "stopwatch"))}>
            <InfinityIcon className="h-3.5 w-3.5" /> Infinite
          </ModeButton>
        </div>
      </div>

      <div className="relative grid place-items-center">
        <svg width="280" height="280" viewBox="0 0 280 280" className="-rotate-90">
          <circle cx="140" cy="140" r={R} fill="none" stroke="var(--color-surface-raised)" strokeWidth="10" />
          <circle
            cx="140"
            cy="140"
            r={R}
            fill="none"
            stroke={isPomo && timer.phase === "break" ? "var(--color-cyan)" : "var(--color-neon)"}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - ratio)}
            style={{ filter: "drop-shadow(0 0 8px currentColor)", transition: "stroke-dashoffset 0.25s linear" }}
            className={isPomo && timer.phase === "break" ? "text-accent" : "text-primary"}
          />
        </svg>
        <div className="absolute text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {isPomo ? (timer.phase === "work" ? "deep work" : "break") : "marathon session"}
          </p>
          <p className="font-mono text-5xl font-bold tabular-nums">{formatMs(shown)}</p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {isPomo ? "25:00 work · 05:00 break" : "count-up · no limit"}
          </p>
        </div>
      </div>

      <div className="flex gap-3">
        {running ? (
          <Button variant="cyan" size="lg" onClick={onPause}>
            <Pause /> Pause
          </Button>
        ) : (
          <Button variant="neon" size="lg" onClick={onStart}>
            <Play /> {timer.banked > 0 ? "Resume" : "Start"}
          </Button>
        )}
        <Button variant="glass" size="lg" onClick={onReset}>
          <RotateCcw /> Reset
        </Button>
      </div>

      <div className="grid w-full grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-background/50 p-3 text-center">
          <p className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
            <Coffee className="h-3 w-3" /> Pomodoros
          </p>
          <p className="font-mono text-2xl font-bold text-primary">{timer.completedPomodoros}</p>
        </div>
        <div className="rounded-xl border border-border bg-background/50 p-3 text-center">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Focused today</p>
          <p className="font-mono text-2xl font-bold text-accent">{formatMs(todayMs)}</p>
        </div>
      </div>
    </section>
  );
}

function ModeButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs transition-colors",
        active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/* ---------------- To-do ---------------- */

type Priority = "High" | "Medium" | "Low";
interface Todo {
  id: string;
  text: string;
  priority: Priority;
  done: boolean;
  createdAt: number;
}

const PRIORITY_ORDER: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
const PRIORITY_STYLE: Record<Priority, string> = {
  High: "border-destructive/60 bg-destructive/10 text-destructive",
  Medium: "border-warning/60 bg-warning/10 text-warning",
  Low: "border-accent/60 bg-accent/10 text-accent",
};

const SEED_TODOS: Todo[] = [
  { id: "td1", text: "Solve 3 problems from the A2Z sheet", priority: "High", done: false, createdAt: 3 },
  { id: "td2", text: "Revise Spring Security filter chain", priority: "Medium", done: false, createdAt: 2 },
  { id: "td3", text: "Push Tixify seat-lock branch", priority: "Low", done: false, createdAt: 1 },
];

function TodoList() {
  const [todos, setTodos] = usePersistentState<Todo[]>("todos", SEED_TODOS);
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const { markActive } = useActivity();

  const done = todos.filter((t) => t.done).length;
  const pct = todos.length ? Math.round((done / todos.length) * 100) : 0;

  const visible = useMemo(
    () =>
      todos
        .filter((t) => (filter === "all" ? true : filter === "done" ? t.done : !t.done))
        .sort(
          (a, b) =>
            Number(a.done) - Number(b.done) ||
            PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
            b.createdAt - a.createdAt,
        ),
    [todos, filter],
  );

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setTodos((ts) => [{ id: newId(), text: t, priority, done: false, createdAt: Date.now() }, ...ts]);
    setText("");
  };

  return (
    <section className="glass flex flex-col gap-4 rounded-2xl p-6">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <ListTodo className="h-5 w-5 text-accent" /> Master To-Do
        </h2>
        <span className="font-mono text-sm text-muted-foreground">
          <span className="text-primary">{done}</span>/{todos.length} · {pct}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-background/80">
        <div className="bg-gradient-neon h-full transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>

      <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What needs shipping?"
          className="bg-background/60"
          aria-label="New task"
        />
        <div className="flex gap-2">
          {(["High", "Medium", "Low"] as Priority[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriority(p)}
              aria-pressed={priority === p}
              className={cn(
                "rounded-md border px-2 py-1 font-mono text-[11px] transition-opacity",
                PRIORITY_STYLE[p],
                priority !== p && "opacity-40 hover:opacity-80",
              )}
            >
              {p}
            </button>
          ))}
          <Button type="submit" variant="neon" size="sm" className="h-9" disabled={!text.trim()}>
            Add
          </Button>
        </div>
      </form>

      <div className="flex gap-1 font-mono text-xs">
        {(["all", "open", "done"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={cn(
              "rounded px-2 py-1",
              filter === f ? "bg-surface-raised text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {f}
          </button>
        ))}
      </div>

      <ul className="space-y-1.5">
        {visible.length === 0 && (
          <li className="py-6 text-center font-mono text-sm text-muted-foreground">// all clear</li>
        )}
        {visible.map((t) => (
          <li
            key={t.id}
            className="group flex items-center gap-3 rounded-lg border border-border bg-background/40 px-3 py-2"
          >
            <Checkbox
              id={`todo-${t.id}`}
              checked={t.done}
              onCheckedChange={(v) => {
                setTodos((ts) => ts.map((x) => (x.id === t.id ? { ...x, done: v === true } : x)));
                if (v === true) markActive();
              }}
            />
            <label
              htmlFor={`todo-${t.id}`}
              className={cn("flex-1 cursor-pointer text-sm", t.done && "text-muted-foreground line-through")}
            >
              {t.text}
            </label>
            <span className={cn("rounded border px-1.5 py-0.5 font-mono text-[10px]", PRIORITY_STYLE[t.priority])}>
              {t.priority}
            </span>
            <button
              type="button"
              onClick={() => setTodos((ts) => ts.filter((x) => x.id !== t.id))}
              className="text-muted-foreground opacity-0 transition hover:text-destructive group-hover:opacity-100"
              aria-label={`Delete ${t.text}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
