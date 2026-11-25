/* ============================================================
   reader.js — the web edition, from the same parsed book.

   The digital edition is a web reader, not (yet) an EPUB: the same
   chapter HTML the PDF is printed from, styled for a screen by
   reader.css on the screen tokens (light and dark). What only paper
   needs is left out: page numbers (the contents and references are
   links), running heads, the index (a screen has search), blank
   pages, the half title. See docs/publications/book.md, "Digital
   edition", for the EPUB 3 follow-up.

   readerHtml(book) is the body a Next.js page renders (import
   "@thichhoc-org/book/reader.css" and @thichhoc-org/markdown's markdown.css);
   readerDocument(book) is a standalone page for previews.
   ============================================================ */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { interiorHtml } from "./html.js";
import { esc } from "./parse.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const resolvePath = (spec) => fileURLToPath(import.meta.resolve(spec));

/** The book as reader HTML (an <article>), page-free. */
export function readerHtml(book) {
  const ctx = { target: "web", answersShown: book.hasAnswers, pageOf: () => null, marginSide: () => "right" };
  const html = interiorHtml(book, ctx)
    // Paper-only pieces: the half title and the end markers.
    .replace(/<section class="bk-half-title"[\s\S]*?<\/section>\n*/, "")
    .replace(/<div class="bk-end" id="[^"]+"><\/div>\n?/g, "");
  return `<article class="bk-reader" lang="${esc(book.config.lang ?? "vi")}">\n${html}\n</article>`;
}

/**
 * A standalone HTML page of the web edition. `assetBase` is where the
 * brand fonts (fonts/…) and KaTeX's fonts (katex/fonts/…) are served;
 * `theme` is the tokens' data-theme ("light", "dark" or "auto").
 */
export function readerDocument(book, { assetBase = "./", theme = "auto" } = {}) {
  const fontsDir = dirname(resolvePath("@thichhoc-org/brand/fonts.json"));
  const fonts = JSON.parse(readFileSync(join(fontsDir, "fonts.json"), "utf8"));
  const faces = Object.values(fonts.files)
    .map((f) => `@font-face { font-family: "${f.family}"; src: url("${assetBase}fonts/${f.file}") format("truetype"); font-weight: ${f.weight[0]} ${f.weight[1]}; font-display: swap; }`)
    .join("\n");
  const markdownDir = dirname(resolvePath("@thichhoc-org/markdown/markdown.css"));
  const katexCss = readFileSync(createRequire(resolvePath("@thichhoc-org/markdown")).resolve("katex/dist/katex.min.css"), "utf8");
  const css = [
    faces,
    readFileSync(resolvePath("@thichhoc-org/tokens/tokens.css"), "utf8"),
    katexCss.replace(/url\(fonts\//g, `url(${assetBase}katex/fonts/`),
    readFileSync(join(markdownDir, "markdown.css"), "utf8").replace(/@import [^;]+;/g, ""),
    readFileSync(join(HERE, "reader.css"), "utf8"),
  ].join("\n");
  return [
    "<!doctype html>",
    `<html lang="${esc(book.config.lang ?? "vi")}" data-theme="${esc(theme)}">`,
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(book.config.title)}</title>`,
    `<style>\n${css}\n</style>`,
    "</head>",
    "<body>",
    readerHtml(book),
    "</body>",
    "</html>",
    "",
  ].join("\n");
}
