import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BookOpen, Code2, FolderPlus, Layers, Plus, Search, StickyNote, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { SEED_NOTES, NOTE_CATEGORIES, type Note } from "@/data/notes-seed";
import { newId, usePersistentState } from "@/lib/storage";
import { addSubject, allSubjects, countBySubject, normalizeSubject, removeSubject } from "@/lib/subjects";
import { notedQuestionIds } from "@/lib/question-notes";
import { QUESTION_LOOKUP, QuestionNotesSheet, useQuestionNotes } from "@/components/QuestionNotesSheet";
import { CodeBlock } from "@/components/CodeBlock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notes")({
  head: () => ({
    meta: [
      { title: "Key Notes Repository | DevPulse" },
      {
        name: "description",
        content: "Subject-wise notes, DSA question notes and Java / Spring Boot snippets with one-click copy.",
      },
      { property: "og:title", content: "Key Notes Repository | DevPulse" },
      { property: "og:description", content: "Organise notes by subject and keep personal notes for every DSA question." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotesPage,
});

const ALL = "__all";
const DSA = "__dsa";
const NEW_SUBJECT = "__new";

function NotesPage() {
  const [notes, setNotes] = usePersistentState<Note[]>("notes", SEED_NOTES);
  const [savedSubjects, setSavedSubjects] = usePersistentState<string[]>("note-subjects", NOTE_CATEGORIES);
  const [qNotes] = useQuestionNotes();
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState<string>(ALL);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [noteFor, setNoteFor] = useState<string | null>(null);

  const subjects = useMemo(() => allSubjects(savedSubjects, notes), [savedSubjects, notes]);
  const counts = useMemo(() => countBySubject(notes), [notes]);
  const notedIds = useMemo(() => notedQuestionIds(qNotes).filter((id) => QUESTION_LOOKUP[id]), [qNotes]);

  const q = query.trim().toLowerCase();

  const visible = useMemo(
    () =>
      notes
        .filter((n) => subject === ALL || n.category === subject)
        .filter((n) =>
          !q ? true : `${n.title} ${n.summary} ${n.category} ${n.tags.join(" ")} ${n.code}`.toLowerCase().includes(q),
        )
        .sort((a, b) => b.createdAt - a.createdAt),
    [notes, q, subject],
  );

  const visibleQuestionNotes = useMemo(
    () =>
      notedIds.filter((id) => {
        if (!q) return true;
        const { q: question, section } = QUESTION_LOOKUP[id]!;
        const n = qNotes[id]!;
        return `${question.title} ${question.lc ?? ""} ${section} ${n.text} ${n.code}`.toLowerCase().includes(q);
      }),
    [notedIds, qNotes, q],
  );

  const createSubject = (raw: string) => {
    const name = normalizeSubject(raw);
    if (!name) return null;
    setSavedSubjects((list) => addSubject(allSubjects(list, notes), name));
    return subjects.find((s) => s.toLowerCase() === name.toLowerCase()) ?? name;
  };

  const deleteSubject = (name: string) => {
    if ((counts[name] ?? 0) > 0) {
      toast.error(`"${name}" still has notes. Move or delete them first.`);
      return;
    }
    setSavedSubjects((list) => removeSubject(allSubjects(list, notes), name, notes));
    if (subject === name) setSubject(ALL);
    toast(`Subject "${name}" removed`);
  };

  const remove = (id: string) => {
    setNotes((ns) => ns.filter((n) => n.id !== id));
    toast("Note deleted");
  };

  const realSubject = subject !== ALL && subject !== DSA ? subject : undefined;

  return (
    <div className="space-y-4">
      <section className="glass flex flex-col gap-3 rounded-xl p-4 md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-content-center rounded-lg bg-accent/15 text-accent">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Key Notes</h2>
            <p className="font-mono text-xs text-muted-foreground">
              {notes.length} notes · {subjects.length} subjects · {notedIds.length} DSA question notes
            </p>
          </div>
        </div>
        <div className="relative flex-1 md:ml-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="grep notes… (KMP, dijkstra, @Transactional)"
            className="bg-background/60 pl-9 font-mono"
            aria-label="Search notes"
          />
        </div>
        <AddNoteDialog
          subjects={subjects}
          defaultSubject={realSubject}
          onCreateSubject={createSubject}
          onAdd={(n) => {
            setNotes((ns) => [n, ...ns]);
            if (subject !== ALL && subject !== n.category) setSubject(n.category);
          }}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-[15rem_1fr]">
        {/* Subjects */}
        <aside className="glass h-fit space-y-3 rounded-xl p-3">
          <p className="px-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Subjects</p>
          <nav className="flex flex-wrap gap-1 lg:flex-col" aria-label="Note subjects">
            <SubjectButton active={subject === ALL} onClick={() => setSubject(ALL)} icon={<Layers className="h-4 w-4" />} label="All notes" count={notes.length} />
            <SubjectButton
              active={subject === DSA}
              onClick={() => setSubject(DSA)}
              icon={<StickyNote className="h-4 w-4" />}
              label="DSA question notes"
              count={notedIds.length}
              highlight
            />
            <div className="my-1 hidden h-px bg-border lg:block" />
            {subjects.map((s) => (
              <SubjectButton
                key={s}
                active={subject === s}
                onClick={() => setSubject(s)}
                label={s}
                count={counts[s] ?? 0}
                onDelete={(counts[s] ?? 0) === 0 ? () => deleteSubject(s) : undefined}
              />
            ))}
          </nav>
          <AddSubjectForm
            onAdd={(name) => {
              const created = createSubject(name);
              if (created) {
                setSubject(created);
                toast.success(`Subject "${created}" ready`);
              }
            }}
          />
        </aside>

        {/* Content */}
        <div className="min-w-0 space-y-4">
          {subject === DSA ? (
            visibleQuestionNotes.length === 0 ? (
              <p className="glass rounded-xl p-10 text-center font-mono text-sm text-muted-foreground">
                {notedIds.length === 0
                  ? "// no question notes yet — click any question title in the DSA tracker to write notes"
                  : "// no question notes match your search"}
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {visibleQuestionNotes.map((id) => {
                  const { q: question, section } = QUESTION_LOOKUP[id]!;
                  const n = qNotes[id]!;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setNoteFor(id)}
                      className="glass flex flex-col gap-2 rounded-xl p-4 text-left transition-shadow hover:glow-cyan"
                    >
                      <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                        #{question.no} · {section}
                      </span>
                      <h3 className="text-base font-semibold">
                        {question.title}
                        {question.lc != null && (
                          <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">LC {question.lc}</span>
                        )}
                      </h3>
                      {n.text.trim() && (
                        <p className="line-clamp-4 whitespace-pre-line text-sm text-muted-foreground">{n.text}</p>
                      )}
                      <div className="mt-auto flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
                        {n.code.trim() && (
                          <span className="flex items-center gap-1 text-primary">
                            <Code2 className="h-3.5 w-3.5" /> solution saved
                          </span>
                        )}
                        <span className="ml-auto">{new Date(n.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          ) : visible.length === 0 ? (
            <p className="glass rounded-xl p-10 text-center font-mono text-sm text-muted-foreground">
              {realSubject ? `// no notes in ${realSubject} yet — click "New note" to add one` : "// nothing found — add a new note"}
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visible.map((n) => {
                const isOpen = expanded === n.id;
                return (
                  <article key={n.id} className="glass group flex flex-col gap-3 rounded-xl p-4 transition-shadow hover:glow-cyan">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-accent">{n.category}</span>
                        <h3 className="text-base font-semibold">{n.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(n.id)}
                        className="rounded p-1.5 text-muted-foreground opacity-60 transition hover:bg-destructive/15 hover:text-destructive group-hover:opacity-100"
                        aria-label={`Delete ${n.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {n.summary && <p className="whitespace-pre-line text-sm text-muted-foreground">{n.summary}</p>}
                    {n.code && <CodeBlock code={n.code} language={n.language} maxHeight={isOpen ? undefined : "11rem"} />}
                    <div className="mt-auto flex flex-wrap items-center gap-1.5">
                      {n.tags.map((t) => (
                        <span key={t} className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                          #{t}
                        </span>
                      ))}
                      {n.code && n.code.split("\n").length > 9 && (
                        <button
                          type="button"
                          onClick={() => setExpanded(isOpen ? null : n.id)}
                          className="ml-auto font-mono text-xs text-accent hover:underline"
                        >
                          {isOpen ? "collapse" : "expand code"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <QuestionNotesSheet questionId={noteFor} onOpenChange={(o) => !o && setNoteFor(null)} />
    </div>
  );
}

function SubjectButton({
  active,
  onClick,
  label,
  count,
  icon,
  highlight,
  onDelete,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  icon?: React.ReactNode;
  highlight?: boolean;
  onDelete?: (() => void) | undefined;
}) {
  return (
    <div className="group/subj relative">
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg border px-3 py-1.5 text-left font-mono text-xs transition-colors lg:border-transparent",
          active
            ? "border-primary bg-primary/15 text-primary lg:border-primary/40"
            : "border-border text-muted-foreground hover:bg-surface-raised hover:text-foreground",
          highlight && !active && "text-accent",
          onDelete && "lg:pr-8",
        )}
      >
        {icon}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <span className="tabular-nums opacity-70">{count}</span>
      </button>
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Remove subject ${label}`}
          className="absolute right-1.5 top-1/2 hidden -translate-y-1/2 rounded p-1 text-muted-foreground opacity-0 transition hover:text-destructive group-hover/subj:opacity-100 lg:block"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

function AddSubjectForm({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onAdd(name);
        setName("");
      }}
      className="flex gap-1.5 border-t border-border pt-3"
    >
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="New subject (e.g. OS, DBMS)"
        className="h-8 bg-background/60 font-mono text-xs"
        aria-label="New subject name"
      />
      <Button type="submit" size="sm" variant="glass" disabled={!name.trim()} aria-label="Add subject">
        <FolderPlus />
      </Button>
    </form>
  );
}

function AddNoteDialog({
  subjects,
  defaultSubject,
  onCreateSubject,
  onAdd,
}: {
  subjects: string[];
  defaultSubject?: string | undefined;
  onCreateSubject: (name: string) => string | null;
  onAdd: (n: Note) => void;
}) {
  const fallback = defaultSubject ?? subjects[0] ?? "Other";
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(fallback);
  const [newSubject, setNewSubject] = useState("");
  const [summary, setSummary] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("java");
  const [tags, setTags] = useState("");

  const reset = () => {
    setTitle("");
    setSummary("");
    setCode("");
    setTags("");
    setNewSubject("");
    setLanguage("java");
  };

  const onOpenChange = (o: boolean) => {
    if (o) setCategory(defaultSubject ?? subjects[0] ?? "Other");
    setOpen(o);
  };

  const creating = category === NEW_SUBJECT;
  const canSave = !!title.trim() && (!creating || !!newSubject.trim());

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    const finalSubject = creating ? onCreateSubject(newSubject) : category;
    if (!finalSubject) return;
    onAdd({
      id: newId(),
      title: title.trim(),
      category: finalSubject,
      summary: summary.trim(),
      code: code.replace(/\s+$/, ""),
      language,
      tags: tags
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean),
      createdAt: Date.now(),
    });
    toast.success(`Note saved in ${finalSubject}`);
    reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="neon">
          <Plus /> New note
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-border bg-popover">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-mono">new Note()</DialogTitle>
            <DialogDescription>Pick a subject, then write your note or save a code template.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="note-category">Subject</Label>
              <select
                id="note-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                {subjects.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value={NEW_SUBJECT}>+ New subject…</option>
              </select>
            </div>
            <div className="space-y-1.5">
              {creating ? (
                <>
                  <Label htmlFor="note-new-subject">New subject name</Label>
                  <Input
                    id="note-new-subject"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="e.g. Operating Systems"
                    autoFocus
                  />
                </>
              ) : (
                <>
                  <Label htmlFor="note-lang">Code language</Label>
                  <select
                    id="note-lang"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                  >
                    {["java", "sql", "python", "javascript", "yaml", "bash"].map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </>
              )}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="note-title">Title</Label>
              <Input id="note-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Topological Sort (Kahn's)" required />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="note-summary">Notes</Label>
              <Textarea id="note-summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} placeholder="Key idea, important points, complexity, when to use it" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="note-code">Code snippet (optional)</Label>
              <Textarea
                id="note-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={7}
                className="font-mono text-xs"
                placeholder={"public int solve(int[] nums) {\n    // ...\n}"}
                spellCheck={false}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="note-tags">Tags (comma separated)</Label>
              <Input id="note-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="graphs, bfs, O(V+E)" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="neon" disabled={!canSave}>
              Save note
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
