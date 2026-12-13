/* ============================================================
   html.js — one spec → one self-contained HTML document.

   The document is the artwork: the renderer only opens it at the
   canvas's exact pixel size and takes a screenshot. Everything it
   needs is inside or beside it:

     · tokens.css from @thichhoc-org/tokens (colours, type scale, space);
     · the brand faces from @thichhoc-org/brand/fonts via local @font-face
       (no local(), no network), so every machine draws the same glyphs;
     · the daisy from @thichhoc-org/brand as inline SVG;
     · styles.css — the templates, written only in token variables.

   Sizes in styles.css are token values times unitless factors; the
   per-canvas numbers (width, height, safe insets, the scale `--k`) are
   written onto the canvas element here, from tokens.format.
   ============================================================ */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@thichhoc-org/tokens";
import { daisySvg, lockupSvg } from "@thichhoc-org/brand";

const HERE = dirname(fileURLToPath(import.meta.url));
const resolvePath = (spec) => fileURLToPath(import.meta.resolve(spec));
export const TOKENS_CSS = resolvePath("@thichhoc-org/tokens/tokens.css");
export const FONTS_JSON = resolvePath("@thichhoc-org/brand/fonts.json");
export const FONTS_DIR = dirname(FONTS_JSON);
const STYLES_CSS = join(HERE, "styles.css");

const read = (p) => readFileSync(p, "utf8");
const fonts = JSON.parse(read(FONTS_JSON));

/** Shape of a canvas, which picks the layout variant. */
export function shapeOf({ width, height }) {
  const r = width / height;
  if (r > 1.3) return "landscape";
  if (r > 0.9) return "square";
  if (r > 0.7) return "portrait";
  return "tall";
}

/** Scale of the artwork against the UI type scale: the token sizes are for
 *  screens read at arm's length; a 1080 px post shown on a phone needs them
 *  about 1.8× larger. Derived from the short side, so a wide cover and a tall
 *  story with the same short side get the same type. */
export const scaleOf = ({ width, height }) => Math.min(width, height) / 600;

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Text with *emphasis*: escaped, then *…* becomes <em> (drawn in the accent). */
const rich = (s) => esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");
const paras = (s) =>
  String(s)
    .split(/\n\s*\n/)
    .map((p) => `<p>${rich(p.trim())}</p>`)
    .join("");

function fontFaces(base) {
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

const pad2 = (n) => String(n).padStart(2, "0");

function eyebrow(spec) {
  return spec.eyebrow ? `<p class="eyebrow" data-safe>${esc(spec.eyebrow)}</p>` : "";
}

function content(spec) {
  switch (spec.layout) {
    case "tip":
      return (
        eyebrow(spec) +
        `<h1 class="title" data-safe>${rich(spec.title)}</h1>` +
        (spec.body ? `<div class="body" data-safe>${paras(spec.body)}</div>` : "")
      );
    case "quote":
      return (
        eyebrow(spec) +
        `<div class="quote-mark" aria-hidden="true">“</div>` +
        `<blockquote class="quote" data-safe>${rich(spec.body)}</blockquote>` +
        (spec.attribution ? `<p class="attribution" data-safe>${esc(spec.attribution)}</p>` : "")
      );
    case "title":
      return (
        eyebrow(spec) +
        `<h1 class="title title--display" data-safe>${rich(spec.title)}</h1>` +
        (spec.body ? `<div class="body" data-safe>${paras(spec.body)}</div>` : "")
      );
    case "list": {
      const start = spec.start ?? 1;
      return (
        eyebrow(spec) +
        `<h1 class="title title--list" data-safe>${rich(spec.title)}</h1>` +
        `<ol class="items" style="counter-reset: item ${start - 1}">` +
        spec.items.map((i) => `<li data-safe><span class="item-text">${rich(i)}</span></li>`).join("") +
        `</ol>`
      );
    }
    case "announcement":
    case "spotlight":
      return (
        eyebrow(spec) +
        `<h1 class="title" data-safe>${rich(spec.title)}</h1>` +
        (spec.body ? `<div class="body" data-safe>${paras(spec.body)}</div>` : "") +
        (spec.cta ? `<p class="cta"><span data-safe>${esc(spec.cta)}</span></p>` : "")
      );
    case "collection":
      return (
        eyebrow(spec) +
        `<h1 class="title" data-safe>${rich(spec.title)}</h1>` +
        (spec.items?.length
          ? `<ul class="chips">${spec.items.map((i) => `<li data-safe>${CHECK}<span>${rich(i)}</span></li>`).join("")}</ul>`
          : "") +
        (spec.cta ? `<p class="cta"><span data-safe>${esc(spec.cta)}</span></p>` : "")
      );
    case "mark":
      return (
        `<div class="mark" data-safe>${lockupSvg({ theme: "dark", domain: true, height: 200, idSuffix: "mark" })}</div>` +
        (spec.title ? `<p class="mark-line" data-safe>${rich(spec.title)}</p>` : "")
      );
    default:
      throw new Error(`unknown layout ${spec.layout}`);
  }
}

/** A tick, drawn (the brand faces have no ✓). */
const CHECK =
  `<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** The collection's picture: a stack of exam sheets with the count stuck on it.
 *  The sheets bleed off the canvas; only their words must stay in the safe zone. */
function sheets(spec) {
  const [num, ...unit] = (spec.badge ?? "").trim().split(/\s+/);
  const badge = spec.badge
    ? `<div class="badge${num.length > 3 ? " badge--long" : ""}"><span class="badge-num" data-safe>${esc(num)}</span>` +
      (unit.length ? `<span class="badge-unit" data-safe>${esc(unit.join(" "))}</span>` : "") +
      `</div>`
    : "";
  const lines = [92, 78, 86, 54, 0, 88, 70, 82, 46].map((w) => (w ? `<i style="width:${w}%"></i>` : `<b></b>`)).join("");
  return (
    `<div class="sheets" aria-hidden="true">` +
    `<div class="sheet sheet--back2"></div><div class="sheet sheet--back"></div>` +
    `<div class="sheet sheet--front">` +
    `<p class="sheet-kicker" data-safe>Đề thi</p>` +
    (spec.sheet ? `<p class="sheet-title" data-safe>${esc(spec.sheet)}</p>` : "") +
    `<div class="sheet-rule"></div><div class="sheet-lines">${lines}</div>` +
    `</div>${badge}</div>`
  );
}

function footer(spec, format) {
  const left =
    spec.footer ??
    (spec.slide && spec.slide.index < spec.slide.total ? "Vuốt để xem tiếp →" : spec.slide ? "Lưu lại để ôn sau" : "");
  const right = spec.slide ? `${pad2(spec.slide.index)} / ${pad2(spec.slide.total)}` : "";
  if (!left && !right) return "";
  // YouTube draws the duration badge bottom-right: nothing goes there.
  const r = right && format !== "yt-thumb" ? `<span class="counter" data-safe>${right}</span>` : "";
  return `<footer class="bottom">${left ? `<span class="footnote" data-safe>${esc(left)}</span>` : "<span></span>"}${r}</footer>`;
}

function overlay(f) {
  const [t, r, b, l] = f.safe;
  const circle = f === tokens.format.avatar ? `<div class="overlay-circle"></div>` : "";
  return (
    `<div class="overlay" aria-hidden="true">` +
    `<div class="overlay-band" style="top:0;left:0;right:0;height:${t}px"></div>` +
    `<div class="overlay-band" style="bottom:0;left:0;right:0;height:${b}px"></div>` +
    `<div class="overlay-band" style="top:${t}px;bottom:${b}px;left:0;width:${l}px"></div>` +
    `<div class="overlay-band" style="top:${t}px;bottom:${b}px;right:0;width:${r}px"></div>` +
    `<div class="overlay-safe" style="top:${t}px;right:${r}px;bottom:${b}px;left:${l}px"><span>vùng an toàn · ${f.width}×${f.height}</span></div>` +
    circle +
    `</div>`
  );
}

/** The full HTML document for one validated slide.
 *  `fontBase` — URL prefix the font files are served from.
 *  `safeOverlay` — draw the platform's unsafe edges on top (preview only). */
export function buildHtml(spec, { fontBase = "/fonts/", safeOverlay = false } = {}) {
  const f = tokens.format[spec.format];
  if (!f) throw new Error(`unknown format ${spec.format}`);
  const shape = shapeOf(f);
  const k = scaleOf(f);
  const [st, sr, sb, sl] = f.safe;
  const dark = spec.theme !== "paper";
  const vars =
    `--w:${f.width}px;--h:${f.height}px;--k:${Math.round(k * 1000) / 1000};` +
    `--safe-t:${st}px;--safe-r:${sr}px;--safe-b:${sb}px;--safe-l:${sl}px`;

  // The mark layout on a square canvas (the avatar) is the tile itself.
  const markTile = spec.layout === "mark" && shape !== "landscape";
  // The background daisy: the logo's own flower, faded (never the outline motif).
  const bgDaisyEl = (cls = "") =>
    `<div class="bg-daisy${cls}" aria-hidden="true">${daisySvg(1000, { idSuffix: `bg${cls ? "-l" : ""}` })}</div>`;
  // The mark and the spotlight on a landscape canvas: a daisy at each side, cropped away in a square.
  const twoDaisies = (spec.layout === "mark" || spec.layout === "spotlight") && shape === "landscape";
  const bgDaisy = twoDaisies ? bgDaisyEl() + bgDaisyEl(" bg-daisy--left") : spec.layout !== "mark" ? bgDaisyEl() : "";
  const header =
    spec.layout === "mark"
      ? ""
      : `<header class="top"><div class="logo" data-safe>${lockupSvg({
          theme: dark ? "dark" : "light",
          domain: true,
          height: 200,
          idSuffix: "logo",
        })}</div></header>`;

  const body = markTile
    ? `<div class="safe safe--tile"><div class="tile-daisy" data-safe>${daisySvg(1000, { idSuffix: "tile" })}</div>` +
      (spec.title ? `<p class="tile-line" data-safe>${rich(spec.title)}</p>` : "") +
      `</div>`
    : `${bgDaisy}${spec.layout === "collection" ? sheets(spec) : ""}<div class="safe">${header}<section class="content" data-fit>${content(spec)}</section>${footer(spec, spec.format)}</div>`;

  const cls = [
    "canvas",
    `fmt-${spec.format}`,
    `shape-${shape}`,
    `layout-${spec.layout}`,
    `theme-${spec.theme}`,
    spec.slide ? "is-slide" : "",
    markTile ? "is-tile" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `<!doctype html>
<html lang="vi" data-theme="${spec.theme === "ink" ? "dark" : "light"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${f.width}, initial-scale=1">
<title>${esc(spec.name ?? spec.title ?? spec.format)}</title>
<style>
${fontFaces(fontBase)}
${read(TOKENS_CSS)}
${read(STYLES_CSS)}
</style>
</head>
<body>
<main class="${cls}" style="${vars}" data-format="${spec.format}" data-safe-box="${st} ${sr} ${sb} ${sl}">
${body}
${safeOverlay ? overlay(f) : ""}
</main>
</body>
</html>
`;
}
