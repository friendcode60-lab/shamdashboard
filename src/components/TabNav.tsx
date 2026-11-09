import { Link } from "@tanstack/react-router";
import { BookOpen, Code2, FolderKanban, Timer } from "lucide-react";

const TABS = [
  { to: "/", label: "A2Z DSA Tracker", short: "DSA", icon: Code2 },
  { to: "/notes", label: "Key Notes", short: "Notes", icon: BookOpen },
  { to: "/projects", label: "Projects", short: "Projects", icon: FolderKanban },
  { to: "/focus", label: "Focus Hub", short: "Focus", icon: Timer },
] as const;

export function TabNav() {
  return (
    <nav className="glass flex gap-1 overflow-x-auto rounded-xl p-1.5" aria-label="Sections">
      {TABS.map(({ to, label, short, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: true }}
          className="flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 font-mono text-sm text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground data-[status=active]:bg-primary/15 data-[status=active]:text-primary data-[status=active]:shadow-[inset_0_0_0_1px_var(--color-primary)]"
        >
          <Icon className="h-4 w-4" />
          <span className="hidden sm:inline">{label}</span>
          <span className="sm:hidden">{short}</span>
        </Link>
      ))}
    </nav>
  );
}
