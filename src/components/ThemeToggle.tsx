import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Pill switch: sun on the left, moon on the right, thumb slides to the active theme. */
export function ThemeToggle({ className }: { className?: string | undefined }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      onClick={toggle}
      className={cn(
        "relative flex h-9 w-[4.25rem] shrink-0 items-center justify-between rounded-full border border-border bg-surface-raised px-2 transition-colors hover:border-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-1 h-7 w-7 rounded-full shadow-sm transition-all duration-300",
          dark ? "left-[calc(100%-2rem)] bg-primary" : "left-1 bg-accent",
        )}
      />
      <Sun className={cn("relative h-4 w-4 transition-colors", dark ? "text-muted-foreground" : "text-accent-foreground")} />
      <Moon className={cn("relative h-4 w-4 transition-colors", dark ? "text-primary-foreground" : "text-muted-foreground")} />
    </button>
  );
}
