import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  CalendarClock,
  CalendarPlus,
  Check,
  Hourglass,
  ListChecks,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  countdown,
  fromLocalInput,
  MAX_TOPIC_CHARS,
  nextMock,
  toLocalInput,
  upsertMock,
  validateMock,
  type MockEntry,
} from "@/lib/mock-schedule";
import { newId, usePersistentState } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/interview")({
  head: () => ({
    meta: [
      { title: "Mock Interview Schedule | DevPulse" },
      {
        name: "description",
        content:
          "Schedule mock interviews by topic, date and time, with a live countdown to the next session.",
      },
      { property: "og:title", content: "Mock Interview Schedule | DevPulse" },
      {
        property: "og:description",
        content:
          "Plan mock interview sessions and count down the days, hours and minutes to the next one.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MockInterviewPage,
});

const TOPIC_IDEAS = [
  "Spring Boot Microservices",
  "System Design",
  "DSA Arrays",
  "Core Java & OOP",
  "HR & Behavioral",
];

const fmtWhen = (ts: number) =>
  new Date(ts).toLocaleString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Current time, refreshed every second after hydration (0 during SSR). */
function useNow() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function MockInterviewPage() {
  const [mocks, setMocks, loaded] = usePersistentState<MockEntry[]>("mock-schedule", []);
  const now = useNow();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [when, setWhen] = useState("");
  const [error, setError] = useState<string | null>(null);

  const next = now ? nextMock(mocks, now) : null;
  const editing = editingId ? mocks.find((m) => m.id === editingId) : undefined;

  const resetForm = () => {
    setEditingId(null);
    setTopic("");
    setWhen("");
    setError(null);
  };

  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    const at = fromLocalInput(when);
    const t = Date.now();
    const problem = validateMock(topic, at, t);
    if (problem || at == null) {
      setError(problem);
      return;
    }
    const entry: MockEntry = {
      id: editing?.id ?? newId(),
      topic: topic.trim(),
      at,
      done: false,
      createdAt: editing?.createdAt ?? t,
    };
    setMocks((list) => upsertMock(list, entry));
    toast.success(editing ? "Mock updated" : "Mock scheduled", {
      description: `${entry.topic} · ${fmtWhen(at)}`,
    });
    resetForm();
  };

  const startEdit = (m: MockEntry) => {
    setEditingId(m.id);
    setTopic(m.topic);
    setWhen(toLocalInput(m.at));
    setError(null);
  };

  const upcoming = mocks.filter((m) => !m.done && m.at > now);
  const past = mocks.filter((m) => m.done || m.at <= now).sort((a, b) => b.at - a.at);

  return (
    <div className="flex flex-col gap-4">
      <header className="glass rounded-2xl p-5">
        <h1 className="flex items-center gap-2 font-mono text-xl font-bold">
          <CalendarClock className="h-5 w-5 text-primary" /> Mock Interview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a topic and a time, confirm it, and watch the countdown to your next mock session.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
        <form onSubmit={confirm} className="glass flex flex-col gap-4 rounded-2xl p-5" noValidate>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <CalendarPlus className="h-5 w-5 text-accent" />{" "}
            {editing ? "Edit mock" : "Schedule a mock"}
          </h2>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Mock Topic</span>
            <Input
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                setError(null);
              }}
              maxLength={MAX_TOPIC_CHARS}
              placeholder="e.g. Spring Boot Microservices"
              className="bg-background/60"
            />
          </label>
          <div className="flex flex-wrap gap-1.5" aria-label="Topic ideas">
            {TOPIC_IDEAS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTopic(t);
                  setError(null);
                }}
                className={cn(
                  "rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors",
                  topic === t
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Scheduled Date &amp; Time</span>
            <Input
              type="datetime-local"
              value={when}
              min={now ? toLocalInput(now) : undefined}
              onChange={(e) => {
                setWhen(e.target.value);
                setError(null);
              }}
              className="bg-background/60 font-mono [color-scheme:inherit]"
            />
          </label>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="neon">
              <Check /> {editing ? "Save changes" : "Confirm Schedule"}
            </Button>
            {editing && (
              <Button type="button" variant="ghost" onClick={resetForm}>
                <X /> Cancel
              </Button>
            )}
          </div>
        </form>

        <CountdownCard next={next} now={now} loaded={loaded} />
      </div>

      <section className="glass rounded-2xl p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <ListChecks className="h-5 w-5 text-accent" /> Scheduled mocks
        </h2>
        {mocks.length === 0 ? (
          <p className="py-6 text-center font-mono text-sm text-muted-foreground">
            // nothing scheduled yet. Add your first mock above.
          </p>
        ) : (
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <MockList
              title={`Upcoming · ${upcoming.length}`}
              items={upcoming}
              nextId={next?.id}
              onEdit={startEdit}
              onDone={(id) =>
                setMocks((l) => l.map((m) => (m.id === id ? { ...m, done: true } : m)))
              }
              onDelete={(id) => {
                setMocks((l) => l.filter((m) => m.id !== id));
                if (editingId === id) resetForm();
              }}
            />
            <MockList
              title={`Done or past · ${past.length}`}
              items={past}
              muted
              onEdit={startEdit}
              onUndo={(id) =>
                setMocks((l) => l.map((m) => (m.id === id ? { ...m, done: false } : m)))
              }
              onDelete={(id) => {
                setMocks((l) => l.filter((m) => m.id !== id));
                if (editingId === id) resetForm();
              }}
            />
          </div>
        )}
      </section>
    </div>
  );
}

function CountdownCard({
  next,
  now,
  loaded,
}: {
  next: MockEntry | null;
  now: number;
  loaded: boolean;
}) {
  const c = next && now ? countdown(next.at, now) : null;
  const units = c
    ? [
        { label: "Days", value: c.days },
        { label: "Hours", value: c.hours },
        { label: "Minutes", value: c.minutes },
      ]
    : [];

  return (
    <section
      className="glass flex flex-col gap-4 rounded-2xl p-5"
      aria-label="Countdown to next mock"
      aria-live="polite"
    >
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Hourglass className="h-5 w-5 text-primary" /> Next mock countdown
      </h2>
      {!loaded || !now ? (
        <div className="h-40 animate-pulse rounded-xl bg-surface-raised/60" />
      ) : next && c ? (
        <>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-accent">Up next</p>
            <p className="mt-1 text-xl font-bold">{next.topic}</p>
            <p className="font-mono text-sm text-muted-foreground">{fmtWhen(next.at)}</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {units.map((u) => (
              <div
                key={u.label}
                className="rounded-xl border border-primary/30 bg-background/50 p-4 text-center"
              >
                <p className="font-mono text-4xl font-bold tabular-nums text-primary sm:text-5xl">
                  {String(u.value).padStart(2, "0")}
                </p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-muted-foreground">
                  {u.label}
                </p>
              </div>
            ))}
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            {c.days === 0 && c.hours === 0 ? (
              <span className="text-warning">Starting soon. Get your notes and water ready.</span>
            ) : (
              <>
                <span className="text-primary">{String(c.seconds).padStart(2, "0")}s</span> ·
                updates live
              </>
            )}
          </p>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border p-8 text-center">
          <div className="grid grid-cols-3 gap-3 opacity-40">
            {["Days", "Hours", "Minutes"].map((l) => (
              <div key={l} className="rounded-xl border border-border px-4 py-3">
                <p className="font-mono text-3xl font-bold">--</p>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{l}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 font-mono text-sm text-muted-foreground">
            // no upcoming mock. Confirm one to start the countdown.
          </p>
        </div>
      )}
    </section>
  );
}

function MockList({
  title,
  items,
  nextId,
  muted,
  onEdit,
  onDone,
  onUndo,
  onDelete,
}: {
  title: string;
  items: MockEntry[];
  nextId?: string | undefined;
  muted?: boolean;
  onEdit: (m: MockEntry) => void;
  onDone?: (id: string) => void;
  onUndo?: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-4 text-center font-mono text-xs text-muted-foreground">
          // none
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((m) => (
            <li
              key={m.id}
              className={cn(
                "flex items-center gap-3 rounded-xl border bg-background/40 p-3",
                m.id === nextId ? "border-primary/50" : "border-border",
              )}
            >
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "truncate text-sm font-semibold",
                    muted && "text-muted-foreground",
                    m.done && "line-through",
                  )}
                >
                  {m.topic}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  {fmtWhen(m.at)}
                  {m.done ? " · done" : ""}
                </p>
              </div>
              {onDone && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onDone(m.id)}
                  aria-label={`Mark ${m.topic} done`}
                >
                  <Check />
                </Button>
              )}
              {onUndo && m.done && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onUndo(m.id)}
                  aria-label={`Undo done for ${m.topic}`}
                >
                  <RotateCcw />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onEdit(m)}
                aria-label={`Edit ${m.topic}`}
              >
                <Pencil />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onDelete(m.id)}
                aria-label={`Delete ${m.topic}`}
                className="hover:text-destructive"
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
