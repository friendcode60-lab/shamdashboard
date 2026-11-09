/** Subjects that group Key Notes. Users can add their own. */

export function normalizeSubject(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/** Add a subject; ignores blanks and case-insensitive duplicates. */
export function addSubject(list: string[], raw: string): string[] {
  const name = normalizeSubject(raw);
  if (!name) return list;
  if (list.some((s) => s.toLowerCase() === name.toLowerCase())) return list;
  return [...list, name];
}

/** A subject can only be removed when no note uses it. */
export function removeSubject(list: string[], name: string, notes: { category: string }[]): string[] {
  if (notes.some((n) => n.category === name)) return list;
  return list.filter((s) => s !== name);
}

/** Saved subjects plus any subject a note uses that isn't in the list yet. */
export function allSubjects(list: string[], notes: { category: string }[]): string[] {
  return notes.reduce((acc, n) => addSubject(acc, n.category), list);
}

export function countBySubject(notes: { category: string }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const n of notes) out[n.category] = (out[n.category] ?? 0) + 1;
  return out;
}
