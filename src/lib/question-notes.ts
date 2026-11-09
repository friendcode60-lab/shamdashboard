/** Personal notes attached to a single DSA question, keyed by question id. */
export interface QuestionNote {
  text: string;
  code: string;
  updatedAt: number;
}

export type QuestionNotesMap = Record<string, QuestionNote>;

/** Apply an edit to one question's note. A note left with no text and no code is removed. */
export function saveQuestionNote(
  map: QuestionNotesMap,
  id: string,
  patch: Partial<Pick<QuestionNote, "text" | "code">>,
  now: number,
): QuestionNotesMap {
  const prev = map[id] ?? { text: "", code: "", updatedAt: now };
  const next: QuestionNote = { ...prev, ...patch, updatedAt: now };
  const out = { ...map };
  if (!next.text.trim() && !next.code.trim()) delete out[id];
  else out[id] = next;
  return out;
}

export function hasQuestionNote(map: QuestionNotesMap, id: string): boolean {
  const n = map[id];
  return !!n && (n.text.trim() !== "" || n.code.trim() !== "");
}

/** Ids of questions that have notes, most recently edited first. */
export function notedQuestionIds(map: QuestionNotesMap): string[] {
  return Object.keys(map)
    .filter((id) => hasQuestionNote(map, id))
    .sort((a, b) => map[b]!.updatedAt - map[a]!.updatedAt);
}
