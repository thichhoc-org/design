/* ============================================================
   parse.js — a book's sources → a model the templates render.

   A book is a directory: book.yaml (title, authors, publisher,
   ISBN, legal lines, which chapter files in which order) plus one
   Markdown file per chapter and one for the preface. Chapters are
   the Markdown of @thichhoc-org/markdown (CommonMark, tables, $TeX$)
   with a few book additions, all plain text in the source:

     # Chương title {#id}            one per file, first line
     ## Section {#id}                numbered 1.1, 1.2…
     ### Sub-section
     ::: kind [#id] [title]          a block, closed by a line ":::"
     :::                             (blocks nest)
     [^id] … [^id]: text             a note (printed at the chapter end)
     {{term}} / {{term => Entry}}    an index entry
     [@id] / [@id, trang]            "Định lý 1.2" (+ its page in print)

   Block kinds: objectives, summary, note, tip, definition, theorem,
   example (with a nested solution), figure, table, listing,
   exercises, answers (for the exercises just before), margin.

   The model keeps HTML with PLACEHOLDERS where a value is only known
   after printing (page numbers, a margin note's side): resolve()
   fills them for a pass, so one parse serves every pass and the web
   edition.
   ============================================================ */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve as resolvePath } from "node:path";
import YAML from "yaml";
import { renderMarkdown } from "@thichhoc-org/markdown";
import { BOOK_FORMATS, BookError } from "./geometry.js";
import { LABELS } from "./labels.js";

/* ---------- placeholders ---------- */

/* U+E000 + two private-use characters: survive Markdown, typesetting and
   HTML escaping untouched, never meet a digit or a unit rule. */
const PH = "";
const PH_BASE = 0xe400;
const PH_RE = /([-])([-])/g;

class Deferred {
  constructor() {
    this.items = [];
  }
  /** A placeholder whose HTML is `render(ctx)` at resolve time. */
  add(render) {
    const n = this.items.push(render) - 1;
    if (n >= 1024 * 1024) throw new BookError("too many deferred items in one book");
    return PH + String.fromCharCode(PH_BASE + (n >> 10), PH_BASE + (n & 1023));
  }
  resolve(html, ctx) {
    // Items may themselves contain placeholders (a note's text): resolve to a fixpoint.
    let out = html;
    for (let depth = 0; depth < 4 && out.includes(PH); depth++) {
      out = out.replace(PH_RE, (_, a, b) => this.items[((a.charCodeAt(0) - PH_BASE) << 10) + (b.charCodeAt(0) - PH_BASE)](ctx));
    }
    return out;
  }
}

/* ---------- helpers ---------- */

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const md = (src) => renderMarkdown(src, { strict: true });
const mdInline = (src) => renderMarkdown(src, { strict: true, inline: true });

/** Vietnamese index grouping: the first letter without its tone mark, keeping ă â đ ê ô ơ ư. */
export function indexLetter(entry) {
  const first = String(entry).trim().normalize("NFD").replace(/[̣̀́̃̉]/g, "").normalize("NFC")[0] ?? "";
  return /\p{L}/u.test(first) ? first.toLocaleUpperCase("vi") : "#";
}
export const collator = new Intl.Collator("vi", { sensitivity: "base", numeric: true });

/* Inline book syntax in a run of Markdown, outside code spans and math. */
function inlineExtensions(text, on) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === "\\") {
      out += text.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (c === "`") {
      const ticks = /^`+/.exec(text.slice(i))[0];
      const end = text.indexOf(ticks, i + ticks.length);
      const stop = end === -1 ? i + ticks.length : end + ticks.length;
      out += text.slice(i, stop);
      i = stop;
      continue;
    }
    if (c === "$") {
      const d = text[i + 1] === "$" ? "$$" : "$";
      let j = i + d.length;
      while ((j = text.indexOf(d, j)) !== -1 && text[j - 1] === "\\") j += 1;
      const stop = j === -1 ? i + d.length : j + d.length;
      out += text.slice(i, stop);
      i = stop;
      continue;
    }
    const rest = text.slice(i);
    let m;
    if ((m = /^\[\^([\w-]+)\](?!:)/.exec(rest))) {
      out += on.note(m[1]);
    } else if ((m = /^\{\{([^{}]+?)(?:\s*=>\s*([^{}]+?))?\}\}/.exec(rest))) {
      // An entry taken from the running text starts lower-case ("Hàm số" at the
      // start of a sentence is the entry "hàm số"); write "=> Entry" to keep capitals.
      const term = m[1].trim();
      const entry = m[2] ? m[2].trim() : term.charAt(0).toLocaleLowerCase("vi") + term.slice(1);
      // The anchor wraps the term: an empty inline box at the start of a
      // line gets no PDF destination, so its page could not be read back.
      const [open, close] = on.index(term, entry);
      out += open + term + close;
    } else if ((m = /^\[@([A-Za-z][\w-]*)(,\s*trang)?\]/.exec(rest))) {
      out += on.ref(m[1], Boolean(m[2]));
    } else {
      out += c;
      i += 1;
      continue;
    }
    i += m[0].length;
  }
  return out;
}

/* ---------- block structure ---------- */

const OPEN = /^:::\s*([a-z][a-z-]*)(?:\s+#([A-Za-z][\w-]*))?(?:\s+(.*?))?\s*$/;
const CLOSE = /^:::\s*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const HEADING = /^(#{1,3})\s+(.*?)(?:\s+\{#([A-Za-z][\w-]*)\})?\s*$/;
const NOTE_DEF = /^\[\^([\w-]+)\]:\s+(.*)$/;
const KINDS = new Set(["objectives", "summary", "note", "tip", "definition", "theorem", "example", "solution", "figure", "table", "listing", "exercises", "answers", "margin"]);
const NUMBERED = { definition: "definition", theorem: "theorem", example: "example", figure: "figure", table: "table", listing: "listing" };

/** Lines → [{ type: "md", lines } | { type: "heading" } | { type: "block", kind, children }], notes pulled out. */
function tokenize(lines, file, notes, lineOffset = 0) {
  const root = { children: [] };
  const stack = [root];
  let fence = null;
  let mdRun = null;
  const top = () => stack[stack.length - 1];
  const flush = () => {
    if (mdRun) top().children.push(mdRun);
    mdRun = null;
  };
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n];
    const where = `${file}:${n + 1 + lineOffset}`;
    if (fence) {
      (mdRun ??= { type: "md", lines: [], line: n + 1 }).lines.push(line);
      if (new RegExp(`^ {0,3}${fence[0]}{${fence.length},}\\s*$`).test(line)) fence = null;
      continue;
    }
    const f = FENCE.exec(line);
    if (f) {
      fence = f[1];
      (mdRun ??= { type: "md", lines: [], line: n + 1 }).lines.push(line);
      continue;
    }
    let m;
    if (CLOSE.test(line)) {
      if (stack.length === 1) throw new BookError("::: closes a block that was never opened", where);
      flush();
      stack.pop();
      continue;
    }
    if ((m = OPEN.exec(line))) {
      if (!KINDS.has(m[1])) throw new BookError(`unknown block "::: ${m[1]}" — use one of ${[...KINDS].join(", ")}`, where);
      flush();
      const block = { type: "block", kind: m[1], id: m[2], title: m[3] ?? "", children: [], where };
      top().children.push(block);
      stack.push(block);
      continue;
    }
    if ((m = HEADING.exec(line)) && stack.length === 1) {
      flush();
      top().children.push({ type: "heading", level: m[1].length, text: m[2], id: m[3], where });
      continue;
    }
    if ((m = NOTE_DEF.exec(line))) {
      if (notes.defs.has(m[1])) throw new BookError(`note [^${m[1]}] is defined twice`, where);
      let text = m[2];
      while (n + 1 < lines.length && /^ {4}\S/.test(lines[n + 1])) text += " " + lines[++n].trim();
      notes.defs.set(m[1], { text, where });
      continue;
    }
    (mdRun ??= { type: "md", lines: [], line: n + 1 }).lines.push(line);
  }
  if (fence) throw new BookError(`a code block opened with ${fence} is never closed`, file);
  if (stack.length > 1) throw new BookError(`"::: ${top().kind}" is never closed`, top().where);
  flush();
  return root.children;
}

/* Top-level ordered-list items of a run of Markdown ("1. …", continuation lines kept). */
function listItems(text, where) {
  const items = [];
  for (const line of text.split("\n")) {
    const m = /^(\d+)[.)]\s+(.*)$/.exec(line);
    if (m) items.push({ n: Number(m[1]), lines: [m[2]] });
    else if (items.length) items[items.length - 1].lines.push(line.replace(/^ {1,4}/, ""));
    else if (line.trim()) throw new BookError("an exercises/answers block holds a numbered list only (1. … 2. …)", where);
  }
  return items.map((it) => ({ n: it.n, text: it.lines.join("\n").trim() }));
}

/* ---------- a chapter ---------- */

function frontMatter(src, file) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(src);
  if (!m) return { data: {}, body: src, offset: 0 };
  try {
    return { data: YAML.parse(m[1]) ?? {}, body: src.slice(m[0].length), offset: m[0].split("\n").length - 1 };
  } catch (e) {
    throw new BookError(`front matter: ${e.message}`, file);
  }
}

/**
 * One chapter file → { id, number, title, short, sections, html (with
 * placeholders), exercises, notes, … }. `book` collects what spans chapters:
 * ids (for [@id]), the index, the deferred placeholders.
 */
export function parseChapter(src, { file = "chapter.md", number, book }) {
  const { data, body, offset } = frontMatter(String(src).replace(/\r\n?/g, "\n"), file);
  const notes = { defs: new Map(), order: [] };
  const lines = body.split("\n");
  const nodes = tokenize(lines, file, notes, offset);

  const first = nodes.findIndex((n) => n.type !== "md" || n.lines.some((l) => l.trim()));
  const head = nodes[first];
  if (!head || head.type !== "heading" || head.level !== 1) throw new BookError("a chapter starts with its title: # Title", file);
  nodes.splice(0, first + 1);

  const id = data.id ?? head.id ?? `chuong-${number}`;
  const chapter = {
    file,
    id,
    number,
    title: head.text,
    titleHtml: mdInline(head.text),
    short: data.short ?? head.text,
    sections: [],
    exerciseBlocks: [],
    exercises: 0,
    notes,
    margins: [],
  };
  const counters = {};
  const defer = book.deferred;
  const label = (kind) => `${LABELS[kind]} ${number}.${(counters[kind] = (counters[kind] ?? 0) + 1)}`;
  const register = (rid, entry, where) => {
    if (book.ids.has(rid)) throw new BookError(`id "${rid}" is used twice`, where);
    book.ids.set(rid, entry);
  };
  register(id, { label: `${LABELS.chapter} ${number}`, kind: "chapter" }, file);

  const on = {
    note: (name) => {
      if (!notes.order.includes(name)) notes.order.push(name);
      const k = notes.order.indexOf(name) + 1;
      return defer.add(() => `<sup class="bk-noteref" id="${id}-noteref-${k}"><a href="#${id}-note-${k}">${k}</a></sup>`);
    },
    index: (term, entry) => {
      const anchor = `ix-${book.index.length + 1}`;
      book.index.push({ entry, anchor, chapter: id });
      return [defer.add(() => `<span class="bk-ix" id="${anchor}">`), defer.add(() => "</span>")];
    },
    ref: (target, withPage) =>
      defer.add((ctx) => {
        const t = book.ids.get(target);
        if (!t) throw new BookError(`[@${target}] refers to an id that does not exist`, file);
        const page = withPage ? ctx.pageOf(target) : null;
        const where = page ? ` (${LABELS.page}&nbsp;<span class="bk-pg">${page}</span>)` : "";
        return `<a class="bk-ref" href="#${target}">${esc(t.label).replace(/ /g, "&nbsp;")}</a>${where}`;
      }),
  };
  const markdown = (text) => md(inlineExtensions(text, on));
  const inline = (text) => mdInline(inlineExtensions(text, on));
  /* "<p>…" → "<p><span class=bk-label>Định lý 1.2</span> …": the label runs into the text. */
  const runIn = (html, labelHtml) => (/^<p>/.test(html) ? html.replace(/^<p>/, `<p>${labelHtml} `) : `<p>${labelHtml}</p>\n${html}`);

  let sectionNo = 0;
  let lastExercises = null;

  const renderNodes = (list) => list.map(renderNode).join("\n");
  function renderNode(node) {
    if (node.type === "md") return markdown(node.lines.join("\n"));
    if (node.type === "heading") {
      if (node.level === 1) throw new BookError("one # title per chapter file; use ## for sections", node.where);
      if (node.level === 2) {
        sectionNo += 1;
        const sid = node.id ?? `${id}-${sectionNo}`;
        const num = `${number}.${sectionNo}`;
        register(sid, { label: `${LABELS.section} ${num}`, kind: "section" }, node.where);
        chapter.sections.push({ id: sid, number: num, title: node.text, titleHtml: inline(node.text) });
        return `<h2 class="bk-section" id="${sid}"><span class="bk-num">${num}</span> ${inline(node.text)}</h2>`;
      }
      const sid = node.id ? ` id="${node.id}"` : "";
      if (node.id) register(node.id, { label: node.text, kind: "subsection" }, node.where);
      return `<h3 class="bk-subsection"${sid}>${inline(node.text)}</h3>`;
    }
    return renderBlock(node);
  }

  function renderBlock(b) {
    const inner = () => renderNodes(b.children);
    const title = b.title ? inline(b.title) : "";
    const numbered = NUMBERED[b.kind];
    let bid = b.id;
    let text = null;
    if (numbered) {
      text = label(numbered);
      bid ??= `${id}-${b.kind}-${counters[numbered]}`;
      register(bid, { label: text, kind: b.kind }, b.where);
    } else if (b.id) {
      register(b.id, { label: b.title || LABELS[b.kind], kind: b.kind }, b.where);
    }
    const idAttr = bid ? ` id="${bid}"` : "";
    switch (b.kind) {
      case "objectives":
      case "summary":
        return `<section class="bk-box bk-${b.kind}"${idAttr}>\n<p class="bk-box-title">${title || LABELS[b.kind]}</p>\n${inner()}\n</section>`;
      case "note":
      case "tip":
        return `<aside class="bk-callout bk-${b.kind}"${idAttr} role="note">\n<p class="bk-callout-title">${LABELS[b.kind]}${title ? `: ${title}` : ""}</p>\n${inner()}\n</aside>`;
      case "definition":
      case "theorem":
      case "example": {
        const head = `<span class="bk-label">${text}${title ? ` <span class="bk-label-title">(${title})</span>` : ""}.</span>`;
        return `<div class="bk-${b.kind}"${idAttr}>\n${runIn(inner(), head)}\n</div>`;
      }
      case "solution":
        return `<div class="bk-solution"${idAttr}>\n${runIn(inner(), `<span class="bk-label">${title || LABELS.solution}.</span>`)}\n</div>`;
      case "figure":
        return `<figure class="bk-figure"${idAttr}>\n${inner()}\n<figcaption><span class="bk-label">${text}.</span> ${title}</figcaption>\n</figure>`;
      case "table":
      case "listing":
        return `<figure class="bk-${b.kind}"${idAttr}>\n<figcaption><span class="bk-label">${text}.</span> ${title}</figcaption>\n${inner()}\n</figure>`;
      case "margin": {
        const mid = bid ?? `${id}-margin-${chapter.margins.length + 1}`;
        chapter.margins.push(mid);
        const side = defer.add((ctx) => ctx.marginSide(mid));
        return `<aside class="bk-margin bk-margin-${side}" id="${mid}" role="note">\n${inner()}\n</aside>`;
      }
      case "exercises": {
        if (b.children.some((c) => c.type !== "md")) throw new BookError("an exercises block holds a numbered list only", b.where);
        const items = listItems(b.children.map((c) => c.lines.join("\n")).join("\n"), b.where);
        const block = { id: bid ?? `${id}-exercises-${chapter.exerciseBlocks.length + 1}`, items: [], answers: null };
        for (const it of items) {
          chapter.exercises += 1;
          const eid = `${id}-bai-${chapter.exercises}`;
          const elabel = `${LABELS.exercise} ${number}.${chapter.exercises}`;
          register(eid, { label: elabel, kind: "exercise" }, b.where);
          block.items.push({ id: eid, label: elabel, html: runIn(markdown(it.text), `<span class="bk-label">${elabel}.</span>`) });
        }
        chapter.exerciseBlocks.push(block);
        lastExercises = block;
        const footer = defer.add((ctx) => {
          if (!block.answers || !ctx.answersShown) return "";
          const page = ctx.pageOf(block.answers.id);
          const at = page ? ` ${LABELS.page}&nbsp;<span class="bk-pg">${page}</span>` : "";
          return `<p class="bk-exercises-answers"><a href="#${block.answers.id}">${LABELS.seeAnswers}</a>${at ? `:${at}` : ""}.</p>`;
        });
        return [
          `<section class="bk-exercises" id="${block.id}">`,
          `<p class="bk-box-title">${title || LABELS.exercises}</p>`,
          `<ol class="bk-exercise-list">`,
          ...block.items.map((it) => `<li id="${it.id}">${it.html}</li>`),
          `</ol>`,
          footer,
          `</section>`,
        ].join("\n");
      }
      case "answers": {
        if (!lastExercises) throw new BookError("an answers block follows the exercises it answers", b.where);
        if (lastExercises.answers) throw new BookError("these exercises already have answers", b.where);
        const items = listItems(b.children.map((c) => (c.type === "md" ? c.lines.join("\n") : "")).join("\n"), b.where);
        const answers = { id: `${lastExercises.id}-dap-an`, items: [] };
        for (const it of items) {
          const ex = lastExercises.items[it.n - 1];
          if (!ex) throw new BookError(`answer ${it.n}. has no exercise ${it.n} in the block above`, b.where);
          answers.items.push({ id: `${ex.id}-dap-an`, exercise: ex, html: markdown(it.text) });
        }
        lastExercises.answers = answers;
        return "";
      }
      default:
        throw new BookError(`unknown block ${b.kind}`, b.where);
    }
  }

  let html = renderNodes(nodes);

  // Notes: every reference defined, every definition used.
  for (const name of notes.order) if (!notes.defs.has(name)) throw new BookError(`note [^${name}] has no definition "[^${name}]: …"`, file);
  for (const [name, def] of notes.defs) if (!notes.order.includes(name)) throw new BookError(`note [^${name}] is defined but never referenced`, def.where);
  chapter.notesHtml = notes.order.length
    ? [
        `<section class="bk-notes" aria-label="${LABELS.notes}">`,
        `<p class="bk-box-title">${LABELS.notes}</p>`,
        `<ol>`,
        ...notes.order.map((name, i) => {
          const k = i + 1;
          const back = defer.add((ctx) => {
            const page = ctx.pageOf(`${id}-noteref-${k}`);
            return page ? ` <a class="bk-back" href="#${id}-noteref-${k}">(${LABELS.pageShort}&nbsp;<span class="bk-pg">${page}</span>)</a>` : ` <a class="bk-back" href="#${id}-noteref-${k}">(${LABELS.back})</a>`;
          });
          return `<li id="${id}-note-${k}">${inline(notes.defs.get(name).text)}${back}</li>`;
        }),
        `</ol>`,
        `</section>`,
      ].join("\n")
    : "";
  chapter.html = html;
  return chapter;
}

/* ---------- the book ---------- */

const PART_ORDINAL = (n) => LABELS.partOrdinals[n - 1] ?? String(n);

/**
 * Read a book directory (or its book.yaml): config, preface, parts and
 * chapters, parsed. Throws BookError naming the file and line of a problem.
 */
export function loadBook(path) {
  const file = existsSync(join(path, "book.yaml")) ? join(path, "book.yaml") : path;
  if (!existsSync(file)) throw new BookError(`no book.yaml in ${path}`);
  const dir = dirname(resolvePath(file));
  let config;
  try {
    config = YAML.parse(readFileSync(file, "utf8")) ?? {};
  } catch (e) {
    throw new BookError(`book.yaml: ${e.message}`);
  }
  const read = (rel) => {
    const p = join(dir, rel);
    if (!existsSync(p)) throw new BookError(`book.yaml names ${rel}, which does not exist`);
    return readFileSync(p, "utf8");
  };
  return parseBook(config, { read, dir });
}

/**
 * The same from memory: `config` as book.yaml would give it, `read(file)`
 * returns a source file's text.
 */
export function parseBook(config, { read, dir = "." }) {
  for (const k of ["title", "authors"]) if (!config[k]) throw new BookError(`book.yaml: "${k}" is required`);
  const format = config.format ?? "book";
  if (!BOOK_FORMATS.includes(format)) throw new BookError(`book.yaml: format "${format}" — use one of ${BOOK_FORMATS.join(", ")}`);
  if (config.parts && config.chapters) throw new BookError('book.yaml: give "parts" (each with chapters) or "chapters", not both');
  const parts = config.parts ?? [{ title: null, chapters: config.chapters ?? [] }];
  if (!parts.some((p) => p.chapters?.length)) throw new BookError("book.yaml: no chapters");

  const book = {
    dir,
    config: { ...config, format, authors: [].concat(config.authors) },
    ids: new Map(),
    index: [],
    deferred: new Deferred(),
    parts: [],
    chapters: [],
  };
  let number = 0;
  parts.forEach((p, pi) => {
    const part = p.title ? { id: `phan-${pi + 1}`, number: pi + 1, label: `${LABELS.part} ${PART_ORDINAL(pi + 1)}`, title: p.title, titleHtml: mdInline(p.title), chapters: [] } : { id: null, chapters: [] };
    for (const f of p.chapters ?? []) {
      const chapter = parseChapter(read(f), { file: f, number: ++number, book });
      chapter.part = part.id;
      part.chapters.push(chapter);
      book.chapters.push(chapter);
    }
    book.parts.push(part);
  });
  if (config.preface) {
    const notes = { defs: new Map(), order: [] };
    const nodes = tokenize(read(config.preface).replace(/\r\n?/g, "\n").split("\n"), config.preface, notes);
    if (nodes.some((n) => n.type !== "md")) throw new BookError("the preface is plain Markdown (no # title, blocks or notes)", config.preface);
    book.preface = md(nodes.map((n) => n.lines.join("\n")).join("\n"));
  }
  book.hasAnswers = config.answers !== false && book.chapters.some((c) => c.exerciseBlocks.some((b) => b.answers));
  book.hasIndex = config.index !== false && book.index.length > 0;
  return book;
}
