import { useCallback, useEffect } from "react";
import { usePersistentState } from "./storage";

export type Theme = "dark" | "light";

export const THEME_KEY = "theme";

/**
 * Runs in <head> before first paint so the saved theme shows without a flash.
 * Reads the same localStorage entry usePersistentState writes ("devpulse:theme").
 */
export const THEME_INIT_SCRIPT = `try{var t=JSON.parse(localStorage.getItem("devpulse:${THEME_KEY}")||'"dark"');document.documentElement.classList.toggle("dark",t!=="light")}catch(e){}`;

export function useTheme() {
  const [theme, setTheme, loaded] = usePersistentState<Theme>(THEME_KEY, "dark");

  useEffect(() => {
    if (!loaded) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme, loaded]);

  const toggle = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), [setTheme]);
  return { theme, toggle, loaded };
}
