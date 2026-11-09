import { useCallback } from "react";
import { usePersistentState } from "./storage";
import { addActiveDay } from "./streak";

/** Days with real coding activity (solved a problem, finished a task or focus session). */
export function useActivity() {
  const [days, setDays, loaded] = usePersistentState<string[]>("activity-days", []);
  const markActive = useCallback(() => setDays((d) => addActiveDay(d, new Date())), [setDays]);
  return { days, markActive, loaded };
}
