import { Link } from "@tanstack/react-router";
import { Bot, BookOpen, Code2, FolderKanban, MessagesSquare, Timer } from "lucide-react";

export const NAV_ITEMS = [
  { to: "/", label: "A2Z DSA Tracker", short: "DSA", icon: Code2 },
  { to: "/notes", label: "Key Notes", short: "Notes", icon: BookOpen },
  { to: "/projects", label: "Projects", short: "Projects", icon: FolderKanban },
  { to: "/focus", label: "Focus Hub", short: "Focus", icon: Timer },
  { to: "/english", label: "English Hub", short: "English", icon: MessagesSquare },
  { to: "/interview", label: "Mock Interview", short: "Interview", icon: Bot },
] as const;

/** Phone-only section tabs (the sidebar takes over from tablet width up). */
export function TabNav() {
  return (
    <nav
      className="glass grid grid-cols-3 gap-1 sm:grid-cols-6 rounded-xl p-1.5 md:hidden"
      aria-label="Sections"
    >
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
