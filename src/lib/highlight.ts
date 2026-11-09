export type TokenKind = "keyword" | "type" | "string" | "number" | "comment" | "annotation" | "plain";
export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set(
  (
    "abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long native new package private protected public return short static super switch synchronized this throw throws transient try void volatile while var let function def in of yield await async true false null None True False elif lambda from as export"
  ).split(" "),
);

const RE =
  /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(@[A-Za-z_]\w*)|(\b\d+(?:\.\d+)?[lLfF]?\b)|([A-Za-z_$][\w$]*)/g;

/** Tiny tokenizer for an editor-like highlight on Java / JS / Python snippets. */
export function tokenize(code: string, language = "java"): Token[] {
  const out: Token[] = [];
  let last = 0;
  for (const m of code.matchAll(RE)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ kind: "plain", text: code.slice(last, idx) });
    const [text, comment, str, ann, num, word] = m;
    if (comment) {
      // "#" is only a comment in python/shell; elsewhere treat as plain
      if (comment.startsWith("#") && !["python", "bash", "yaml"].includes(language)) {
        out.push({ kind: "plain", text });
      } else out.push({ kind: "comment", text });
    } else if (str) out.push({ kind: "string", text });
    else if (ann) out.push({ kind: "annotation", text });
    else if (num) out.push({ kind: "number", text });
    else if (word) {
      if (KEYWORDS.has(word)) out.push({ kind: "keyword", text });
      else if (/^[A-Z]/.test(word)) out.push({ kind: "type", text });
      else out.push({ kind: "plain", text });
    }
    last = idx + text.length;
  }
  if (last < code.length) out.push({ kind: "plain", text: code.slice(last) });
  return out;
}
