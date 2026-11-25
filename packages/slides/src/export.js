/* ============================================================
   export.js — a deck → the HTML deck folder, a PDF, PNGs.

   The PDF and the PNGs go through @thichhoc-org/print (Chromium, the brand
   fonts and KaTeX served privately, nothing fetched, deterministic
   bytes). Before anything is written, every slide is CHECKED in the
   laid-out page: the content fits its frame, no code line or table runs
   off the side, and no text is smaller than MIN_TEXT_PX at 1920 × 1080.
   ============================================================ */
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { openPrinter } from "@thichhoc-org/print";
import { DeckError, parseDeck } from "./parse.js";
import { deckDocument, linkedFiles } from "./html.js";
import { MIN_TEXT_PX, geometry } from "./theme.js";

const resolvePath = (spec) => fileURLToPath(import.meta.resolve(spec));
const read = (p) => readFileSync(p, "utf8");
const FONTS_JSON = resolvePath("@thichhoc-org/brand/fonts.json");
const FONTS_DIR = dirname(FONTS_JSON);
const KATEX_DIR = dirname(createRequire(resolvePath("@thichhoc-org/markdown")).resolve("katex/dist/katex.min.css"));

/** Read and parse a deck file; relative files resolve from its directory. */
export function loadDeck(file) {
  const path = resolve(file);
  return { deck: parseDeck(read(path), file), baseDir: dirname(path) };
}

/* Runs inside the laid-out page (serialised by Playwright: self-contained). */
export function inspectSlides() {
  const problems = [];
  const deck = document.querySelector(".th-deck");
  const min = Number(deck.dataset.minText);
  const raster = Number(deck.dataset.raster.split("x")[0]);
  for (const s of deck.querySelectorAll(".th-slide")) {
    const n = s.dataset.index;
    const px = raster / s.getBoundingClientRect().width;
    const content = s.querySelector("[data-fit]");
    const over = Math.round((content.scrollHeight - content.clientHeight) * px);
    if (over > 1) problems.push(`slide ${n}: the content is ${over} px too tall for the slide — shorten it or split the slide`);
    for (const el of s.querySelectorAll("pre, table, .chrome-text")) {
      if (el.scrollWidth > el.clientWidth + 1) {
        const what = el.tagName === "PRE" ? "a code line" : el.tagName === "TABLE" ? "the table" : "the footer text";
        problems.push(`slide ${n}: ${what} is too wide — shorten it`);
      }
    }
    const seen = new Set();
    for (const el of s.querySelectorAll("*")) {
      if (el.closest(".notes, .sr-only, svg") || (el.closest(".katex") && !el.classList.contains("katex"))) continue;
      const own = [...el.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim());
      if (!own && !el.classList.contains("katex")) continue;
      const size = parseFloat(getComputedStyle(el).fontSize) * px;
      if (size < min - 0.05) {
        const text = el.textContent.trim().slice(0, 30);
        if (!seen.has(text)) problems.push(`slide ${n}: "${text}" is ${size.toFixed(1)} px at ${raster} wide — nothing on a slide is under ${min} px`);
        seen.add(text);
      }
    }
  }
  return problems;
}

const PAGE = { format: "slide", margin: [0, 0, 0, 0], header: null, footer: null };

function withChecks(html) {
  return html.replace('<main class="th-deck"', `<main class="th-deck" data-min-text="${MIN_TEXT_PX}"`);
}

/** Open Chromium once for many exports. */
export async function openExporter() {
  const printer = await openPrinter();

  /** The deck as a PDF: one page per slide, an exercise as two (question, answer) unless answers is false. */
  async function pdf(deck, { baseDir, answers = deck.meta.answers, date, keywords, subject } = {}) {
    const html = withChecks(deckDocument(deck, { mode: "print", answers }));
    return printer.print(
      { html },
      {
        ...PAGE,
        baseDir,
        title: deck.meta.title,
        author: deck.meta.author ?? "thichhoc.com",
        subject: subject ?? deck.meta.subtitle,
        keywords,
        lang: deck.meta.lang,
        date,
        inspect: inspectSlides,
      },
    );
  }

  /** One slide (1-based) as a PNG at the raster size, 1920 × 1080; `step: 0` hides the answer. */
  async function png(deck, index, { baseDir, step } = {}) {
    if (!deck.slides.some((s) => s.index === index)) throw new DeckError(`there is no slide ${index} (the deck has ${deck.slides.length})`);
    const html = withChecks(deckDocument(deck, { mode: "print", only: index, step, answers: true }));
    const { png: image } = await printer.png({ html }, { ...PAGE, baseDir, title: deck.meta.title, lang: deck.meta.lang, inspect: inspectSlides });
    return image;
  }

  return { pdf, png, close: () => printer.close() };
}

/** One-shot PDF. */
export async function renderDeckPdf(deck, options) {
  const ex = await openExporter();
  try {
    return await ex.pdf(deck, options);
  } finally {
    await ex.close();
  }
}

/** One-shot PNGs of the given slides (default: all), final state. Returns [{ index, png }]. */
export async function renderSlidePngs(deck, { slides, ...options } = {}) {
  const ex = await openExporter();
  try {
    const out = [];
    for (const index of slides ?? deck.slides.map((s) => s.index)) out.push({ index, png: await ex.png(deck, index, options) });
    return out;
  } finally {
    await ex.close();
  }
}

/* ---------- the HTML deck folder ---------- */

function fontFaces(base) {
  const fonts = JSON.parse(read(FONTS_JSON));
  return Object.values(fonts.files)
    .map((f) => {
      const [lo, hi] = f.weight;
      return (
        `@font-face { font-family: "${f.family}"; src: url("${base}${f.file}") format("truetype"); ` +
        `font-weight: ${lo === hi ? lo : `${lo} ${hi}`}; font-style: normal; font-display: block; }`
      );
    })
    .join("\n");
}

/** The <style> the screen deck needs before its own — the same base the print engine
 *  puts under the PDF (fonts, tokens, KaTeX, markdown.css, print base.css), so a
 *  slide lays out identically on screen and on paper. */
export function screenHead(assets = "assets/") {
  return `<style data-thichhoc-base>
${fontFaces(`${assets}fonts/`)}
${read(resolvePath("@thichhoc-org/tokens/tokens.css"))}
${read(resolvePath("@thichhoc-org/tokens/print.css"))}
${read(join(KATEX_DIR, "katex.min.css")).replace(/url\(fonts\//g, `url(${assets}katex/`)}
${read(resolvePath("@thichhoc-org/markdown/markdown.css")).replace(/@import [^;]+;/g, "")}
${read(resolvePath("@thichhoc-org/print/base.css"))}
</style>
`;
}

const insideDir = (root, rel) => {
  const base = resolve(root);
  const file = resolve(base, rel);
  return file.startsWith(base + sep) ? file : null;
};

/**
 * Write the screen deck: <outDir>/index.html (slides, styles and the
 * runtime inline), assets/fonts (the brand faces + their OFL licences),
 * assets/katex (KaTeX's fonts), and every file the deck links, copied from
 * baseDir at the same relative path. Returns the list of files written.
 */
export function buildDeck(deck, { outDir, baseDir }) {
  const written = [];
  const put = (rel, data) => {
    const file = join(outDir, rel);
    mkdirSync(dirname(file), { recursive: true });
    if (typeof data === "string" || data instanceof Uint8Array) writeFileSync(file, data);
    else copyFileSync(data.from, file);
    written.push(rel);
  };
  put("index.html", deckDocument(deck, { mode: "screen", head: screenHead("assets/") }));
  const fonts = JSON.parse(read(FONTS_JSON));
  const fontFiles = new Set(Object.values(fonts.files).flatMap((f) => [f.file, f.license]));
  for (const f of [...fontFiles].sort()) put(`assets/fonts/${f}`, { from: join(FONTS_DIR, f) });
  for (const f of readdirSync(join(KATEX_DIR, "fonts")).filter((x) => x.endsWith(".woff2")).sort()) {
    put(`assets/katex/${f}`, { from: join(KATEX_DIR, "fonts", f) });
  }
  const missing = [];
  for (const rel of linkedFiles(deck)) {
    const from = baseDir && insideDir(baseDir, rel);
    if (!from) {
      missing.push(rel);
      continue;
    }
    try {
      put(rel, { from });
    } catch {
      missing.push(rel);
    }
  }
  if (missing.length) throw new DeckError(`files the deck links are missing: ${missing.join(", ")}`, missing.map((m) => `not found: ${m}`));
  return written;
}

export { geometry };
