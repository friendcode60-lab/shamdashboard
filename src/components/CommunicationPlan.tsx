import { useState } from "react";
import { CalendarCheck, Clock, Flag, Trophy } from "lucide-react";
import { ALL_PLAN_DAYS, COMMUNICATION_PLAN, KIND_LABEL } from "@/data/communication-plan";
import {
  countDone,
  levelOfDay,
  nextDay,
  toggleDay,
  type DayKind,
  type DoneDays,
} from "@/lib/curriculum";
import { usePersistentState } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

const KIND_STYLE: Record<DayKind, string> = {
  workplace: "border-accent/40 text-accent",
  code: "border-primary/40 text-primary",
  star: "border-warning/40 text-warning",
  drill: "border-border text-foreground",
};

function KindBadge({ kind }: { kind: DayKind }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px]",
        KIND_STYLE[kind],
      )}
    >
      {KIND_LABEL[kind]}
    </span>
  );
}

/** 70-day, 7-level speaking plan with a saved tick for each finished day. */
export function CommunicationPlan() {
  const [done, setDone] = usePersistentState<DoneDays>("english-70day", {});
  const [picked, setPicked] = useState<number | null>(null);
  const overall = countDone(ALL_PLAN_DAYS, done);
  const upNext = nextDay(ALL_PLAN_DAYS, done);
  const levelNo = picked ?? (upNext ? levelOfDay(upNext.day) : COMMUNICATION_PLAN.length);
  const level = COMMUNICATION_PLAN[levelNo - 1] ?? COMMUNICATION_PLAN[0]!;
  const levelDone = countDone(level.days, done);

  const toggle = (day: number) => setDone((d) => toggleDay(d, day));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <section className="glass flex flex-col gap-3 rounded-2xl p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <CalendarCheck className="h-5 w-5 text-primary" /> 70-day communication plan
          </h2>
          <p className="text-sm text-muted-foreground">
            Seven levels, ten days each: workplace fluency, explaining code, STAR answers and
            interview drills.
          </p>
          <div className="flex items-end justify-between">
            <p className="font-mono text-3xl font-bold text-primary">
              {overall.done}
              <span className="text-base text-muted-foreground"> / {overall.total} days</span>
            </p>
            <p className="font-mono text-sm text-muted-foreground">{overall.percent}%</p>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-background/80">
            <div
              className="bg-gradient-neon h-full transition-[width] duration-500"
              style={{ width: `${overall.percent}%` }}
            />
          </div>
        </section>

        <section className="glass flex flex-col gap-3 rounded-2xl p-5">
          {upNext ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-accent">
                  Up next · Day {upNext.day} · Level {levelOfDay(upNext.day)}
                </p>
                <KindBadge kind={upNext.kind} />
              </div>
              <p className="text-lg font-bold">{upNext.title}</p>
              <p className="text-sm">{upNext.task}</p>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="neon" size="sm" onClick={() => toggle(upNext.day)}>
                  <Flag /> Mark Day {upNext.day} done
                </Button>
                <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" /> ~{upNext.minutes} min
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <Trophy className="h-8 w-8 text-warning" />
              <p className="text-lg font-bold">All 70 days complete!</p>
              <p className="text-sm text-muted-foreground">
                Keep the habit going with a mock interview every week.
              </p>
            </div>
          )}
        </section>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Levels">
        {COMMUNICATION_PLAN.map((l) => {
          const p = countDone(l.days, done);
          const on = l.level === level.level;
          return (
            <button
              key={l.level}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setPicked(l.level)}
              className={cn(
                "flex min-w-[7.5rem] shrink-0 flex-col gap-1 rounded-xl border px-3 py-2 text-left transition-colors",
                on
                  ? "border-primary bg-primary/10"
                  : "border-border bg-background/40 hover:border-primary/50",
              )}
            >
              <span className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-accent">
                Level {l.level}
                {p.done === p.total && (
                  <Trophy className="h-3.5 w-3.5 text-warning" aria-label="complete" />
                )}
              </span>
              <span className="truncate text-xs font-semibold">{l.title}</span>
              <span className="h-1 overflow-hidden rounded-full bg-muted">
                <span
                  className="bg-gradient-neon block h-full"
                  style={{ width: `${p.percent}%` }}
                />
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {p.done}/{p.total}
              </span>
            </button>
          );
        })}
      </div>

      <section className="glass flex flex-col gap-3 rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-accent">
              Level {level.level} · Days {level.days[0]?.day}–{level.days.at(-1)?.day}
            </p>
            <h3 className="text-lg font-bold">{level.title}</h3>
            <p className="text-sm text-muted-foreground">{level.goal}</p>
          </div>
          <span className="font-mono text-sm text-muted-foreground">
            <span className="text-primary">{levelDone.done}</span>/{levelDone.total} done
          </span>
        </div>
        <ul className="flex flex-col gap-2">
          {level.days.map((d) => {
            const checked = !!done[d.day];
            return (
              <li
                key={d.day}
                className={cn(
                  "flex items-start gap-3 rounded-xl border bg-background/40 p-3 transition-colors",
                  upNext?.day === d.day ? "border-primary/50" : "border-border",
                )}
              >
                <Checkbox
                  id={`plan-day-${d.day}`}
                  checked={checked}
                  onCheckedChange={() => toggle(d.day)}
                  className="mt-0.5"
                  aria-label={`Day ${d.day} done`}
                />
                <label htmlFor={`plan-day-${d.day}`} className="min-w-0 flex-1 cursor-pointer">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      Day {String(d.day).padStart(2, "0")}
                    </span>
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        checked && "text-muted-foreground line-through",
                      )}
                    >
                      {d.title}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 block text-sm",
                      checked ? "text-muted-foreground" : "text-foreground/85",
                    )}
                  >
                    {d.task}
                  </span>
                </label>
                <div className="hidden flex-col items-end gap-1 sm:flex">
                  <KindBadge kind={d.kind} />
                  <span className="font-mono text-[10px] text-muted-foreground">
                    ~{d.minutes} min
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
