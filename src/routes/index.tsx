import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  ExternalLink,
  FileText,
  ListChecks,
  Percent,
  RotateCcw,
  Search,
  StickyNote,
} from "lucide-react";
import { QuestionNotesSheet, useQuestionNotes } from "@/components/QuestionNotesSheet";
import { hasQuestionNote, type QuestionNotesMap } from "@/lib/question-notes";
import { DSA_SECTIONS } from "@/data/dsa-sheet";
import sheetPdf from "@/assets/striver-a2z-dsa-sheet-yogesh.pdf.asset.json";
import {
  COMPANIES,
  computeProgress,
  filterQuestions,
  type DsaFilters,
  type DsaQuestion,
  type DsaSection,
  type Platform,
  type SolvedMap,
} from "@/lib/dsa";
import { usePersistentState } from "@/lib/storage";
import { useActivity } from "@/lib/activity";
import { CodingSync } from "@/components/CodingSync";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "A2Z DSA Tracker | DevPulse" },
      {
        name: "description",
        content: "Track all 553 Striver A2Z DSA sheet problems with LeetCode numbers, practice links and company tags.",
      },
      { property: "og:title", content: "A2Z DSA Tracker | DevPulse" },
      {
        property: "og:description",
        content: "553 A2Z + 2026 interview-pattern problems with live solved / remaining progress.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DsaTracker,
});

const ALL = DSA_SECTIONS.flatMap((s) => s.questions);
const A2Z = DSA_SECTIONS.filter((s) => !s.appendix).flatMap((s) => s.questions);
const EXTRA = DSA_SECTIONS.filter((s) => s.appendix).flatMap((s) => s.questions);

const DEFAULT_FILTERS: DsaFilters = { query: "", status: "all", platform: "all", company: "all" };

function DsaTracker() {
  const [solved, setSolved] = usePersistentState<SolvedMap>("dsa-solved", {});
  const [open, setOpen] = usePersistentState<string[]>("dsa-open-sections", DSA_SECTIONS.slice(0, 1).map((s) => s.id));
  const [filters, setFilters] = useState<DsaFilters>(DEFAULT_FILTERS);
  const [qNotes] = useQuestionNotes();
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const { markActive } = useActivity();

  const overall = useMemo(() => computeProgress(ALL, solved), [solved]);
  const a2z = useMemo(() => computeProgress(A2Z, solved), [solved]);
  const extra = useMemo(() => computeProgress(EXTRA, solved), [solved]);

  const filtering =
    filters.query.trim() !== "" || filters.status !== "all" || filters.platform !== "all" || filters.company !== "all";

  const toggle = (id: string, value: boolean) => {
    setSolved((prev) => {
      const next = { ...prev };
      if (value) next[id] = true;
      else delete next[id];
      return next;
    });
    if (value) markActive();
  };

  const toggleSection = (id: string) =>
    setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  return (
    <div className="space-y-4">
      <CodingSync />
      {/* Progress dashboard */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<ListChecks className="h-5 w-5 text-accent" />} label="Total Problems" value={overall.total} sub={`${A2Z.length} A2Z + ${EXTRA.length} extra`} />
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5 text-primary" />}
          label="Solved"
          value={overall.solved}
          sub={`A2Z ${a2z.solved} · Extra ${extra.solved}`}
          accent
          pop
        />
        <StatCard icon={<CircleDashed className="h-5 w-5 text-warning" />} label="Remaining" value={overall.remaining} sub="keep pushing" pop />
        <div className="glass col-span-2 rounded-xl p-4 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
              <Percent className="h-4 w-4 text-primary" /> Progress
            </span>
            <span key={overall.percent} className="animate-count-pop font-mono text-2xl font-bold tabular-nums text-primary">
              {overall.percent}%
            </span>
          </div>
          <ProgressBar percent={overall.percent} className="mt-3 h-3" />
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            dsaCount++ → {overall.solved} / {overall.total}
          </p>
        </div>
      </section>

      {/* Toolbar */}
      <section className="glass flex flex-col gap-3 rounded-xl p-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.query}
            onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
            placeholder="Search question, LC # or pattern…"
            className="bg-background/60 pl-9 font-mono"
            aria-label="Search questions"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <FilterSelect
            label="Status"
            value={filters.status}
            onChange={(v) => setFilters((f) => ({ ...f, status: v as DsaFilters["status"] }))}
            options={[
              ["all", "All status"],
              ["unsolved", "Unsolved"],
              ["solved", "Solved"],
            ]}
          />
          <FilterSelect
            label="Platform"
            value={filters.platform}
            onChange={(v) => setFilters((f) => ({ ...f, platform: v as Platform | "all" }))}
            options={[
              ["all", "All platforms"],
              ["LeetCode", "LeetCode"],
              ["GFG", "GeeksforGeeks"],
              ["TakeUForward", "TakeUForward"],
            ]}
          />
          <FilterSelect
            label="Company"
            value={filters.company}
            onChange={(v) => setFilters((f) => ({ ...f, company: v }))}
            options={[["all", "All companies"], ...COMPANIES.map((c) => [c, c] as [string, string])]}
          />
          {filtering && (
            <Button variant="ghost" size="sm" onClick={() => setFilters(DEFAULT_FILTERS)}>
              Clear
            </Button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="glass" size="sm" onClick={() => setOpen(DSA_SECTIONS.map((s) => s.id))}>
            Expand all
          </Button>
          <Button variant="glass" size="sm" onClick={() => setOpen([])}>
            Collapse all
          </Button>
          <Button variant="cyan" size="sm" asChild>
            <a href={sheetPdf.url} target="_blank" rel="noreferrer">
              <FileText /> View sheet PDF
            </a>
          </Button>
          <ResetButton onReset={() => setSolved({})} disabled={overall.solved === 0} />
        </div>
      </section>

      {/* Sections */}
      <div className="space-y-3">
        {DSA_SECTIONS.map((section) => {
          const visible = filterQuestions(section.questions, solved, filters);
          if (filtering && visible.length === 0) return null;
          return (
            <SectionCard
              key={section.id}
              section={section}
              questions={visible}
              solved={solved}
              open={filtering || open.includes(section.id)}
              onToggleOpen={() => toggleSection(section.id)}
              onToggle={toggle}
              notes={qNotes}
              onOpenNotes={setNoteFor}
            />
          );
        })}
        {filtering && DSA_SECTIONS.every((s) => filterQuestions(s.questions, solved, filters).length === 0) && (
          <p className="glass rounded-xl p-8 text-center font-mono text-sm text-muted-foreground">
            // no questions match these filters
          </p>
        )}
      </div>

      <QuestionNotesSheet questionId={noteFor} onOpenChange={(o) => !o && setNoteFor(null)} />
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  accent,
  pop,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  sub: string;
  accent?: boolean;
  pop?: boolean;
}) {
  return (
    <div className={cn("glass rounded-xl p-4", accent && "glow-neon")}>
      <span className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
        {icon} {label}
      </span>
      <p
        key={pop ? value : undefined}
        className={cn(
          "mt-2 inline-block font-mono text-3xl font-bold tabular-nums",
          accent && "text-primary",
          pop && "animate-count-pop",
        )}
      >
        {value}
      </p>
      <p className="mt-1 font-mono text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function ProgressBar({ percent, className }: { percent: number; className?: string }) {
  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-background/80", className)}>
      <div
        className="bg-gradient-neon h-full rounded-full shadow-[var(--glow-neon)] transition-[width] duration-500"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 rounded-md border border-input bg-background/60 px-2 font-mono text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
    >
      {options.map(([v, l]) => (
        <option key={v} value={v} className="bg-popover">
          {l}
        </option>
      ))}
    </select>
  );
}

function ResetButton({ onReset, disabled }: { onReset: () => void; disabled: boolean }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" disabled={disabled} className="text-muted-foreground hover:text-destructive">
          <RotateCcw /> Reset
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-mono">Reset all DSA progress?</AlertDialogTitle>
          <AlertDialogDescription>
            This unticks every solved question. It can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onReset} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            Reset progress
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function SectionCard({
  section,
  questions,
  solved,
  open,
  onToggleOpen,
  onToggle,
  notes,
  onOpenNotes,
}: {
  section: DsaSection;
  questions: DsaQuestion[];
  solved: SolvedMap;
  open: boolean;
  onToggleOpen: () => void;
  onToggle: (id: string, v: boolean) => void;
  notes: QuestionNotesMap;
  onOpenNotes: (id: string) => void;
}) {
  const p = computeProgress(section.questions, solved);
  const complete = p.total > 0 && p.solved === p.total;
  return (
    <section className={cn("glass overflow-hidden rounded-xl", section.appendix && "border-accent/40")}>
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-raised/40"
      >
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={cn("text-sm font-semibold md:text-base", complete && "text-primary")}>{section.title}</h2>
            {section.appendix && (
              <span className="rounded border border-accent/50 px-1.5 py-0.5 font-mono text-[10px] uppercase text-accent">
                not in A2Z
              </span>
            )}
            {complete && <CheckCircle2 className="h-4 w-4 text-primary" />}
          </div>
          <ProgressBar percent={p.percent} className="mt-2 h-1.5 max-w-md" />
        </div>
        <span className="shrink-0 font-mono text-sm tabular-nums text-muted-foreground">
          <span className="text-primary">{p.solved}</span>/{p.total}
        </span>
      </button>

      {open && (
        <ul className="divide-y divide-border border-t border-border">
          {questions.map((q) => (
            <QuestionRow
              key={q.id}
              q={q}
              checked={!!solved[q.id]}
              onToggle={onToggle}
              hasNote={hasQuestionNote(notes, q.id)}
              onOpenNotes={() => onOpenNotes(q.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

const PLATFORM_STYLE: Record<Platform, string> = {
  LeetCode: "border-warning/50 text-warning hover:bg-warning/10",
  GFG: "border-primary/50 text-primary hover:bg-primary/10",
  TakeUForward: "border-accent/50 text-accent hover:bg-accent/10",
};
const PLATFORM_LABEL: Record<Platform, string> = { LeetCode: "LeetCode", GFG: "GFG", TakeUForward: "TUF" };

function QuestionRow({
  q,
  checked,
  onToggle,
  hasNote,
  onOpenNotes,
}: {
  q: DsaQuestion;
  checked: boolean;
  onToggle: (id: string, v: boolean) => void;
  hasNote: boolean;
  onOpenNotes: () => void;
}) {
  return (
    <li
      className={cn(
        "grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 px-4 py-2.5 transition-colors hover:bg-surface-raised/30 md:grid-cols-[auto_2.5rem_1fr_4rem_6.5rem_15rem]",
        checked && "bg-primary/5",
      )}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={(v) => onToggle(q.id, v === true)}
        className="h-5 w-5 rounded-md"
        aria-label={`Mark "${q.title}" as solved`}
      />
      <span className="hidden font-mono text-xs text-muted-foreground md:block">#{q.no}</span>
      <button
        type="button"
        onClick={onOpenNotes}
        title="Open my notes for this question"
        className="group/title flex min-w-0 items-center gap-2 text-left"
      >
        <span
          className={cn(
            "text-sm group-hover/title:text-accent group-hover/title:underline",
            checked && "text-muted-foreground line-through decoration-primary/60",
          )}
        >
          {q.title}
        </span>
        {q.pattern && (
          <span className="rounded bg-accent/10 px-1.5 py-0.5 font-mono text-[10px] text-accent">{q.pattern}</span>
        )}
        <StickyNote
          aria-label={hasNote ? "Has notes" : "Add notes"}
          className={cn(
            "h-3.5 w-3.5 shrink-0 transition-opacity",
            hasNote ? "text-primary" : "text-muted-foreground opacity-0 group-hover/title:opacity-100",
          )}
        />
      </button>

      <div className="col-span-2 flex flex-wrap items-center gap-2 pl-8 md:contents">
        <span className="font-mono text-xs tabular-nums text-muted-foreground md:text-right">
          {q.lc != null ? <>LC <span className="text-foreground">{q.lc}</span></> : "—"}
        </span>
        <a
          href={q.url}
          target="_blank"
          rel="noreferrer"
          className={cn(
            "inline-flex w-fit items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] transition-colors",
            PLATFORM_STYLE[q.platform],
          )}
        >
          {PLATFORM_LABEL[q.platform]} <ExternalLink className="h-3 w-3" />
        </a>
        <div className="flex flex-wrap gap-1">
          {q.companies.length === 0 ? (
            <span className="font-mono text-[11px] text-muted-foreground/60">—</span>
          ) : (
            q.companies.map((c) => (
              <span
                key={c}
                className="rounded border border-border bg-background/60 px-1.5 py-0.5 font-mono text-[10px] text-secondary-foreground"
              >
                {c}
              </span>
            ))
          )}
        </div>
      </div>
    </li>
  );
}
