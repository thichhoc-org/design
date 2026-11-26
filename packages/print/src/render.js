/* ============================================================
   render.js — HTML document → PDF with Playwright's Chromium.

   The page is served from a private origin through request
   interception: the document from memory, the engine's assets
   (fonts, KaTeX) from the packages, the caller's files from
   `baseDir`, and every other request aborted — a document can never
   pull something off the network, so two runs print the same thing.

   Before printing, the page is CHECKED:
     · every requested file existed (a missing figure fails the print);
     · every font face loaded;
     · every glyph of the text came from a brand face or KaTeX — a
       character those fonts lack would silently fall back to whatever
       the machine has installed, and print differently elsewhere.
   A failed check throws PrintError; nothing is written.
   ============================================================ */
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { createRequire } from "node:module";
import { ASSET_PATH, FONTS_DIR, FONT_FAMILIES, KATEX_DIR, PrintError, buildDocument, pageGeometry } from "./document.js";
import { finishPdf } from "./finish.js";
import { tokens } from "@thichhoc-org/tokens";

/* CSS px per mm (96 px to the inch). */
const PX_PER_MM = 96 / 25.4;

const ORIGIN = "https://print.thichhoc.local";
const VERSION = createRequire(import.meta.url)("../package.json").version;

const TYPES = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".css": "text/css; charset=utf-8",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

/* A file under `root`, or null when the path leaves it. */
function inside(root, rel) {
  const base = resolve(root);
  const file = resolve(base, rel);
  return file === base || file.startsWith(base + sep) ? file : null;
}

/* Runs inside the page. */
function fontProblems() {
  const problems = [];
  for (const f of document.fonts) {
    if (f.status === "error") problems.push(`font ${f.family} ${f.weight} failed to load`);
  }
  return problems;
}

/* Every platform font Chromium used for the text, via the DevTools protocol:
   anything outside the brand faces and KaTeX is a fallback. */
async function fallbackFonts(page, extraFamilies = []) {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
    const withText = [];
    const walk = (n) => {
      if (n.children?.some((c) => c.nodeType === 3 && c.nodeValue.trim())) withText.push(n);
      for (const c of n.children ?? []) walk(c);
    };
    walk(root);
    // Chromium reports the font's full name ("Be Vietnam Pro SemiBold"), so
    // match on the family prefix.
    const allowed = [...FONT_FAMILIES, "KaTeX_", ...extraFamilies];
    const found = new Map();
    for (const n of withText) {
      if (["STYLE", "SCRIPT", "TITLE"].includes(n.nodeName)) continue;
      const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId: n.nodeId });
      for (const f of fonts) {
        if (allowed.some((a) => f.familyName.startsWith(a))) continue;
        const text = n.children.filter((c) => c.nodeType === 3).map((c) => c.nodeValue).join("").trim();
        if (!found.has(f.familyName)) found.set(f.familyName, text.slice(0, 40));
      }
    }
    return [...found].map(
      ([family, text]) => `text fell back to the system font "${family}" (in "${text}") — a character there is missing from the brand fonts; use math, an SVG, or another character`,
    );
  } finally {
    await cdp.detach();
  }
}

/* Runs inside the page. Chromium writes a PDF named destination only for an
   element some link points at, so give every element to locate an empty,
   zero-size link: it draws nothing and adds no annotation, but its target's
   page and position end up in the PDF, where finishPdf reads them back. */
function addLocateLinks(selector) {
  const box = document.createElement("div");
  box.setAttribute("aria-hidden", "true");
  box.style.cssText = "position:absolute;top:0;left:0;width:0;height:0;overflow:hidden";
  let n = 0;
  for (const el of document.querySelectorAll(selector)) {
    if (!el.id) continue;
    const a = document.createElement("a");
    a.href = `#${encodeURIComponent(el.id)}`;
    a.tabIndex = -1;
    box.append(a);
    n++;
  }
  document.body.prepend(box);
  return n;
}

/** Open a browser for a batch of prints. Call close() when done. */
export async function openPrinter() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    throw new PrintError("playwright is not installed — run `pnpm install` in the design repo");
  }
  let browser;
  try {
    browser = await chromium.launch({ args: ["--font-render-hinting=none", "--disable-lcd-text"] });
  } catch (e) {
    if (/Executable doesn't exist|install/i.test(String(e.message))) {
      throw new PrintError("Chromium for Playwright is missing — run `pnpm --filter @thichhoc-org/print exec playwright install chromium`");
    }
    throw e;
  }
  const producer = `@thichhoc-org/print ${VERSION} (Chromium ${browser.version()})`;

  /* Open a source in a fresh context, serve its files, wait for every font
     and run the checks. Returns { page, context, title, lang } — the caller
     closes the context. Shared by print() and png(). */
  async function load(source, options, { media, ...contextOptions } = {}) {
    const { baseDir } = options;
    const { html, title, lang } = buildDocument(source, options);
    const missing = [];

    const context = await browser.newContext({
      locale: lang,
      colorScheme: "light",
      reducedMotion: "reduce",
      // Documents are static: math and Markdown are rendered before printing.
      javaScriptEnabled: false,
      ...contextOptions,
    });
    try {
      const page = await context.newPage();
      if (media) await page.emulateMedia({ media });
      await page.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== ORIGIN) {
          missing.push(`${url.href} (only files beside the document are allowed, never the network)`);
          return route.abort();
        }
        const path = decodeURIComponent(url.pathname);
        if (path === "/") return route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html });
        let file = null;
        if (path.startsWith(`${ASSET_PATH}fonts/`)) file = inside(FONTS_DIR, path.slice(`${ASSET_PATH}fonts/`.length));
        else if (path.startsWith(`${ASSET_PATH}katex/`)) file = inside(KATEX_DIR, path.slice(`${ASSET_PATH}katex/`.length));
        else if (path.startsWith(`${ASSET_PATH}extra-fonts/`)) file = options.fonts?.[Number(path.split("/")[3])]?.file ?? null;
        else if (baseDir) file = inside(baseDir, path.slice(1));
        try {
          if (!file) throw new Error("outside");
          const body = await readFile(file);
          return route.fulfill({ status: 200, contentType: TYPES[extname(file).toLowerCase()] ?? "application/octet-stream", body });
        } catch {
          missing.push(path.slice(1) + (baseDir ? "" : " (no baseDir given)"));
          return route.fulfill({ status: 404, body: "" });
        }
      });
      await page.goto(`${ORIGIN}/`, { waitUntil: "load" });
      // Load EVERY declared face, not only those the body used: the margin
      // boxes (running heads, Trang x/y) are laid out while printing, and a
      // face first requested then is still loading — font-display: block
      // would leave them blank.
      await page.evaluate(() => Promise.allSettled([...document.fonts].map((f) => f.load())));
      await page.evaluate(() => document.fonts.ready);
      // The template's layout pass: runs in the page (which has no script of
      // its own) once the fonts are in, so it can measure rendered text.
      if (options.prepare) {
        await page.evaluate(options.prepare);
        await page.evaluate(() => document.fonts.ready);
      }

      const problems = [...missing.map((m) => `not found: ${m}`), ...(await page.evaluate(fontProblems))];
      if (options.checkFonts !== false) problems.push(...(await fallbackFonts(page, (options.fonts ?? []).map((f) => f.family))));
      // The template's own checks (text that overflows its box…), run in the page.
      if (options.inspect) problems.push(...((await page.evaluate(options.inspect)) ?? []));
      if (problems.length) throw new PrintError(problems.join("\n"), problems);
      return { page, context, title, lang };
    } catch (e) {
      await context.close();
      throw e;
    }
  }

  async function print(source, options = {}) {
    const { printReady = false, tagged = true, outline = true } = options;
    const geometry = pageGeometry(options.format ?? "a4", options);
    const { page, context, title, lang } = await load(source, options);
    try {
      if (options.locate) await page.evaluate(addLocateLinks, options.locate === true ? "[id]" : options.locate);

      const raw = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged, outline });
      const { pdf, pages, locations } = await finishPdf(raw, {
        title,
        author: options.author,
        subject: options.subject,
        keywords: options.keywords,
        lang,
        date: options.date,
        producer,
        printReady: printReady ? { ...geometry, folds: options.foldMarks ?? [] } : null,
        locate: Boolean(options.locate),
      });
      return options.locate ? { pdf, pages, title, locations } : { pdf, pages, title };
    } finally {
      await context.close();
    }
  }

  /* The first page as an image: the page box becomes the viewport (print
     media, the @page margins as padding), drawn at the format's `raster`
     size (tokens.page.<format>.raster) or at `scale`. For pages laid out to
     the full page box — a slide, a cover. */
  async function png(source, options = {}) {
    const g = pageGeometry(options.format ?? "a4", { ...options, printReady: false });
    const width = Math.round(g.width * PX_PER_MM);
    const height = Math.round(g.height * PX_PER_MM);
    const raster = options.raster ?? tokens.page[g.format].raster;
    const scale = raster ? raster[0] / width : (options.scale ?? 1);
    const { top, outside, bottom, inside: inner } = g.margin;
    const css = `${options.css ?? ""}\nhtml { box-sizing: border-box; padding: ${top}mm ${outside}mm ${bottom}mm ${inner}mm; }`;
    const { page, context } = await load(source, { ...options, css }, { viewport: { width, height }, deviceScaleFactor: scale, media: "print" });
    try {
      const image = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width, height }, animations: "disabled", caret: "hide" });
      return { png: image, width: Math.round(width * scale), height: Math.round(height * scale) };
    } finally {
      await context.close();
    }
  }

  return { print, png, close: () => browser.close() };
}

/** One-shot: open Chromium, print one document, close. */
export async function renderPdf(source, options = {}) {
  const printer = await openPrinter();
  try {
    return await printer.print(source, options);
  } finally {
    await printer.close();
  }
}

/** One-shot: open Chromium, draw the first page of one document as a PNG, close. */
export async function renderPng(source, options = {}) {
  const printer = await openPrinter();
  try {
    return await printer.png(source, options);
  } finally {
    await printer.close();
  }
}

const sameLocations = (a, b) => {
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => b[k] && a[k].page === b[k].page);
};

/**
 * Print a document that quotes its own page numbers — a table of contents,
 * "see page 12", an index, running heads that follow the content. Chromium
 * has no target-counter() or string-set, so the document is printed, the
 * pages of its elements are read back (`locate`), and it is built again with
 * them, until no element changes page. Keep the reserved space of a page
 * number fixed (tabular figures, a fixed-width box) and it settles in two.
 *
 * `build(locations, pass)` returns `{ source, options }`; `locations` is null
 * on the first pass, then `{ [id]: { page, x, y } }` of the previous one.
 */
export async function printSettled(printer, build, { maxPasses = 4 } = {}) {
  let locations = null;
  for (let pass = 1; pass <= maxPasses; pass++) {
    const { source, options = {} } = await build(locations, pass);
    const result = await printer.print(source, { locate: "[id]", ...options });
    if (locations && sameLocations(locations, result.locations)) return { ...result, passes: pass };
    locations = result.locations;
  }
  throw new PrintError(`the page numbers did not settle after ${maxPasses} passes — a page reference changes the layout it refers to`);
}
