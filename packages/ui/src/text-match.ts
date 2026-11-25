/*
 * Accent-insensitive text matching for Vietnamese, shared by Autocomplete and Mentions (and any app filter).
 * People type without accents ("le loi", "nguyen"), so both sides are folded: lower case, accents and tone marks
 * stripped, đ → d. Composed (NFC) and decomposed (NFD) input fold alike. Flutter: `ThTextMatch` (text_match.dart),
 * with the same test table. Spec: docs/components/autocomplete.md, "Matching".
 */

/** A matched run `[start, end)` in the original string. */
export type MatchRange = readonly [start: number, end: number];

const combining = /\p{M}/u;

/** Folds one character (no combining marks) to its plain lower-case form; may return "" or several characters. */
function foldChar(ch: string): string {
  const lower = ch.toLowerCase();
  if (lower === "đ") return "d";
  return lower.normalize("NFD").replace(/\p{M}/gu, "");
}

/** The folded string and, for each folded character, the index of the original character it came from. */
function foldWithMap(text: string): { folded: string; map: number[] } {
  let folded = "";
  const map: number[] = [];
  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i)!;
    const ch = String.fromCodePoint(cp);
    if (!combining.test(ch)) {
      const f = foldChar(ch);
      for (const c of f) {
        folded += c;
        for (let k = 0; k < c.length; k++) map.push(i);
      }
    }
    i += ch.length;
  }
  return { folded, map };
}

/** `text` lower-cased with accents, tone marks and combining marks removed, đ → d: "Đặng Lê" → "dang le". */
export function foldText(text: string): string {
  return foldWithMap(text).folded;
}

function words(query: string): string[] {
  return foldText(query).split(/\s+/).filter(Boolean);
}

/** True when every word of `query` occurs in `text`, ignoring case and accents, in any order. An empty query matches. */
export function textMatches(text: string, query: string): boolean {
  const folded = foldText(text);
  return words(query).every((w) => folded.includes(w));
}

/**
 * Every occurrence of every word of `query` in `text`, as sorted, merged ranges of the ORIGINAL string (accents and
 * trailing combining marks included), for highlighting. Empty when `text` does not match.
 */
export function matchRanges(text: string, query: string): MatchRange[] {
  const ws = words(query);
  if (ws.length === 0) return [];
  const { folded, map } = foldWithMap(text);
  if (!ws.every((w) => folded.includes(w))) return [];
  const raw: [number, number][] = [];
  for (const w of ws) {
    for (let at = folded.indexOf(w); at !== -1; at = folded.indexOf(w, at + 1)) {
      const start = map[at]!;
      const lastChar = map[at + w.length - 1]!;
      // past the last character (a surrogate pair is two units) and any combining marks after it
      let end = lastChar + String.fromCodePoint(text.codePointAt(lastChar)!).length;
      while (end < text.length && combining.test(String.fromCodePoint(text.codePointAt(end)!))) {
        end += String.fromCodePoint(text.codePointAt(end)!).length;
      }
      raw.push([start, end]);
    }
  }
  raw.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged: [number, number][] = [];
  for (const r of raw) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }
  return merged;
}
