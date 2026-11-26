/* ============================================================
   screen.js — the paper as one static web page.

   The same paper as the PDF, for reading on a screen: @thichhoc-org/css
   (tokens, base, th-reader) + screen.css, light and dark, KaTeX's
   MathML (drawn by the browser, so no KaTeX CSS or fonts), one card
   per question. Print-only parts are left out: the candidate line,
   the ruled answer lines and — HẾT —. Its one script is the choice
   layout (layout.js); without it every list is a single column.

   Replaces thichhoc-exam-worker's exam_html.py Times New Roman page.
   ============================================================ */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { tokens } from "@thichhoc-org/tokens";
import { assertExam } from "./validate.js";
import { esc, normalizeExam, paperHtml, subjectText } from "./html.js";
import { layoutScript } from "./layout.js";

const read = (spec) => readFileSync(fileURLToPath(import.meta.resolve(spec)), "utf8");

/* screen.css writes breakpoints as --bp-<name> in @media preludes, like
   @thichhoc-org/css's sources; they become the token's value here. */
let screenCssText;
/** The static paper's own stylesheet (load it after @thichhoc-org/css). */
export function examScreenCss() {
  screenCssText ??= readFileSync(new URL("./screen.css", import.meta.url), "utf8").replace(
    /^([ \t]*@media[^{]*)\{/gm,
    (prelude) => prelude.replace(/--bp-([a-z0-9]+)/g, (_, name) => `${tokens.breakpoint[name] / 16}rem`),
  );
  return screenCssText;
}

const GOOGLE_FONTS =
  "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600&family=Bricolage+Grotesque:opsz,wght@12..96,600&family=JetBrains+Mono:wght@400;600&display=swap";

/**
 * The paper as static HTML.
 *
 * Options:
 *   fragment     only the <article> (embed it in a page that already loads
 *                @thichhoc-org/css, examScreenCss() and runs layoutScript())
 *   solutions    add the Lời giải blocks (the review / "Xem lời giải" page)
 *   assetBase    prefix for relative figure paths, e.g. "../figures/" or a CDN URL
 *   stylesheet   "inline" (default: @thichhoc-org/css embedded) or the URL of thichhoc.min.css
 *   fonts        load the brand faces from Google Fonts (default true)
 *   theme        data-theme on <html>: "auto" (default), "light" or "dark"
 */
export function examHtml(exam, options = {}) {
  assertExam(exam);
  const e = normalizeExam(exam);
  const base = options.assetBase ?? "";
  const src = (s) => (/^https:/i.test(s) || !base ? s : `${base.replace(/\/?$/, "/")}${s.replace(/^\.\//, "")}`);
  const article = paperHtml(e, { mode: "screen", src, solutions: options.solutions });
  if (options.fragment) return article;

  const stylesheet = options.stylesheet ?? "inline";
  const theme = options.theme ?? "auto";
  const title = options.solutions ? `${e.title} — Lời giải` : e.title;
  return [
    "<!doctype html>",
    `<html lang="vi" data-theme="${esc(theme)}">`,
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(`${title} · ${subjectText(e)}${e.code ? ` · Mã đề ${e.code}` : ""}`)}">`,
    options.fonts === false
      ? ""
      : `<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="${GOOGLE_FONTS}">`,
    stylesheet === "inline" ? `<style>\n${read("@thichhoc-org/css/thichhoc.min.css")}\n</style>` : `<link rel="stylesheet" href="${esc(stylesheet)}">`,
    `<style>\n${examScreenCss()}\n</style>`,
    "</head>",
    "<body>",
    `<main class="th-reader">\n${article}\n</main>`,
    `<script>\n${layoutScript()}\n</script>`,
    "</body>",
    "</html>",
    "",
  ]
    .filter(Boolean)
    .join("\n");
}
