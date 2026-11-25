/* ============================================================
   parse.js — a Markdown deck → { meta, slides }.

   The source is Markdown with an optional YAML front matter:

     ---
     title: Lực hấp dẫn          ← the deck (required: the PDF title)
     ---
     # First slide
     ---
     ## Second slide
     Note: what the speaker says ← speaker notes, to the end of the slide

   · A line holding only `---` (outside a code fence or a $$ block)
     starts a new slide. Setext headings (a line underlined with ---)
     therefore do not exist in a deck: use `##`.
   · `<!-- layout: quote; theme: teal -->` sets the slide's directives
     (`;` or a new line between them). Without `layout`, it is inferred
     from what the slide holds.
   · `|||` on its own line splits two columns (columns, comparison).
   · `???` on its own line hides what follows until the next step
     (the answer of an exercise).
   · A line starting `Note:` begins the speaker notes.
   ============================================================ */
import { parse as parseYaml } from "yaml";

export const LAYOUTS = [
  "title",
  "agenda",
  "section",
  "content",
  "columns",
  "image",
  "figure",
  "stat",
  "quote",
  "math",
  "code",
  "table",
  "exercise",
  "closing",
];
export const THEMES = ["paper", "teal", "ink"];

/** The background each layout is designed on first. `null`: the deck's base theme (paper or ink). */
export const LAYOUT_THEME = {
  title: "teal",
  section: "teal",
  quote: "teal",
  closing: "teal",
  image: "ink",
};

const META_FIELDS = {
  title: "string",
  subtitle: "string",
  eyebrow: "string",
  author: "string",
  date: "string",
  footer: "string",
  theme: "string",
  lang: "string",
  duration: "number",
  contact: "array",
  answers: "boolean",
};
const DIRECTIVES = ["layout", "theme", "eyebrow", "footer", "chrome"];

export class DeckError extends Error {
  constructor(message, problems = [message]) {
    super(message);
    this.name = "DeckError";
    this.problems = problems;
  }
}

const FENCE = /^\s{0,3}(```|~~~)/;
/** A line that opens a multi-line $$ block (not a one-line `$$ x $$`). */
const opensMath = (line) => {
  const t = line.trim();
  return t.startsWith("$$") && !(t.length > 4 && t.endsWith("$$"));
};

/** Split lines on `isBreak` lines that sit outside code fences and $$ blocks. */
function splitOutside(lines, isBreak) {
  const parts = [[]];
  let fence = null;
  let math = false;
  for (const line of lines) {
    const f = FENCE.exec(line);
    if (fence) {
      if (f && f[1] === fence) fence = null;
    } else if (math) {
      if (/\$\$\s*$/.test(line)) math = false;
    } else if (f) {
      fence = f[1];
    } else if (opensMath(line)) {
      math = true;
    } else if (isBreak(line)) {
      parts.push([]);
      continue;
    }
    parts[parts.length - 1].push(line);
  }
  return parts;
}

const trimLines = (lines) => {
  let a = 0;
  let b = lines.length;
  while (a < b && !lines[a].trim()) a++;
  while (b > a && !lines[b - 1].trim()) b--;
  return lines.slice(a, b);
};

/** Directives from `<!-- key: value; key: value -->` comments; returns the lines without them. */
function directives(lines, where) {
  const out = {};
  const text = lines.join("\n").replace(/<!--([\s\S]*?)-->/g, (_, body) => {
    for (const part of body.split(/[;\n]/)) {
      if (!part.trim()) continue;
      const m = /^\s*([a-z]+)\s*:\s*(.*?)\s*$/.exec(part);
      if (!m) throw new DeckError(`${where}: cannot read the directive "${part.trim()}" — write <!-- key: value; key: value -->`);
      if (!DIRECTIVES.includes(m[1])) throw new DeckError(`${where}: unknown directive "${m[1]}" (known: ${DIRECTIVES.join(", ")})`);
      out[m[1]] = m[2];
    }
    return "";
  });
  return { directives: out, lines: text.split("\n") };
}

/* ---------- blocks: just enough structure to place a slide's parts ---------- */

/**
 * Top-level blocks of a Markdown fragment: { type, lines, text } with type
 * heading (level), image, quote, code, math, table, list (ordered), paragraph.
 */
export function blocksOf(md) {
  const blocks = [];
  let cur = [];
  let fence = null;
  let math = false;
  const flush = () => {
    if (cur.length) blocks.push(classify(cur));
    cur = [];
  };
  for (const line of md.split("\n")) {
    if (fence) {
      cur.push(line);
      if (FENCE.exec(line)?.[1] === fence) {
        fence = null;
        blocks.push({ type: "code", lines: cur, text: cur.join("\n") });
        cur = [];
      }
      continue;
    }
    if (math) {
      cur.push(line);
      if (/\$\$\s*$/.test(line)) {
        math = false;
        blocks.push({ type: "math", lines: cur, text: cur.join("\n") });
        cur = [];
      }
      continue;
    }
    const f = FENCE.exec(line);
    if (f) {
      flush();
      fence = f[1];
      cur.push(line);
      continue;
    }
    if (/^\s*\$\$/.test(line)) {
      flush();
      cur.push(line);
      if (opensMath(line)) math = true;
      else {
        blocks.push({ type: "math", lines: cur, text: cur.join("\n") });
        cur = [];
      }
      continue;
    }
    if (!line.trim()) {
      flush();
      continue;
    }
    // A heading is always a block of its own.
    if (/^\s{0,3}#{1,6}\s/.test(line)) {
      flush();
      cur.push(line);
      flush();
      continue;
    }
    cur.push(line);
  }
  if (fence || math) blocks.push({ type: fence ? "code" : "math", lines: cur, text: cur.join("\n") });
  else flush();
  return blocks;
}

function classify(lines) {
  const first = lines[0];
  const text = lines.join("\n");
  const h = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(first);
  if (h) return { type: "heading", level: h[1].length, lines, text: h[2] };
  if (/^\s{0,3}>/.test(first)) return { type: "quote", lines, text };
  if (/^\s*\|/.test(first) && lines.length > 1 && /^\s*\|?\s*:?-{3,}/.test(lines[1])) return { type: "table", lines, text };
  if (/^\s{0,3}([-*+])\s/.test(first)) return { type: "list", ordered: false, lines, text };
  if (/^\s{0,3}\d+[.)]\s/.test(first)) return { type: "list", ordered: true, lines, text };
  if (lines.length === 1 && /^\s*!\[[^\]]*\]\([^)]+\)\s*$/.test(first)) {
    const m = /!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/.exec(first);
    return { type: "image", lines, text, alt: m[1], src: m[2], title: m[3] };
  }
  return { type: "paragraph", lines, text };
}

/* ---------- layout inference ---------- */

function inferLayout(slide, i) {
  if (i === 0) return "title";
  const b = slide.blocks;
  const types = b.map((x) => x.type);
  const has = (t) => types.includes(t);
  if (slide.answer != null) return "exercise";
  if (slide.columns) return "columns";
  if (b.length && b.every((x) => x.type === "heading" && x.level === 1) ) return "section";
  if (b[0]?.type === "heading" && b[0].level === 1 && b.slice(1).every((x) => x.type === "paragraph") && b.length <= 2) return "section";
  if (has("quote") && b.every((x) => x.type === "quote" || x.type === "paragraph") && b.filter((x) => x.type === "paragraph").length <= 1) return "quote";
  if (b.length === 1 && b[0].type === "image") return "image";
  if (has("image")) return "figure";
  if (has("code")) return "code";
  if (has("math")) return "math";
  if (has("table")) return "table";
  return "content";
}

/* ---------- the deck ---------- */

/** Front matter + body. */
function frontMatter(text, where) {
  const m = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!m) return { meta: {}, body: text };
  let meta;
  try {
    meta = parseYaml(m[1]) ?? {};
  } catch (e) {
    throw new DeckError(`${where}: the front matter is not valid YAML — ${e.message.split("\n")[0]}`);
  }
  if (typeof meta !== "object" || Array.isArray(meta)) throw new DeckError(`${where}: the front matter must be key: value lines`);
  return { meta, body: text.slice(m[0].length) };
}

function validateMeta(meta, where) {
  for (const [k, v] of Object.entries(meta)) {
    const type = META_FIELDS[k];
    if (!type) throw new DeckError(`${where}: unknown front-matter field "${k}" (known: ${Object.keys(META_FIELDS).join(", ")})`);
    const actual = Array.isArray(v) ? "array" : v instanceof Date ? "date" : typeof v;
    if (k === "date" && actual === "date") {
      meta.date = v.toISOString().slice(0, 10);
      continue;
    }
    if (actual !== type) throw new DeckError(`${where}: "${k}" must be ${type === "array" ? "a list" : `a ${type}`}`);
  }
  if (meta.contact && !meta.contact.every((c) => typeof c === "string")) throw new DeckError(`${where}: every "contact" entry must be text`);
  const theme = meta.theme ?? "paper";
  if (!["paper", "ink"].includes(theme)) throw new DeckError(`${where}: the deck "theme" is paper or ink (teal is for single slides)`);
  return { lang: "vi", answers: true, ...meta, theme };
}

/**
 * Parse a deck. Returns { meta, slides }; each slide is
 * { index, layout, theme, directives, body, blocks, columns, answer, notes, source }.
 * Throws DeckError with every problem found.
 */
export function parseDeck(text, where = "deck") {
  text = String(text).replace(/\r\n?/g, "\n");
  const { meta: rawMeta, body } = frontMatter(text, where);
  const meta = validateMeta(rawMeta, where);
  if (!meta.title) throw new DeckError(`${where}: the front matter needs a "title" (it becomes the PDF title)`);

  const chunks = splitOutside(body.split("\n"), (l) => /^---\s*$/.test(l))
    .map(trimLines)
    .filter((c) => c.length);
  if (!chunks.length) throw new DeckError(`${where}: the deck has no slides`);

  const problems = [];
  const slides = chunks.map((lines, i) => {
    const at = `${where}, slide ${i + 1}`;
    try {
      const d = directives(lines, at);
      // Speaker notes: from a line starting "Note:" to the end of the slide.
      let content = d.lines;
      let notes = "";
      const [beforeNotes, ...afterNotes] = splitOutside(content, (l) => /^Notes?:/.test(l));
      if (afterNotes.length) {
        const noteLine = content.find((l) => /^Notes?:/.test(l));
        notes = trimLines([noteLine.replace(/^Notes?:\s*/, ""), ...afterNotes.flat()]).join("\n");
        content = beforeNotes;
      }
      // The answer, after ???.
      let answer = null;
      const [question, ...answerParts] = splitOutside(content, (l) => /^\?\?\?\s*$/.test(l));
      if (answerParts.length) {
        if (answerParts.length > 1) throw new DeckError(`${at}: one ??? per slide (it hides the answer until the next step)`);
        answer = trimLines(answerParts[0]).join("\n");
        content = question;
      }
      // Columns, after |||.
      let columns = null;
      const cols = splitOutside(content, (l) => /^\|\|\|\s*$/.test(l));
      if (cols.length > 1) {
        if (cols.length > 2) throw new DeckError(`${at}: two columns at most — one ||| per slide`);
        // A heading before the first column's content is the slide title.
        const firstBlocks = blocksOf(trimLines(cols[0]).join("\n"));
        const head = firstBlocks[0]?.type === "heading" && firstBlocks[0].level <= 2 ? firstBlocks[0] : null;
        const left = trimLines(cols[0]);
        if (head) left.splice(left.indexOf(head.lines[0]), 1);
        columns = [trimLines(left).join("\n"), trimLines(cols[1]).join("\n")];
        content = head ? head.lines : [];
      }
      const source = trimLines(content).join("\n");
      const slide = {
        index: i + 1,
        directives: d.directives,
        body: source,
        blocks: blocksOf(source),
        columns,
        answer,
        notes,
        source: lines.join("\n"),
      };
      const layout = d.directives.layout ?? inferLayout(slide, i);
      if (!LAYOUTS.includes(layout)) throw new DeckError(`${at}: unknown layout "${layout}" (known: ${LAYOUTS.join(", ")})`);
      const theme = d.directives.theme ?? LAYOUT_THEME[layout] ?? meta.theme;
      if (!THEMES.includes(theme)) throw new DeckError(`${at}: unknown theme "${theme}" (known: ${THEMES.join(", ")})`);
      if (answer != null && layout !== "exercise") throw new DeckError(`${at}: ??? (a hidden answer) belongs on an exercise slide`);
      if (columns && !["columns", "table"].includes(layout)) throw new DeckError(`${at}: ||| (two columns) belongs on a columns slide`);
      return { ...slide, layout, theme };
    } catch (e) {
      if (!(e instanceof DeckError)) throw e;
      problems.push(...e.problems);
      return null;
    }
  });
  if (problems.length) throw new DeckError(problems.join("\n"), problems);
  return { meta, slides };
}
