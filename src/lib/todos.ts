export type Priority = "High" | "Medium" | "Low";

export interface Todo {
  id: string;
  text: string;
  priority: Priority;
  done: boolean;
  createdAt: number;
}

export const PRIORITY_ORDER: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };

export const PRIORITY_STYLE: Record<Priority, string> = {
  High: "border-destructive/60 bg-destructive/10 text-destructive",
  Medium: "border-warning/60 bg-warning/10 text-warning",
  Low: "border-accent/60 bg-accent/10 text-accent",
};

export const SEED_TODOS: Todo[] = [
  { id: "td1", text: "Solve 3 problems from the A2Z sheet", priority: "High", done: false, createdAt: 3 },
  { id: "td2", text: "Revise Spring Security filter chain", priority: "Medium", done: false, createdAt: 2 },
  { id: "td3", text: "Push Tixify seat-lock branch", priority: "Low", done: false, createdAt: 1 },
];

/** Open tasks first, then High → Low, then newest first. */
export function sortTodos(todos: Todo[]): Todo[] {
  return [...todos].sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
      b.createdAt - a.createdAt,
  );
}

/** The 3 most important unfinished tasks for the dashboard widget. */
export function topActiveTasks(todos: Todo[], limit = 3): Todo[] {
  return sortTodos(todos.filter((t) => !t.done)).slice(0, limit);
}
