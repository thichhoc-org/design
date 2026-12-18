/* ============================================================
   spec.js — what a piece of artwork is made of, and how it is read.

   A spec is plain data: JSON, or Markdown with YAML front matter (the
   front matter holds the fields, the Markdown body becomes `body`, or
   `items` when it is a list). `slides` turns one spec into a carousel:
   every slide inherits the top-level fields and overrides its own.
   ============================================================ */
import { tokens } from "@thichhoc-org/tokens";

export const FORMATS = Object.keys(tokens.format);
export const LAYOUTS = ["tip", "quote", "title", "list", "announcement", "collection", "mark", "spotlight", "lesson"];
export const THEMES = ["paper", "teal", "ink", "notebook"];

const FIELDS = {
  format: "string",
  layout: "string",
  theme: "string",
  eyebrow: "string",
  title: "string",
  body: "string",
  items: "array",
  attribution: "string",
  cta: "string",
  badge: "string",
  sheet: "string",
  footer: "string",
  slide: "object",
  start: "number",
  slides: "array",
  name: "string",
  formula: "string",
  code: "string",
  board: "string",
  highlight: "array",
  marked: "array",
  arrows: "array",
  flip: "boolean",
  pieces: "string",
};

/** Fields only the lesson layout draws. */
const LESSON_FIELDS = ["formula", "code", "board", "highlight", "marked", "arrows", "flip", "pieces"];

/** Chess piece sets under src/pieces/ (each folder has its LICENSE.md). */
export const PIECE_SETS = ["cburnett", "anarcandy", "horsey", "california", "fresca", "cooke", "chessnut", "totoy", "papercut"];

/** A FEN position's placement field: 8 ranks of pieces and empty counts. */
function fenRanks(fen) {
  const rows = String(fen).trim().split(/\s+/)[0].split("/");
  if (rows.length !== 8) return null;
  const grid = [];
  for (const r of rows) {
    const row = [];
    for (const ch of r) {
      if (/[1-8]/.test(ch)) for (let i = 0; i < +ch; i++) row.push("");
      else if (/[kqrbnpKQRBNP]/.test(ch)) row.push(ch);
      else return null;
    }
    if (row.length !== 8) return null;
    grid.push(row);
  }
  return grid;
}
export { fenRanks };

/** Defaults that depend on the layout: the theme each one is designed in first. */
const DEFAULT_THEME = { tip: "paper", quote: "teal", title: "teal", list: "paper", announcement: "paper", collection: "teal", mark: "teal", spotlight: "paper", lesson: "paper" };

export class SpecError extends Error {}

/** Check one (already merged) slide; return it normalised. */
export function validateSpec(spec, where = "spec") {
  const err = (m) => {
    throw new SpecError(`${where}: ${m}`);
  };
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) err("must be an object");
  for (const [k, v] of Object.entries(spec)) {
    if (k.startsWith("$")) continue;
    const type = FIELDS[k];
    if (!type) err(`unknown field "${k}" (known: ${Object.keys(FIELDS).join(", ")})`);
    const actual = Array.isArray(v) ? "array" : typeof v;
    if (actual !== type) err(`"${k}" must be ${type === "array" ? "an array" : `a ${type}`}`);
  }
  if (!FORMATS.includes(spec.format)) err(`"format" must be one of ${FORMATS.join(", ")}`);
  if (!LAYOUTS.includes(spec.layout)) err(`"layout" must be one of ${LAYOUTS.join(", ")}`);
  const theme = spec.theme ?? DEFAULT_THEME[spec.layout];
  if (!THEMES.includes(theme)) err(`"theme" must be one of ${THEMES.join(", ")}`);
  const need = (f) => (spec[f] && String(spec[f]).trim()) || err(`layout "${spec.layout}" needs "${f}"`);
  switch (spec.layout) {
    case "tip":
    case "title":
    case "announcement":
      need("title");
      break;
    case "quote":
      need("body");
      break;
    case "list":
      need("title");
      if (!spec.items?.length) err(`layout "list" needs a non-empty "items"`);
      if (spec.items.length > 6) err(`"items" holds at most 6 entries — split it into slides`);
      if (!spec.items.every((i) => typeof i === "string" && i.trim())) err(`every entry of "items" must be text`);
      break;
    case "collection":
      need("title");
      // The sheets stand beside the text: there is room for them only on a link preview.
      if (spec.format !== "og") err(`layout "collection" is drawn on the "og" format only`);
      if (spec.items && spec.items.length > 3) err(`"items" holds at most 3 short labels for "collection"`);
      if (spec.items && !spec.items.every((i) => typeof i === "string" && i.trim())) err(`every entry of "items" must be text`);
      if (spec.badge !== undefined && !/^\s*\S{1,5}(\s+\S.{0,9})?\s*$/.test(spec.badge)) err(`"badge" is a short count, e.g. "48 đề"`);
      break;
    case "spotlight":
      need("title");
      // Centred inside the canvas's middle square, which Facebook keeps when it shows a link small
      // (comments, Messenger): a link preview layout.
      if (spec.format !== "og") err(`layout "spotlight" is drawn on the "og" format only`);
      break;
    case "mark":
      break;
    case "lesson": {
      need("title");
      const blocks = ["formula", "code", "board"].filter((f) => spec[f] !== undefined);
      if (blocks.length > 1) err(`a lesson slide holds one of "formula", "code", "board" — not ${blocks.join(" and ")}`);
      if (spec.formula !== undefined && spec.formula.split("\n").length > 6) err(`"formula" holds at most 6 lines — split it into slides`);
      if (spec.code !== undefined && spec.code.split("\n").length > 12) err(`"code" holds at most 12 lines — split it into slides`);
      if (spec.board !== undefined && !fenRanks(spec.board)) err(`"board" must be a FEN position (8 ranks of 8 squares)`);
      for (const f of ["highlight", "marked"]) {
        if (spec[f] === undefined) continue;
        if (spec.board === undefined) err(`"${f}" needs "board"`);
        if (!spec[f].every((q) => typeof q === "string" && /^[a-h][1-8]$/.test(q))) err(`"${f}" holds squares such as "e4"`);
      }
      if (spec.arrows !== undefined) {
        if (spec.board === undefined) err(`"arrows" needs "board"`);
        if (!spec.arrows.every((a) => typeof a === "string" && /^[a-h][1-8][a-h][1-8]$/.test(a) && a.slice(0, 2) !== a.slice(2))) err(`"arrows" holds moves such as "e2e4"`);
        if (spec.arrows.length > 4) err(`"arrows" holds at most 4 moves`);
      }
      if (spec.flip !== undefined && spec.board === undefined) err(`"flip" needs "board"`);
      if (spec.pieces !== undefined) {
        if (spec.board === undefined) err(`"pieces" needs "board"`);
        if (!PIECE_SETS.includes(spec.pieces)) err(`"pieces" must be one of ${PIECE_SETS.join(", ")}`);
      }
      break;
    }
  }
  if (spec.layout !== "lesson") {
    for (const f of LESSON_FIELDS) if (spec[f] !== undefined) err(`"${f}" is only for layout "lesson"`);
  }
  if (spec.slide) {
    const { index, total } = spec.slide;
    if (!(Number.isInteger(index) && Number.isInteger(total) && index >= 1 && index <= total)) {
      err(`"slide" must be { index, total } with 1 ≤ index ≤ total`);
    }
  }
  if (spec.start !== undefined && !(Number.isInteger(spec.start) && spec.start >= 1)) err(`"start" must be a whole number ≥ 1`);
  if (spec.slides) err(`"slides" cannot be nested inside a slide`);
  return { ...spec, theme };
}

/** Expand a spec into its slides (one entry when it has no `slides`). */
export function expandSpec(spec, where = "spec") {
  if (!spec || typeof spec !== "object") throw new SpecError(`${where}: must be an object`);
  const { slides, ...base } = spec;
  if (!slides) return [validateSpec(base, where)];
  if (!slides.length) throw new SpecError(`${where}: "slides" is empty`);
  return slides.map((s, i) =>
    validateSpec({ ...base, ...s, slide: { index: i + 1, total: slides.length } }, `${where} slide ${i + 1}`),
  );
}

/** Parse a spec file's text. `.json`, or `.md` with YAML front matter. */
export async function parseSpec(text, filename = "spec.json") {
  if (/\.json$/i.test(filename)) return JSON.parse(text);
  if (/\.(md|markdown)$/i.test(filename)) {
    const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!m) throw new SpecError(`${filename}: a Markdown spec starts with YAML front matter between --- lines`);
    const { parse } = await import("yaml");
    const data = parse(m[1]) ?? {};
    const body = m[2].trim();
    if (body) {
      const lines = body.split(/\r?\n/).filter((l) => l.trim());
      const list = lines.every((l) => /^\s*(\d+[.)]|[-*])\s+/.test(l));
      if (list && data.items === undefined) data.items = lines.map((l) => l.replace(/^\s*(\d+[.)]|[-*])\s+/, "").trim());
      else if (data.body === undefined) data.body = body.replace(/\r?\n(?!\r?\n)/g, " ").replace(/\n\s*\n/g, "\n\n");
    }
    return data;
  }
  throw new SpecError(`${filename}: a spec is a .json or a .md file`);
}
