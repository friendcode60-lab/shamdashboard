import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, FolderKanban, Github, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { SEED_PROJECTS, STACK_OPTIONS, type Project, type ProjectStatus } from "@/data/projects-seed";
import { newId, usePersistentState } from "@/lib/storage";
import { useActivity } from "@/lib/activity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: "Project Workspace | DevPulse" },
      {
        name: "description",
        content: "Manage Tixify, Sheti Bandhu and Narmada Digital: task checklists, tech stack and GitHub links.",
      },
      { property: "og:title", content: "Project Workspace | DevPulse" },
      { property: "og:description", content: "Active software projects with task checklists, stack badges and repo links." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProjectsPage,
});

const STATUS_STYLE: Record<ProjectStatus, string> = {
  Active: "border-primary/60 text-primary",
  Planning: "border-warning/60 text-warning",
  Shipped: "border-accent/60 text-accent",
};

function ProjectsPage() {
  const [projects, setProjects] = usePersistentState<Project[]>("projects", SEED_PROJECTS);
  const { markActive } = useActivity();

  const update = (id: string, fn: (p: Project) => Project) =>
    setProjects((ps) => ps.map((p) => (p.id === id ? fn(p) : p)));

  const totalTasks = projects.reduce((n, p) => n + p.tasks.length, 0);
  const doneTasks = projects.reduce((n, p) => n + p.tasks.filter((t) => t.done).length, 0);

  return (
    <div className="space-y-4">
      <section className="glass flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-content-center rounded-lg bg-primary/15 text-primary">
            <FolderKanban className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Project Workspace</h2>
            <p className="font-mono text-xs text-muted-foreground">
              {projects.length} projects · {doneTasks}/{totalTasks} tasks done
            </p>
          </div>
        </div>
        <div className="sm:ml-auto">
          <AddProjectDialog onAdd={(p) => setProjects((ps) => [...ps, p])} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {projects.map((p) => (
          <ProjectCard
            key={p.id}
            project={p}
            onChange={(fn) => update(p.id, fn)}
            onTaskDone={markActive}
            onDelete={() => {
              setProjects((ps) => ps.filter((x) => x.id !== p.id));
              toast(`${p.name} removed`);
            }}
          />
        ))}
      </div>
    </div>
  );
}

function ProjectCard({
  project: p,
  onChange,
  onTaskDone,
  onDelete,
}: {
  project: Project;
  onChange: (fn: (p: Project) => Project) => void;
  onTaskDone: () => void;
  onDelete: () => void;
}) {
  const [taskText, setTaskText] = useState("");
  const [editingRepo, setEditingRepo] = useState(false);
  const [repoDraft, setRepoDraft] = useState(p.repoUrl);
  const done = p.tasks.filter((t) => t.done).length;
  const pct = p.tasks.length ? Math.round((done / p.tasks.length) * 100) : 0;

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    const text = taskText.trim();
    if (!text) return;
    onChange((x) => ({ ...x, tasks: [...x.tasks, { id: newId(), text, done: false }] }));
    setTaskText("");
  };

  const saveRepo = () => {
    let url = repoDraft.trim();
    if (url && !/^https?:\/\//.test(url)) url = `https://${url}`;
    onChange((x) => ({ ...x, repoUrl: url }));
    setEditingRepo(false);
  };

  return (
    <article className="glass flex flex-col gap-4 rounded-xl p-5 transition-shadow hover:glow-neon">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold">{p.name}</h3>
            <select
              aria-label={`${p.name} status`}
              value={p.status}
              onChange={(e) => onChange((x) => ({ ...x, status: e.target.value as ProjectStatus }))}
              className={cn(
                "rounded-full border bg-transparent px-2 py-0.5 font-mono text-[10px] uppercase focus:outline-none",
                STATUS_STYLE[p.status],
              )}
            >
              {(["Active", "Planning", "Shipped"] as ProjectStatus[]).map((s) => (
                <option key={s} value={s} className="bg-popover text-foreground">
                  {s}
                </option>
              ))}
            </select>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="rounded p-1.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
          aria-label={`Delete ${p.name}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {p.stack.map((s) => (
          <span key={s} className="rounded-md border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[11px] text-accent">
            {s}
          </span>
        ))}
      </div>

      {/* GitHub link */}
      <div className="rounded-lg border border-border bg-background/50 p-2">
        {editingRepo ? (
          <div className="flex items-center gap-2">
            <Input
              autoFocus
              value={repoDraft}
              onChange={(e) => setRepoDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveRepo();
                if (e.key === "Escape") setEditingRepo(false);
              }}
              placeholder="https://github.com/you/repo"
              className="h-8 font-mono text-xs"
              aria-label="GitHub repository URL"
            />
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={saveRepo} aria-label="Save link">
              <Check className="text-primary" />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditingRepo(false)} aria-label="Cancel">
              <X />
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Github className="h-4 w-4 shrink-0 text-muted-foreground" />
            {p.repoUrl ? (
              <a href={p.repoUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-mono text-xs text-accent hover:underline">
                {p.repoUrl.replace(/^https?:\/\//, "")}
              </a>
            ) : (
              <span className="flex-1 font-mono text-xs text-muted-foreground">no repo linked yet</span>
            )}
            <button
              type="button"
              onClick={() => {
                setRepoDraft(p.repoUrl);
                setEditingRepo(true);
              }}
              className="flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground hover:text-primary"
            >
              <Pencil className="h-3 w-3" /> {p.repoUrl ? "edit" : "add link"}
            </button>
          </div>
        )}
      </div>

      {/* Tasks */}
      <div>
        <div className="mb-2 flex items-center justify-between font-mono text-xs text-muted-foreground">
          <span>tasks</span>
          <span>
            <span className="text-primary">{done}</span>/{p.tasks.length} · {pct}%
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-background/80">
          <div className="bg-gradient-neon h-full transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
        <ul className="mt-3 space-y-1">
          {p.tasks.map((t) => (
            <li key={t.id} className="group flex items-center gap-2 rounded-md px-1 py-1 hover:bg-surface-raised/40">
              <Checkbox
                id={`task-${p.id}-${t.id}`}
                checked={t.done}
                onCheckedChange={(v) => {
                  onChange((x) => ({ ...x, tasks: x.tasks.map((y) => (y.id === t.id ? { ...y, done: v === true } : y)) }));
                  if (v === true) onTaskDone();
                }}
              />
              <label
                htmlFor={`task-${p.id}-${t.id}`}
                className={cn("flex-1 cursor-pointer text-sm", t.done && "text-muted-foreground line-through")}
              >
                {t.text}
              </label>
              <button
                type="button"
                onClick={() => onChange((x) => ({ ...x, tasks: x.tasks.filter((y) => y.id !== t.id) }))}
                className="text-muted-foreground opacity-0 transition hover:text-destructive group-hover:opacity-100"
                aria-label={`Delete task ${t.text}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={addTask} className="mt-2 flex gap-2">
          <Input
            value={taskText}
            onChange={(e) => setTaskText(e.target.value)}
            placeholder="+ add task"
            className="h-8 bg-background/50 text-sm"
            aria-label={`New task for ${p.name}`}
          />
          <Button type="submit" size="sm" variant="glass" disabled={!taskText.trim()}>
            Add
          </Button>
        </form>
      </div>
    </article>
  );
}

function AddProjectDialog({ onAdd }: { onAdd: (p: Project) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [stack, setStack] = useState<string[]>(["Java", "Spring Boot"]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    let url = repoUrl.trim();
    if (url && !/^https?:\/\//.test(url)) url = `https://${url}`;
    onAdd({ id: newId(), name: name.trim(), tagline: tagline.trim(), status: "Active", stack, repoUrl: url, tasks: [] });
    toast.success("Project added");
    setName("");
    setTagline("");
    setRepoUrl("");
    setStack(["Java", "Spring Boot"]);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="neon">
          <Plus /> New project
        </Button>
      </DialogTrigger>
      <DialogContent className="border-border bg-popover">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-mono">git init</DialogTitle>
            <DialogDescription>Add a project to your workspace.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="p-name">Name</Label>
            <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-tagline">One-line description</Label>
            <Input id="p-tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-repo">GitHub link</Label>
            <Input id="p-repo" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/you/repo" />
          </div>
          <div className="space-y-1.5">
            <Label>Tech stack</Label>
            <div className="flex flex-wrap gap-1.5">
              {STACK_OPTIONS.map((s) => {
                const on = stack.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStack((st) => (on ? st.filter((x) => x !== s) : [...st, s]))}
                    className={cn(
                      "rounded-md border px-2 py-1 font-mono text-[11px] transition-colors",
                      on ? "border-accent bg-accent/15 text-accent" : "border-border text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="neon" disabled={!name.trim()}>
              Create project
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
