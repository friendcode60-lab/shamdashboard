import { useRef, type KeyboardEvent } from "react";
import { Code2, ExternalLink, StickyNote, Trash2 } from "lucide-react";
import { DSA_SECTIONS } from "@/data/dsa-sheet";
import type { DsaQuestion, SolvedMap } from "@/lib/dsa";
import { saveQuestionNote, type QuestionNotesMap } from "@/lib/question-notes";
import { usePersistentState } from "@/lib/storage";
import { useActivity } from "@/lib/activity";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

export const QUESTION_LOOKUP: Record<string, { q: DsaQuestion; section: string }> = Object.fromEntries(
  DSA_SECTIONS.flatMap((s) => s.questions.map((q) => [q.id, { q, section: s.title }] as const)),
);

export function useQuestionNotes() {
  return usePersistentState<QuestionNotesMap>("dsa-question-notes", {});
}

/** Make Tab insert spaces instead of leaving the box, so code can be indented. */
function handleTab(e: KeyboardEvent<HTMLTextAreaElement>, onChange: (v: string) => void) {
  if (e.key !== "Tab" || e.shiftKey) return;
  e.preventDefault();
  const el = e.currentTarget;
  const { selectionStart: s, selectionEnd: end, value } = el;
  const next = value.slice(0, s) + "    " + value.slice(end);
  onChange(next);
  requestAnimationFrame(() => {
    el.selectionStart = el.selectionEnd = s + 4;
  });
}

const paneText =
  "h-full w-full flex-1 resize-none bg-transparent p-4 text-sm leading-relaxed outline-none placeholder:text-muted-foreground/60";

export function QuestionNotesSheet({
  questionId,
  onOpenChange,
}: {
  questionId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [notes, setNotes] = useQuestionNotes();
  const [solved, setSolved] = usePersistentState<SolvedMap>("dsa-solved", {});
  const { markActive } = useActivity();
  const entry = questionId ? QUESTION_LOOKUP[questionId] : undefined;
  const note = questionId ? notes[questionId] : undefined;

  const edit = (patch: { text?: string; code?: string }) => {
    if (!questionId) return;
    setNotes((m) => saveQuestionNote(m, questionId, patch, Date.now()));
  };

  const toggleSolved = (v: boolean) => {
    if (!questionId) return;
    setSolved((prev) => {
      const next = { ...prev };
      if (v) next[questionId] = true;
      else delete next[questionId];
      return next;
    });
    if (v) markActive();
  };

  const codeLines = Math.max(1, (note?.code ?? "").split("\n").length);
  const gutterRef = useRef<HTMLDivElement>(null);

  return (
    <Dialog open={!!entry} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[100dvh] w-screen max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 bg-background p-0 sm:rounded-none">
        {entry && questionId && (
          <>
            {/* Header */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-popover px-4 py-3 pr-12">
              <div className="min-w-0 flex-1">
                <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                  #{entry.q.no} · {entry.section}
                </span>
                <DialogTitle className="truncate text-base font-semibold sm:text-lg">{entry.q.title}</DialogTitle>
                <DialogDescription className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  {entry.q.lc != null && <span>LC {entry.q.lc}</span>}
                  <a
                    href={entry.q.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-accent hover:underline"
                  >
                    Open on {entry.q.platform} <ExternalLink className="h-3 w-3" />
                  </a>
                  {entry.q.pattern && (
                    <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent">{entry.q.pattern}</span>
                  )}
                </DialogDescription>
              </div>
              <label className="glass flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5">
                <Checkbox
                  checked={!!solved[questionId]}
                  onCheckedChange={(v) => toggleSolved(v === true)}
                  className="h-4 w-4 rounded"
                />
                <span className="text-sm">{solved[questionId] ? "Solved" : "Mark as solved"}</span>
              </label>
            </div>

            {/* Two panes: notes left, code right */}
            <div className="grid min-h-0 flex-1 grid-rows-2 md:grid-cols-[2fr_3fr] md:grid-rows-1">
              <section className="flex min-h-0 flex-col border-b border-border md:border-b-0 md:border-r">
                <label
                  htmlFor="qnote-text"
                  className="flex items-center gap-2 border-b border-border bg-card/60 px-4 py-2 font-mono text-xs uppercase tracking-wider text-muted-foreground"
                >
                  <StickyNote className="h-3.5 w-3.5 text-primary" /> Theory · Pseudocode · Key points
                </label>
                <textarea
                  id="qnote-text"
                  value={note?.text ?? ""}
                  onChange={(e) => edit({ text: e.target.value })}
                  placeholder={
                    "Key idea / intuition\n\nApproach: brute → better → optimal\n\nPseudocode:\n  1. ...\n  2. ...\n\nTime: O(?)  Space: O(?)\n\nEdge cases I missed"
                  }
                  className={paneText}
                />
              </section>

              <section className="flex min-h-0 flex-col">
                <label
                  htmlFor="qnote-code"
                  className="flex items-center gap-2 border-b border-border bg-card/60 px-4 py-2 font-mono text-xs uppercase tracking-wider text-muted-foreground"
                >
                  <Code2 className="h-3.5 w-3.5 text-accent" /> Solution.java
                  <span className="ml-auto normal-case tracking-normal text-muted-foreground/70">Tab = indent</span>
                </label>
                <div className="flex min-h-0 flex-1 overflow-hidden bg-card/30">
                  <div
                    ref={gutterRef}
                    aria-hidden
                    className="select-none overflow-hidden pb-10 pt-4 pl-3 pr-2 text-right font-mono text-xs leading-relaxed text-muted-foreground/50"
                  >
                    {Array.from({ length: codeLines }, (_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                  </div>
                  <textarea
                    id="qnote-code"
                    value={note?.code ?? ""}
                    onChange={(e) => edit({ code: e.target.value })}
                    onKeyDown={(e) => handleTab(e, (v) => edit({ code: v }))}
                    onScroll={(e) => {
                      if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                    }}
                    spellCheck={false}
                    wrap="off"
                    placeholder={"class Solution {\n    public int solve(int[] nums) {\n        // ...\n    }\n}"}
                    className="h-full flex-1 resize-none overflow-auto bg-transparent py-4 pr-4 font-mono text-xs leading-relaxed outline-none placeholder:text-muted-foreground/60"
                  />
                </div>
              </section>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-border bg-popover px-4 py-2">
              <span className="font-mono text-xs text-muted-foreground">
                {note ? `// auto-saved ${new Date(note.updatedAt).toLocaleString()}` : "// notes save as you type"}
              </span>
              {note && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => edit({ text: "", code: "" })}
                >
                  <Trash2 /> Clear notes
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
