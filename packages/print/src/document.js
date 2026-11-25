/* ============================================================
   document.js — source + options → one self-contained HTML document.

   The engine opens this document in Chromium and prints it. Every
   asset it needs is served by the engine from a private origin
   (render.js), under ASSET_PATH:

     · the brand faces from @thichhoc-org/brand/fonts, as @font-face;
     · KaTeX's stylesheet and fonts (from @thichhoc-org/markdown's katex);
     · tokens.css + print.css (@thichhoc-org/tokens), markdown.css, base.css;
     · the @page rules, written here from the JS tokens (@page cannot
       read custom properties): size, margins, running heads/footers.

   The caller's HTML is a body fragment or a full document; in a full
   document the engine's styles go FIRST in <head>, so the document's
   own styles win.
   ============================================================ */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@thichhoc-org/tokens";
import { renderMarkdown } from "@thichhoc-org/markdown";

const HERE = dirname(fileURLToPath(import.meta.url));
const resolvePath = (spec) => fileURLToPath(import.meta.resolve(spec));
const read = (p) => readFileSync(p, "utf8");

export const FONTS_DIR = dirname(resolvePath("@thichhoc-org/brand/fonts.json"));
const MARKDOWN_CSS = resolvePath("@thichhoc-org/markdown/markdown.css");
export const KATEX_DIR = dirname(createRequire(resolvePath("@thichhoc-org/markdown")).resolve("katex/dist/katex.min.css"));
const FONTS = JSON.parse(read(join(FONTS_DIR, "fonts.json")));

/** Path under the document's origin where the engine serves its assets. */
export const ASSET_PATH = "/_thichhoc-print/";

/** Page formats, from tokens.page. */
export const FORMATS = Object.keys(tokens.page);

/** Font families a document may use: the brand faces and KaTeX's. */
export const FONT_FAMILIES = [...new Set(Object.values(FONTS.files).map((f) => f.family))];

export class PrintError extends Error {
  constructor(message, problems = [message]) {
    super(message);
    this.name = "PrintError";
    this.problems = problems;
  }
}

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cssString = (s) => `"${String(s).replace(/[\\"]/g, "\\$&").replace(/\n/g, "\\a ")}"`;
const mm = (n) => `${+n.toFixed(3)}mm`;

/* ---------- geometry ---------- */

/**
 * The page box Chromium lays out, in mm: the trimmed size from tokens.page,
 * plus the bleed on every side when print-ready (the margins grow by the
 * same amount, so the text block stays where it is relative to the trim).
 */
export function pageGeometry(format = "a4", { printReady = false, margin } = {}) {
  const p = customFormat(format) ?? tokens.page[format];
  if (!p) throw new PrintError(`unknown format "${format}" — use one of ${FORMATS.join(", ")}, or { width, height } in mm`);
  const bleed = printReady ? tokens.print.bleed.value : 0;
  const [top, outside, bottom, inside] = margin ?? p.margin;
  return {
    format: typeof format === "string" ? format : "custom",
    trim: { width: p.width, height: p.height },
    bleed,
    width: p.width + 2 * bleed,
    height: p.height + 2 * bleed,
    margin: { top: top + bleed, outside: outside + bleed, bottom: bottom + bleed, inside: inside + bleed },
  };
}

/* A computed page size (a book cover: two covers + the spine), in mm:
   { width, height, margin? } — margin defaults to none. */
function customFormat(format) {
  if (typeof format !== "object" || format === null) return null;
  const { width, height, margin = [0, 0, 0, 0] } = format;
  if (!(width > 0 && height > 0)) throw new PrintError("a custom format needs { width, height } in mm");
  if (!Array.isArray(margin) || margin.length !== 4) throw new PrintError("a custom format's margin is [top, outside, bottom, inside] in mm");
  return { width, height, margin };
}

/* ---------- @page ---------- */

const BOXES = { header: "top", footer: "bottom" };
const SIDES = ["left", "center", "right"];

/* "Trang {page}/{pages}" → "Trang " counter(page) "/" counter(pages).
   A {name} of `pageText` becomes that page's own string (see pageTextCss). */
function marginContent(text, pageText = {}) {
  const parts = String(text).split(/(\{[a-z][a-z0-9-]*\})/).filter(Boolean);
  return parts
    .map((p) => {
      if (p === "{page}") return "counter(page)";
      if (p === "{pages}") return "counter(pages)";
      const name = /^\{([a-z][a-z0-9-]*)\}$/.exec(p)?.[1];
      if (name && Object.hasOwn(pageText, name)) return `counter(page, th-page-text-${name})`;
      return cssString(p);
    })
    .join(" ");
}

/* Text that differs on every page — a chapter title in the running head, a
   folio that skips blank pages — without named pages or string-set: one
   @counter-style per name whose n-th symbol is page n's text, drawn with
   counter(page, …) in a margin box. Pages past the list print nothing. */
function pageTextCss(pageText = {}) {
  const names = Object.keys(pageText);
  if (!names.length) return "";
  const out = ['@counter-style th-page-text-none { system: cyclic; symbols: ""; }'];
  for (const name of names) {
    if (!/^[a-z][a-z0-9-]*$/.test(name) || name === "page" || name === "pages") {
      throw new PrintError(`pageText: "${name}" is not a usable name (lowercase letters, digits and -, not page/pages)`);
    }
    const texts = pageText[name];
    if (!Array.isArray(texts)) throw new PrintError(`pageText.${name} must be an array of strings, one per page`);
    const symbols = texts.length ? texts.map((t) => cssString(t ?? "")).join(" ") : '""';
    out.push(`@counter-style th-page-text-${name} { system: fixed 1; symbols: ${symbols}; fallback: th-page-text-none; }`);
  }
  return out.join("\n");
}

function marginBoxes(slots, { mirror = false, padding = "0mm", pageText } = {}) {
  const out = [];
  for (const [slot, edge] of Object.entries(BOXES)) {
    if (!(slot in slots)) continue;
    const texts = slots[slot] ?? {};
    for (const side of SIDES) {
      const from = mirror && side !== "center" ? (side === "left" ? "right" : "left") : side;
      const text = texts[from];
      const pad = edge === "top" ? `padding-top: ${padding};` : `padding-bottom: ${padding};`;
      out.push(`  @${edge}-${side} { content: ${text ? marginContent(text, pageText) : "none"}; ${text ? pad : ""} }`);
    }
  }
  return out.join("\n");
}

const DEFAULT_FOOTER = { right: "Trang {page}/{pages}" };

/**
 * The @page rules for a format. `header` / `footer` are { left, center, right }
 * strings in which {page} and {pages} become the page counters; null removes
 * them. `firstPage` overrides header/footer on page 1. `duplex` mirrors the
 * margins and swaps left/right header and footer slots on left-hand pages, so
 * `right` always means the outside edge.
 */
export function pageCss(options = {}) {
  const { format = "a4", printReady = false, duplex = false, firstPage, pageText } = options;
  const g = pageGeometry(format, options);
  const footer = "footer" in options ? options.footer : format === "slide" ? null : DEFAULT_FOOTER;
  const header = options.header ?? null;
  const pad = mm(g.bleed);
  const pt = tokens.printText["running-head"];
  const face = tokens.font[pt.font];
  const { top, outside, bottom, inside } = g.margin;
  const lines = [
    "@page {",
    `  size: ${mm(g.width)} ${mm(g.height)};`,
    `  margin: ${mm(top)} ${mm(outside)} ${mm(bottom)} ${mm(inside)};`,
    marginBoxes({ header, footer }, { padding: pad, pageText }),
    "}",
  ];
  if (duplex) {
    lines.push(
      "@page :left {",
      `  margin: ${mm(top)} ${mm(inside)} ${mm(bottom)} ${mm(outside)};`,
      marginBoxes({ header, footer }, { mirror: true, padding: pad, pageText }),
      "}",
    );
  }
  if (firstPage) {
    lines.push("@page :first {", marginBoxes({ header, footer, ...firstPage }, { padding: pad, pageText }), "}");
  }
  // Margin boxes do not inherit from the document: give them the running-head style.
  const boxes = ["top", "bottom"].flatMap((e) => SIDES.map((s) => `@${e}-${s}`));
  lines.push(
    "@page {",
    ...boxes.map(
      (b) =>
        `  ${b} { font-family: "${face.family}", ${face.fallback}; font-size: ${pt.size}pt; font-weight: ${pt.weight}; letter-spacing: ${pt.tracking}em; color: ${tokens.color.light.ink}; }`,
    ),
    "}",
    `:root { --th-bleed: ${pad}; --th-page-width: ${mm(g.width)}; --th-page-height: ${mm(g.height)}; }`,
    pageTextCss(pageText),
  );
  return lines.filter(Boolean).join("\n") + "\n";
}

/* ---------- stylesheets ---------- */

function fontFaces(base) {
  return Object.values(FONTS.files)
    .map((f) => {
      const [lo, hi] = f.weight;
      return (
        `@font-face { font-family: "${f.family}"; src: url("${base}fonts/${f.file}") format("truetype"); ` +
        `font-weight: ${lo === hi ? lo : `${lo} ${hi}`}; font-style: normal; font-display: block; }`
      );
    })
    .join("\n");
}

/* Extra faces a template brings (options.fonts), served under extra-fonts/<i>/. */
function extraFontFaces(fonts = [], base) {
  return fonts
    .map((f, i) => {
      if (!f?.family || !f?.file) throw new PrintError("each entry of `fonts` needs a family and a file");
      const name = encodeURIComponent(f.file.split(/[\\/]/).pop());
      return (
        `@font-face { font-family: "${f.family}"; src: url("${base}extra-fonts/${i}/${name}"); ` +
        `font-weight: ${f.weight ?? 400}; font-style: ${f.style ?? "normal"}; font-display: block; }`
      );
    })
    .join("\n");
}

let shared;
/** The stylesheet every document gets, before the template's own CSS. */
function baseStyles(assetBase) {
  shared ??= {
    tokens: read(resolvePath("@thichhoc-org/tokens/tokens.css")),
    print: read(resolvePath("@thichhoc-org/tokens/print.css")),
    // KaTeX's @import is resolved here, its font URLs pointed at the engine.
    katex: read(join(KATEX_DIR, "katex.min.css")),
    markdown: read(MARKDOWN_CSS).replace(/@import [^;]+;/g, ""),
    base: read(join(HERE, "base.css")),
  };
  return [
    fontFaces(assetBase),
    shared.tokens,
    shared.print,
    shared.katex.replace(/url\(fonts\//g, `url(${assetBase}katex/fonts/`),
    shared.markdown,
    shared.base,
  ].join("\n");
}

/* ---------- the document ---------- */

const textOf = (html) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/** The document title: options.title, else <title>, else the first <h1>. */
export function titleOf(html, title) {
  if (title) return title;
  const t = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) ?? /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  return t ? textOf(t[1]) : "";
}

/**
 * The full HTML document for a source ({ html } or { markdown }), as the
 * engine opens it: its assets resolve only through the engine's origin.
 * Returns { html, title, lang } (lang: options.lang, else the document's
 * <html lang>, else "vi").
 */
export function buildDocument(source, options = {}) {
  const { css = "" } = options;
  const assetBase = ASSET_PATH;
  let body;
  if (typeof source === "string") source = { html: source };
  if (source?.markdown != null) {
    body = `<article class="th-doc">\n${renderMarkdown(source.markdown, { strict: true })}</article>`;
  } else if (source?.html != null) {
    body = String(source.html);
  } else {
    throw new PrintError("nothing to print: pass { html } or { markdown }");
  }
  const title = titleOf(body, options.title);
  const lang = options.lang ?? /<html[^>]*\slang="([^"]+)"/i.exec(body)?.[1] ?? "vi";
  if (!title) throw new PrintError("a PDF needs a title: pass `title`, or give the document a <title> or an <h1>");

  const head = [
    `<style data-thichhoc-print="base">\n${baseStyles(assetBase)}\n</style>`,
    options.fonts?.length ? `<style data-thichhoc-print="fonts">\n${extraFontFaces(options.fonts, assetBase)}\n</style>` : "",
    `<style data-thichhoc-print="page">\n${pageCss(options)}</style>`,
    css ? `<style data-thichhoc-print="template">\n${css}\n</style>` : "",
  ]
    .filter(Boolean)
    .join("\n");

  let html;
  if (/<html[\s>]/i.test(body)) {
    // A full document: our styles first in <head>, its own styles after them.
    html = body;
    if (!/<head[\s>]/i.test(html)) html = html.replace(/<html([^>]*)>/i, "<html$1><head></head>");
    html = html.replace(/<head([^>]*)>/i, `<head$1>\n<meta charset="utf-8">\n${head}\n`);
    if (!/<title[\s>]/i.test(html)) html = html.replace(/<\/head>/i, `<title>${esc(title)}</title>\n</head>`);
    if (!/<html[^>]*\slang=/i.test(html)) html = html.replace(/<html/i, `<html lang="${esc(lang)}"`);
    if (!/^\s*<!doctype/i.test(html)) html = `<!doctype html>\n${html}`;
  } else {
    html = [
      "<!doctype html>",
      `<html lang="${esc(lang)}">`,
      "<head>",
      '<meta charset="utf-8">',
      `<title>${esc(title)}</title>`,
      head,
      "</head>",
      "<body>",
      body,
      "</body>",
      "</html>",
      "",
    ].join("\n");
  }
  return { html, title, lang };
}
