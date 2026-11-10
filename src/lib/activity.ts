import { useCallback, useEffect } from "react";
import { usePersistentState } from "./storage";
import { addActiveDay } from "./streak";

/** Days with real coding activity (solved a problem, finished a task or focus session). */
export function useActivity() {
  const [days, setDays, loaded] = usePersistentState<string[]>("activity-days", []);
  // Ask the browser to never auto-clear this site's saved data (streak, ticks, notes).
  useEffect(() => {
    void navigator.storage?.persist?.().catch(() => {});
  }, []);
  const markActive = useCallback(() => setDays((d) => addActiveDay(d, new Date())), [setDays]);
  return { days, markActive, loaded };
}
