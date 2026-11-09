import { Link } from "@tanstack/react-router";
import { BookOpen, Code2, FolderKanban, Timer } from "lucide-react";

export const NAV_ITEMS = [
  { to: "/", label: "A2Z DSA Tracker", short: "DSA", icon: Code2 },
  { to: "/notes", label: "Key Notes", short: "Notes", icon: BookOpen },
  { to: "/projects", label: "Projects", short: "Projects", icon: FolderKanban },
  { to: "/focus", label: "Focus Hub", short: "Focus", icon: Timer },
] as const;

/** Phone-only section tabs (the sidebar takes over from tablet width up). */
export function TabNav() {
  return (
    <nav className="glass grid grid-cols-4 gap-1 rounded-xl p-1.5 md:hidden" aria-label="Sections">
      {NAV_ITEMS.map(({ to, short, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: true }}
          className="flex flex-col items-center gap-1 rounded-lg px-2 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground"
        >
          <Icon className="h-4 w-4" />
          <span>{short}</span>
        </Link>
      ))}
    </nav>
  );
}
