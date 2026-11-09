import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BookOpen, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SEED_NOTES, NOTE_CATEGORIES, type Note } from "@/data/notes-seed";
import { newId, usePersistentState } from "@/lib/storage";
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
        content: "Searchable algorithm summaries and Java / Spring Boot snippets with one-click copy.",
      },
      { property: "og:title", content: "Key Notes Repository | DevPulse" },
      { property: "og:description", content: "Quick algorithm summaries and code templates: KMP, Dijkstra, sliding window and more." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotesPage,
});

function NotesPage() {
  const [notes, setNotes] = usePersistentState<Note[]>("notes", SEED_NOTES);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [expanded, setExpanded] = useState<string | null>(null);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(notes.map((n) => n.category)))],
    [notes],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter((n) => category === "All" || n.category === category)
      .filter((n) =>
        !q
          ? true
          : `${n.title} ${n.summary} ${n.category} ${n.tags.join(" ")} ${n.code}`.toLowerCase().includes(q),
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [notes, query, category]);

  const remove = (id: string) => {
    setNotes((ns) => ns.filter((n) => n.id !== id));
    toast("Note deleted");
  };

  return (
    <div className="space-y-4">
      <section className="glass flex flex-col gap-3 rounded-xl p-4 md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-content-center rounded-lg bg-accent/15 text-accent">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Key Notes</h2>
            <p className="font-mono text-xs text-muted-foreground">{notes.length} notes in your knowledge base</p>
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
        <AddNoteDialog onAdd={(n) => setNotes((ns) => [n, ...ns])} />
      </section>

      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-full border px-3 py-1 font-mono text-xs transition-colors",
              category === c
                ? "border-primary bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:border-accent hover:text-accent",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="glass rounded-xl p-10 text-center font-mono text-sm text-muted-foreground">
          // nothing found — add a new note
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
                <p className="text-sm text-muted-foreground">{n.summary}</p>
                {n.code && (
                  <CodeBlock code={n.code} language={n.language} maxHeight={isOpen ? undefined : "11rem"} />
                )}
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
  );
}

function AddNoteDialog({ onAdd }: { onAdd: (n: Note) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(NOTE_CATEGORIES[0] ?? "Other");
  const [summary, setSummary] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("java");
  const [tags, setTags] = useState("");

  const reset = () => {
    setTitle("");
    setSummary("");
    setCode("");
    setTags("");
    setLanguage("java");
    setCategory(NOTE_CATEGORIES[0] ?? "Other");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({
      id: newId(),
      title: title.trim(),
      category,
      summary: summary.trim(),
      code: code.replace(/\s+$/, ""),
      language,
      tags: tags
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean),
      createdAt: Date.now(),
    });
    toast.success("Note saved");
    reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="neon">
          <Plus /> New note
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl border-border bg-popover">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-mono">new Note()</DialogTitle>
            <DialogDescription>Save an algorithm summary or a code template.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="note-title">Title</Label>
              <Input id="note-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Topological Sort (Kahn's)" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note-category">Subject</Label>
              <select
                id="note-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                {NOTE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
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
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="note-summary">Summary</Label>
              <Textarea id="note-summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} placeholder="Key idea, complexity, when to use it" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="note-code">Code snippet</Label>
              <Textarea
                id="note-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={8}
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
            <Button type="submit" variant="neon" disabled={!title.trim()}>
              Save note
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
