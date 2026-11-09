import { ExternalLink, StickyNote, Trash2 } from "lucide-react";
import { DSA_SECTIONS } from "@/data/dsa-sheet";
import type { DsaQuestion, SolvedMap } from "@/lib/dsa";
import { saveQuestionNote, type QuestionNotesMap } from "@/lib/question-notes";
import { usePersistentState } from "@/lib/storage";
import { useActivity } from "@/lib/activity";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

export const QUESTION_LOOKUP: Record<string, { q: DsaQuestion; section: string }> = Object.fromEntries(
  DSA_SECTIONS.flatMap((s) => s.questions.map((q) => [q.id, { q, section: s.title }] as const)),
);

export function useQuestionNotes() {
  return usePersistentState<QuestionNotesMap>("dsa-question-notes", {});
}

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

  return (
    <Sheet open={!!entry} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-4 overflow-y-auto border-border bg-popover sm:max-w-xl">
        {entry && questionId && (
          <>
            <SheetHeader className="space-y-1 text-left">
              <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                #{entry.q.no} · {entry.section}
              </span>
              <SheetTitle className="pr-6 text-lg">{entry.q.title}</SheetTitle>
              <SheetDescription className="flex flex-wrap items-center gap-2 font-mono text-xs">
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
              </SheetDescription>
            </SheetHeader>

            <label className="glass flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2">
              <Checkbox
                checked={!!solved[questionId]}
                onCheckedChange={(v) => toggleSolved(v === true)}
                className="h-5 w-5 rounded-md"
              />
              <span className="text-sm">{solved[questionId] ? "Solved" : "Mark as solved"}</span>
            </label>

            <div className="space-y-1.5">
              <Label htmlFor="qnote-text" className="flex items-center gap-2">
                <StickyNote className="h-4 w-4 text-primary" /> My important notes
              </Label>
              <Textarea
                id="qnote-text"
                value={note?.text ?? ""}
                onChange={(e) => edit({ text: e.target.value })}
                rows={9}
                placeholder={"Key idea / intuition\nApproach: brute → better → optimal\nTime & space complexity\nEdge cases I missed"}
                className="bg-background/60"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qnote-code">My solution (optional)</Label>
              <Textarea
                id="qnote-code"
                value={note?.code ?? ""}
                onChange={(e) => edit({ code: e.target.value })}
                rows={10}
                spellCheck={false}
                placeholder={"class Solution {\n    public int solve(int[] nums) {\n        // ...\n    }\n}"}
                className="bg-background/60 font-mono text-xs"
              />
            </div>

            <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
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
      </SheetContent>
    </Sheet>
  );
}
