import { useEffect, useMemo, useRef, useState } from "react";
import { Flame, Search, StickyNote } from "lucide-react";
import avatar from "@/assets/yogesh-avatar.jpg.asset.json";
import { DSA_SECTIONS } from "@/data/dsa-sheet";
import type { SolvedMap } from "@/lib/dsa";
import { useActivity } from "@/lib/activity";
import { computeStreak } from "@/lib/streak";
import { usePersistentState } from "@/lib/storage";
import { hasQuestionNote } from "@/lib/question-notes";
import { QUESTION_LOOKUP, QuestionNotesSheet, useQuestionNotes } from "@/components/QuestionNotesSheet";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

const AVATAR_URL: string | undefined = (avatar as { url?: string } | undefined)?.url;
const ALL_QUESTIONS = DSA_SECTIONS.flatMap((s) => s.questions);

export function TopBar() {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [solved] = usePersistentState<SolvedMap>("dsa-solved", {});
  const [notes] = useQuestionNotes();
  const { days } = useActivity();
  const [streak, setStreak] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setStreak(computeStreak(days, new Date())), [days]);

  // Press "/" anywhere to jump to search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === "/" && !(t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable))) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_QUESTIONS.filter((x) => `${x.title} ${x.lc ?? ""} ${x.pattern ?? ""}`.toLowerCase().includes(q)).slice(0, 8);
  }, [query]);

  const open = (id: string) => {
    setOpenId(id);
    setQuery("");
    inputRef.current?.blur();
  };

  const showList = focused && query.trim() !== "";

  return (
    <header className="theme-fade sticky top-0 z-30 border-b border-border bg-background/75 backdrop-blur-xl">
      <div className="mx-auto grid h-16 w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 md:px-6">
        <div className="relative min-w-0 max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter" && results[active]) {
                open(results[active].id);
              } else if (e.key === "Escape") {
                setQuery("");
              }
            }}
            placeholder="Search DSA questions, LC number, pattern…"
            aria-label="Search DSA questions"
            className="h-10 w-full rounded-xl border border-input bg-surface pl-9 pr-10 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-accent focus:ring-2 focus:ring-accent/25"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground sm:block">
            /
          </kbd>

          {showList && (
            <div className="absolute left-0 right-0 top-12 z-40 overflow-hidden rounded-xl border border-border bg-popover shadow-xl">
              {results.length === 0 ? (
                <p className="px-4 py-3 text-sm text-muted-foreground">No question matches “{query.trim()}”.</p>
              ) : (
                <ul role="listbox" aria-label="Matching questions">
                  {results.map((q, i) => (
                    <li key={q.id} role="option" aria-selected={i === active}>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => open(q.id)}
                        onMouseEnter={() => setActive(i)}
                        className={cn(
                          "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm",
                          i === active ? "bg-sidebar-accent" : "hover:bg-muted",
                        )}
                      >
                        <span
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full",
                            solved[q.id] ? "bg-primary" : "border border-muted-foreground/60",
                          )}
                          title={solved[q.id] ? "Solved" : "Not solved yet"}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{q.title}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {QUESTION_LOOKUP[q.id]?.section}
                          </span>
                        </span>
                        {hasQuestionNote(notes, q.id) && <StickyNote className="h-3.5 w-3.5 shrink-0 text-primary" />}
                        {q.lc != null && (
                          <span className="shrink-0 font-mono text-xs text-muted-foreground">LC {q.lc}</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="border-t border-border bg-muted/50 px-4 py-1.5 text-[11px] text-muted-foreground">
                Enter opens the notes window for that question
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className="hidden items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-sm sm:flex"
            title="Coding streak"
          >
            <Flame className="h-4 w-4 text-warning" />
            <span className="font-mono font-semibold tabular-nums">{streak}</span>
            <span className="text-xs text-muted-foreground">day{streak === 1 ? "" : "s"}</span>
          </div>
          <ThemeToggle />
          <div className="flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-1 sm:pr-3">
            {AVATAR_URL ? (
              <img
                src={AVATAR_URL}
                alt="Yogesh Ganesh Gawande"
                className="h-8 w-8 rounded-full object-cover ring-2 ring-primary/70"
              />
            ) : (
              <span className="grid h-8 w-8 place-content-center rounded-full bg-muted font-mono text-xs font-bold text-primary">
                YG
              </span>
            )}
            <span className="hidden text-sm font-medium sm:inline">Yogesh G.</span>
          </div>
        </div>
      </div>
      <QuestionNotesSheet questionId={openId} onOpenChange={(o) => !o && setOpenId(null)} />
    </header>
  );
}
