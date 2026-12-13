/* ============================================================
   spec.js — what a piece of artwork is made of, and how it is read.

   A spec is plain data: JSON, or Markdown with YAML front matter (the
   front matter holds the fields, the Markdown body becomes `body`, or
   `items` when it is a list). `slides` turns one spec into a carousel:
   every slide inherits the top-level fields and overrides its own.
   ============================================================ */
import { tokens } from "@thichhoc-org/tokens";

export const FORMATS = Object.keys(tokens.format);
export const LAYOUTS = ["tip", "quote", "title", "list", "announcement", "collection", "mark", "spotlight"];
export const THEMES = ["paper", "teal", "ink"];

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
};

/** Defaults that depend on the layout: the theme each one is designed in first. */
const DEFAULT_THEME = { tip: "paper", quote: "teal", title: "teal", list: "paper", announcement: "paper", collection: "teal", mark: "teal", spotlight: "paper" };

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
