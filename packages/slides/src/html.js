/* ============================================================
   html.js — a parsed deck → HTML.

   One slide is one <section class="th-slide">, laid out by slides.css
   on the slide page (theme.js). The same sections make:

     · the screen deck: every slide + the runtime (keyboard, presenter
       view, timer) — deckDocument(deck, { mode: "screen" });
     · the print document handed to @thichhoc-org/print: no script, one page
       per slide, an exercise twice (question, then answer) —
       deckDocument(deck, { mode: "print" });
     · one slide for a PNG — deckDocument(deck, { mode: "print", only }).

   Text goes through @thichhoc-org/markdown (sanitised, KaTeX, Vietnamese
   spacing). The logo comes from @thichhoc-org/brand, never drawn here.
   ============================================================ */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lockupSvg, motifSvg } from "@thichhoc-org/brand";
import { MarkdownError, isSafeUrl, renderMarkdown } from "@thichhoc-org/markdown";
import { DeckError, blocksOf } from "./parse.js";
import { geometry, themeCss } from "./theme.js";

const HERE = dirname(fileURLToPath(import.meta.url));
export const SLIDES_CSS = join(HERE, "slides.css");
export const RUNTIME_JS = join(HERE, "runtime", "deck.js");
export const RUNTIME_CSS = join(HERE, "runtime", "deck.css");
const read = (p) => readFileSync(p, "utf8");

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pad2 = (n) => String(n).padStart(2, "0");

/* ---------- text ---------- */

function md(text, where) {
  try {
    return renderMarkdown(text, { strict: true });
  } catch (e) {
    if (e instanceof MarkdownError) throw new DeckError(`${where}: the formula "${e.tex}" does not parse — ${e.message}`);
    throw e;
  }
}
function inline(text, where) {
  try {
    return renderMarkdown(text, { strict: true, inline: true });
  } catch (e) {
    if (e instanceof MarkdownError) throw new DeckError(`${where}: the formula "${e.tex}" does not parse — ${e.message}`);
    throw e;
  }
}
const joinBlocks = (blocks) => blocks.map((b) => b.lines.join("\n")).join("\n\n");

/** The first heading of a slide (the slide title) and the blocks after it. */
function titled(blocks) {
  const i = blocks.findIndex((b) => b.type === "heading");
  if (i === -1) return { title: null, rest: blocks };
  return { title: blocks[i], rest: [...blocks.slice(0, i), ...blocks.slice(i + 1)] };
}

function image(b, where, cls = "") {
  if (!isSafeUrl(b.src)) throw new DeckError(`${where}: the image URL "${b.src}" is not allowed (relative paths and https only)`);
  if (!b.alt.trim()) throw new DeckError(`${where}: the image ${b.src} needs a description: ![what it shows](${b.src})`);
  return `<img${cls ? ` class="${cls}"` : ""} src="${esc(b.src)}" alt="${esc(b.alt)}">`;
}

/* ---------- layouts: each returns the inner HTML of .content ---------- */

const eyebrow = (text) => (text ? `<p class="eyebrow">${esc(text)}</p>` : "");

function slideTitle(h, where) {
  return h ? `<h2 class="slide-title">${inline(h.text, where)}</h2>` : "";
}

const LAYOUTS = {
  title(s, ctx) {
    const { title, rest } = titled(s.blocks);
    const sub = rest.length ? md(joinBlocks(rest), ctx.where) : ctx.meta.subtitle ? `<p>${inline(ctx.meta.subtitle, ctx.where)}</p>` : "";
    const by = [ctx.meta.author, ctx.meta.date].filter(Boolean).map(esc).join(" · ");
    return (
      eyebrow(s.directives.eyebrow ?? ctx.meta.eyebrow) +
      `<h1 class="display">${inline(title?.text ?? ctx.meta.title, ctx.where)}</h1>` +
      (sub ? `<div class="lead">${sub}</div>` : "") +
      (by ? `<p class="byline">${by}</p>` : "")
    );
  },

  section(s, ctx) {
    const { title, rest } = titled(s.blocks);
    if (!title) throw new DeckError(`${ctx.where}: a section slide needs a heading`);
    return (
      eyebrow(s.directives.eyebrow ?? `Phần ${ctx.section}`) +
      `<h1 class="display">${inline(title.text, ctx.where)}</h1>` +
      (rest.length ? `<div class="lead">${md(joinBlocks(rest), ctx.where)}</div>` : "")
    );
  },

  agenda(s, ctx) {
    const { title, rest } = titled(s.blocks);
    const list = rest.find((b) => b.type === "list");
    if (!list) throw new DeckError(`${ctx.where}: an agenda slide needs a list`);
    const n = list.lines.filter((l) => /^\s{0,3}(\d+[.)]|[-*+])\s/.test(l)).length;
    return (
      eyebrow(s.directives.eyebrow) +
      slideTitle(title, ctx.where) +
      `<div class="agenda${n > 4 ? " agenda--two" : ""}">${md(joinBlocks(rest), ctx.where)}</div>`
    );
  },

  content(s, ctx) {
    const { title, rest } = titled(s.blocks);
    return eyebrow(s.directives.eyebrow) + slideTitle(title, ctx.where) + `<div class="prose">${md(joinBlocks(rest), ctx.where)}</div>`;
  },

  columns(s, ctx) {
    const { title } = titled(s.blocks);
    const [a, b] = s.columns ?? [joinBlocks(titled(s.blocks).rest), ""];
    return (
      eyebrow(s.directives.eyebrow) +
      slideTitle(title, ctx.where) +
      `<div class="cols"><div class="col prose">${md(a, ctx.where)}</div><div class="col prose">${md(b, ctx.where)}</div></div>`
    );
  },

  image(s, ctx) {
    const img = s.blocks.find((b) => b.type === "image");
    if (!img) throw new DeckError(`${ctx.where}: an image slide needs an image: ![description](file)`);
    const { title, rest } = titled(s.blocks.filter((b) => b !== img));
    const text = rest.length ? md(joinBlocks(rest), ctx.where) : "";
    const caption =
      title || text ? `<div class="caption-card">${title ? `<h2 class="slide-title">${inline(title.text, ctx.where)}</h2>` : ""}${text}</div>` : "";
    return `<figure class="bleed">${image(img, ctx.where)}</figure>${caption}`;
  },

  figure(s, ctx) {
    const img = s.blocks.find((b) => b.type === "image");
    if (!img) throw new DeckError(`${ctx.where}: a figure slide needs an image: ![description](file)`);
    const { title, rest } = titled(s.blocks.filter((b) => b !== img));
    const caption = img.title ? `<figcaption>${inline(img.title, ctx.where)}</figcaption>` : "";
    return (
      eyebrow(s.directives.eyebrow) +
      slideTitle(title, ctx.where) +
      `<div class="figure-row"><figure class="figure">${image(img, ctx.where)}${caption}</figure>` +
      (rest.length ? `<div class="side prose">${md(joinBlocks(rest), ctx.where)}</div>` : "") +
      `</div>`
    );
  },

  stat(s, ctx) {
    const { title, rest } = titled(s.blocks);
    if (!title) throw new DeckError(`${ctx.where}: a stat slide needs the number as a heading: # 3 tỉ lần`);
    const [label, ...more] = rest;
    return (
      eyebrow(s.directives.eyebrow) +
      `<p class="stat-number">${inline(title.text, ctx.where)}</p>` +
      (label ? `<div class="stat-label">${md(label.lines.join("\n"), ctx.where)}</div>` : "") +
      (more.length ? `<div class="stat-source">${md(joinBlocks(more), ctx.where)}</div>` : "")
    );
  },

  quote(s, ctx) {
    const q = s.blocks.find((b) => b.type === "quote");
    if (!q) throw new DeckError(`${ctx.where}: a quote slide needs a > quotation`);
    let lines = q.lines.map((l) => l.replace(/^\s{0,3}>\s?/, ""));
    let who = s.blocks.filter((b) => b.type === "paragraph").map((b) => b.text)[0] ?? null;
    const last = lines.findLastIndex((l) => l.trim());
    if (last >= 0 && /^\s*(—|--)\s*/.test(lines[last])) {
      who = lines[last];
      lines = lines.slice(0, last);
    }
    who = who?.replace(/^\s*(—|--)\s*/, "");
    return (
      eyebrow(s.directives.eyebrow) +
      `<div class="quote-mark" aria-hidden="true">“</div>` +
      `<blockquote class="quote">${md(lines.join("\n"), ctx.where)}</blockquote>` +
      (who ? `<p class="attribution">${inline(who, ctx.where)}</p>` : "")
    );
  },

  math(s, ctx) {
    const { title, rest } = titled(s.blocks);
    return eyebrow(s.directives.eyebrow) + slideTitle(title, ctx.where) + `<div class="prose prose--math">${md(joinBlocks(rest), ctx.where)}</div>`;
  },

  code(s, ctx) {
    const { title, rest } = titled(s.blocks);
    return eyebrow(s.directives.eyebrow) + slideTitle(title, ctx.where) + `<div class="prose prose--code">${md(joinBlocks(rest), ctx.where)}</div>`;
  },

  table(s, ctx) {
    const { title, rest } = titled(s.blocks);
    if (!rest.some((b) => b.type === "table")) throw new DeckError(`${ctx.where}: a table slide needs a Markdown table`);
    return eyebrow(s.directives.eyebrow) + slideTitle(title, ctx.where) + `<div class="prose prose--table">${md(joinBlocks(rest), ctx.where)}</div>`;
  },

  exercise(s, ctx) {
    const { title, rest } = titled(s.blocks);
    const answer = s.answer
      ? `<div class="answer" data-step="1"><p class="answer-label">Đáp án</p><div class="prose">${md(s.answer, ctx.where)}</div></div>`
      : "";
    return (
      eyebrow(s.directives.eyebrow ?? "Câu hỏi") +
      slideTitle(title, ctx.where) +
      `<div class="exercise"><div class="question prose">${md(joinBlocks(rest), ctx.where)}</div>${answer}</div>`
    );
  },

  closing(s, ctx) {
    const { title, rest } = titled(s.blocks);
    const contact = ctx.meta.contact?.length
      ? `<ul class="contact">${ctx.meta.contact.map((c) => `<li>${inline(c, ctx.where)}</li>`).join("")}</ul>`
      : "";
    return (
      eyebrow(s.directives.eyebrow) +
      `<h1 class="display">${inline(title?.text ?? "Cảm ơn", ctx.where)}</h1>` +
      (rest.length ? `<div class="lead">${md(joinBlocks(rest), ctx.where)}</div>` : "") +
      contact
    );
  },
};

/** Layouts that carry the footer (logo, deck footer, slide number) by default. */
const NO_CHROME = new Set(["title", "closing", "image"]);
/** Layouts with the logo at the top-left, large. */
const TOP_LOGO = new Set(["title", "closing"]);
/** Layouts that carry the daisy motif. */
const MOTIF = new Set(["title", "section", "quote", "closing"]);

/**
 * One slide as a <section>. `state.step`: how many hidden steps are shown
 * (Infinity: all). `ctx` carries the deck meta, the slide count and the
 * running section number.
 */
export function slideHtml(slide, ctx, { step = 0, idPrefix = "" } = {}) {
  const where = `slide ${slide.index}`;
  const c = { ...ctx, where };
  const inner = LAYOUTS[slide.layout](slide, c);
  const dark = slide.theme !== "paper";
  const id = `${idPrefix}s${slide.index}`;
  const steps = slide.answer != null ? 1 : 0;
  const showChrome = slide.directives.chrome ? slide.directives.chrome !== "none" : !NO_CHROME.has(slide.layout);
  const logo = (cls, height) =>
    `<div class="${cls}">${lockupSvg({ theme: dark ? "dark" : "light", domain: true, height, idSuffix: `${id}${cls}`, title: "thichhoc.com" })}</div>`;
  const footerText = slide.directives.footer ?? ctx.meta.footer ?? "";
  const chrome = showChrome
    ? `<footer class="chrome">${logo("chrome-logo", 200)}<span class="chrome-text">${esc(footerText)}</span>` +
      `<span class="chrome-num"><span class="sr-only">Trang chiếu </span>${pad2(slide.index)}<span class="chrome-total"> / ${pad2(ctx.total)}</span></span></footer>`
    : "";
  const motif = MOTIF.has(slide.layout)
    ? `<div class="motif" aria-hidden="true">${motifSvg(1000, { strokeWidth: 3, idSuffix: `${id}m` })}</div>`
    : "";
  const top = TOP_LOGO.has(slide.layout) ? `<header class="top">${logo("top-logo", 200)}</header>` : "";
  const notes = slide.notes ? `<aside class="notes">${md(slide.notes, `${where} (notes)`)}</aside>` : "";
  const cls = ["th-slide", `layout-${slide.layout}`, `theme-${slide.theme}`, steps && step >= steps ? "is-revealed" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    `<section class="${cls}" id="${id}" data-index="${slide.index}" data-steps="${steps}" aria-roledescription="slide" aria-label="${slide.index} / ${ctx.total}">` +
    motif +
    `<div class="frame">${top}<div class="content" data-fit>${inner}</div>${chrome}</div>` +
    notes +
    `</section>`
  );
}

/** Every slide's HTML, in order, with the running section number. */
export function slidesHtml(deck, { steps = "last", only, answers = deck.meta.answers } = {}) {
  const total = deck.slides.length;
  const out = [];
  const problems = [];
  let section = 0;
  for (const slide of deck.slides) {
    if (slide.layout === "section") section++;
    if (only && slide.index !== only) continue;
    const ctx = { meta: deck.meta, total, section };
    try {
      if (steps === "each" && slide.answer != null) {
        out.push(slideHtml(slide, ctx, { step: 0, idPrefix: "q" }));
        if (answers) out.push(slideHtml(slide, ctx, { step: 1 }));
      } else {
        out.push(slideHtml(slide, ctx, { step: steps === "last" && answers ? Infinity : 0 }));
      }
    } catch (e) {
      if (!(e instanceof DeckError)) throw e;
      problems.push(...e.problems);
    }
  }
  if (problems.length) throw new DeckError(problems.join("\n"), problems);
  return out;
}

/** The stylesheet every deck carries (after tokens.css and markdown.css). */
export function deckCss() {
  return themeCss() + "\n" + read(SLIDES_CSS);
}

/**
 * The deck as one HTML document.
 *   mode "screen": every slide, the runtime and its styles; `head` is extra
 *                  markup for <head> (fonts, KaTeX: the caller's assets).
 *   mode "print":  no script; an exercise prints twice (question, then the
 *                  answer) unless `answers: false`; `only` keeps one slide
 *                  (in its final state, or `step`).
 */
export function deckDocument(deck, { mode = "print", only, step, answers = deck.meta.answers, head = "" } = {}) {
  const g = geometry();
  const screen = mode === "screen";
  const sections = only
    ? slidesHtml(deck, { only, steps: step === 0 ? "first" : "last", answers })
    : slidesHtml(deck, { steps: screen ? "first" : "each", answers });
  const notesData = screen
    ? `<script type="application/json" id="th-deck-meta">${JSON.stringify({
        title: deck.meta.title,
        total: deck.slides.length,
        duration: deck.meta.duration ?? null,
      }).replace(/</g, "\\u003c")}</script>`
    : "";
  return `<!doctype html>
<html lang="${esc(deck.meta.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(deck.meta.title)}</title>
${head}<style data-thichhoc-slides>
${deckCss()}
${screen ? read(RUNTIME_CSS) : ""}
</style>
</head>
<body class="${screen ? "th-screen" : "th-print"}">
<main class="th-deck" data-raster="${g.raster.width}x${g.raster.height}">
${sections.join("\n")}
</main>
${screen ? `${notesData}\n<script>\n${read(RUNTIME_JS)}\n</script>` : ""}
</body>
</html>
`;
}

/** Relative files a deck links (images): what a build copies beside index.html. */
export function linkedFiles(deck) {
  const files = new Set();
  const scan = (text) => {
    for (const b of blocksOf(text)) if (b.type === "image" && !/^[a-z]+:/i.test(b.src)) files.add(b.src);
    for (const m of text.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)/g)) if (!/^[a-z]+:/i.test(m[1])) files.add(m[1]);
  };
  for (const s of deck.slides) {
    scan(s.body);
    if (s.columns) s.columns.forEach(scan);
    if (s.answer) scan(s.answer);
  }
  return [...files].sort();
}
