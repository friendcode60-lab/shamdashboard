import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Activity } from "lucide-react";
import { NAV_ITEMS } from "@/components/TabNav";
import { usePersistentState } from "@/lib/storage";
import { DSA_SECTIONS } from "@/data/dsa-sheet";
import { computeProgress, type SolvedMap } from "@/lib/dsa";

const ALL_QUESTIONS = DSA_SECTIONS.flatMap((s) => s.questions);

/** Left navigation: icons only on tablets, full labels on wide screens, hidden on phones. */
export function AppSidebar() {
  const [solved] = usePersistentState<SolvedMap>("dsa-solved", {});
  const progress = useMemo(() => computeProgress(ALL_QUESTIONS, solved), [solved]);

  return (
    <aside className="theme-fade sticky top-0 hidden h-screen w-[4.5rem] shrink-0 flex-col border-r border-sidebar-border bg-sidebar backdrop-blur-xl md:flex lg:w-60">
      <Link to="/" className="flex h-16 items-center gap-2.5 px-4 lg:px-5" aria-label="DevPulse home">
        <span className="bg-gradient-neon grid h-9 w-9 shrink-0 place-content-center rounded-xl font-mono text-sm font-extrabold text-primary-foreground shadow-sm">
          {"</>"}
        </span>
        <span className="hidden font-mono text-lg font-bold tracking-tight lg:inline">
          Dev<span className="text-primary">Pulse</span>
        </span>
      </Link>

      <p className="hidden px-5 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground lg:block">
        Workspace
      </p>
      <nav className="flex flex-col gap-1 px-3" aria-label="Sections">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            title={label}
            activeOptions={{ exact: true }}
            className="group relative flex items-center justify-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-surface-raised hover:text-sidebar-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground lg:justify-start"
          >
            <span className="absolute left-0 top-2 hidden h-[calc(100%-1rem)] w-1 rounded-r-full bg-sidebar-primary group-data-[status=active]:block" />
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span className="hidden lg:inline">{label}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-auto hidden p-3 lg:block">
        <div className="rounded-xl border border-sidebar-border bg-surface-raised/60 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium">
              <Activity className="h-3.5 w-3.5 text-accent" /> Sheet progress
            </span>
            <span className="font-mono tabular-nums text-primary">{progress.percent}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="bg-gradient-neon h-full rounded-full transition-all" style={{ width: `${progress.percent}%` }} />
          </div>
          <p className="mt-2 font-mono text-[11px] text-muted-foreground">
            {progress.solved} / {progress.total} solved
          </p>
        </div>
      </div>
      <p className="hidden px-5 pb-4 pt-2 font-mono text-[10px] text-muted-foreground lg:block">Command Center v1.0 · 2026</p>
    </aside>
  );
}
