/* ============================================================
   html.js — one spec → one self-contained HTML document.

   The document is the artwork: the renderer only opens it at the
   canvas's exact pixel size and takes a screenshot. Everything it
   needs is inside or beside it:

     · tokens.css from @thichhoc-org/tokens (colours, type scale, space);
     · the brand faces from @thichhoc-org/brand/fonts via local @font-face
       (no local(), no network), so every machine draws the same glyphs;
     · the daisy from @thichhoc-org/brand as inline SVG;
     · styles.css — the templates, written only in token variables;
     · KaTeX's stylesheet (fonts served beside the brand faces), only on
       a slide that has math ($…$ in its text, or a formula).

   Sizes in styles.css are token values times unitless factors; the
   per-canvas numbers (width, height, safe insets, the scale `--k`) are
   written onto the canvas element here, from tokens.format.
   ============================================================ */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@thichhoc-org/tokens";
import { daisySvg, lockupSvg } from "@thichhoc-org/brand";
import { renderMath } from "@thichhoc-org/markdown";
import { fenRanks } from "./spec.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const resolvePath = (spec) => fileURLToPath(import.meta.resolve(spec));
export const TOKENS_CSS = resolvePath("@thichhoc-org/tokens/tokens.css");
export const FONTS_JSON = resolvePath("@thichhoc-org/brand/fonts.json");
export const FONTS_DIR = dirname(FONTS_JSON);
const STYLES_CSS = join(HERE, "styles.css");
export const KATEX_DIR = dirname(createRequire(resolvePath("@thichhoc-org/markdown")).resolve("katex/dist/katex.min.css"));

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

const MATH = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;

/** Text with *emphasis* and $TeX$: the formulas are set by KaTeX
 *  (@thichhoc-org/markdown: decimal comma, MathML beside the HTML), the rest is
 *  escaped, then *…* becomes <em> (drawn in the accent). A formula that does not
 *  parse throws: artwork is never published with broken math. */
const rich = (s, { display = false } = {}) => {
  const math = [];
  const text = String(s ?? "").replace(MATH, (_, block, inline) => {
    const tex = (block ?? inline).trim();
    math.push(renderMath(display && block == null ? `\\displaystyle ${tex}` : tex, { display: block != null, strict: true }));
    return `\u0000${math.length - 1}\u0000`;
  });
  return esc(text)
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\u0000(\d+)\u0000/g, (_, i) => `<span class="math">${math[+i]}</span>`);
};

/** Whether a slide needs KaTeX's stylesheet. */
const TEXT_FIELDS = ["eyebrow", "title", "body", "attribution", "cta", "footer", "formula"];
export const hasMath = (spec) =>
  TEXT_FIELDS.some((f) => typeof spec[f] === "string" && /\$[^$]+\$/.test(spec[f])) ||
  (spec.items ?? []).some((i) => /\$[^$]+\$/.test(i));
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

/* Chess pieces: SVG sets under pieces/<set>/ (each with its LICENSE.md),
   inlined so every machine draws the same pieces; never Unicode glyphs, whose
   shapes depend on the fonts installed. `cburnett` is the standard look and
   the default; `pieces` picks another set (PIECE_SETS in spec.js). Ids inside
   a piece's SVG are prefixed so 32 inlined copies never clash. Ranks run
   top-down from White's side unless flipped. */
const pieceCache = new Map();
function pieceSet(name = "cburnett") {
  if (pieceCache.has(name)) return pieceCache.get(name);
  const set = Object.fromEntries(
    ["K", "Q", "R", "B", "N", "P"].flatMap((p) =>
      [["w", p], ["b", p.toLowerCase()]].map(([side, fen]) => {
        const pre = `pc-${name}-${side}${p}-`;
        const svg = read(join(HERE, "pieces", name, `${side}${p}.svg`))
          .replace(/<\?xml[^>]*>\s*/, "")
          .replace(/<!--[\s\S]*?-->/g, "")
          .replace(/\sstyle="[^"]*"/, "")
          .replace(/\bid="([^"]+)"/g, (_, id) => `id="${pre}${id}"`)
          .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${pre}${id})`)
          .replace(/href="#([^"]+)"/g, (_, id) => `href="#${pre}${id}"`)
          .replace("<svg ", `<svg aria-hidden="true" `);
        return [fen, svg];
      }),
    ),
  );
  pieceCache.set(name, set);
  return set;
}
/* The board follows the chess.com conventions people already read:
   - highlight: a translucent yellow over the square (the move just played, the piece in play);
   - marked: a translucent red (the square to notice: a king in check, a hanging piece);
   - arrows: translucent orange arrows from square to square (the move to find);
   - coordinates inside the edge squares, in the colour of the other square. */
function board(spec) {
  const grid = fenRanks(spec.board);
  const PIECES = pieceSet(spec.pieces);
  const hl = new Set(spec.highlight ?? []);
  const mk = new Set(spec.marked ?? []);
  const view = (sq) => {
    const c = "abcdefgh".indexOf(sq[0]);
    const r = 8 - +sq[1];
    return spec.flip ? [7 - c, 7 - r] : [c, r];
  };
  let cells = "";
  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const r = spec.flip ? 7 - vr : vr;
      const c = spec.flip ? 7 - vc : vc;
      const sq = "abcdefgh"[c] + (8 - r);
      const pc = grid[r][c];
      const cls = ["sq", (r + c) % 2 === 0 ? "sq--light" : "sq--dark", hl.has(sq) ? "sq--hl" : "", mk.has(sq) ? "sq--mark" : ""].filter(Boolean).join(" ");
      const piece = pc ? `<span class="pc">${PIECES[pc]}</span>` : "";
      const rank = vc === 0 ? `<span class="coord coord--rank">${8 - r}</span>` : "";
      const file = vr === 7 ? `<span class="coord coord--file">${"abcdefgh"[c]}</span>` : "";
      cells += `<div class="${cls}">${piece}${rank}${file}</div>`;
    }
  }
  // Arrows in board units (a square is 1): shaft from the centre of the
  // first square, head ending short of the centre of the second.
  const arrows = (spec.arrows ?? []).map((a) => {
    const [x1, y1] = view(a.slice(0, 2)).map((v) => v + 0.5);
    const [x2, y2] = view(a.slice(2)).map((v) => v + 0.5);
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    const head = 0.45, half = 0.27, shaft = 0.1;
    const bx = x2 - ux * head, by = y2 - uy * head;
    const px = -uy, py = ux;
    const f = (n) => +n.toFixed(3);
    const pts = [
      [x1 + px * shaft, y1 + py * shaft], [bx + px * shaft, by + py * shaft], [bx + px * half, by + py * half],
      [x2, y2], [bx - px * half, by - py * half], [bx - px * shaft, by - py * shaft], [x1 - px * shaft, y1 - py * shaft],
    ].map(([x, y]) => `${f(x)},${f(y)}`).join(" ");
    return `<polygon class="arrow" points="${pts}"/>`;
  }).join("");
  const overlay = arrows ? `<svg class="arrows" viewBox="0 0 8 8" aria-hidden="true">${arrows}</svg>` : "";
  return `<div class="board" role="img" aria-label="${esc(spec.board)}">${cells}${overlay}</div>`;
}

function lessonBlock(spec) {
  if (spec.formula !== undefined) {
    const lines = spec.formula.split("\n").map((l) => `<div class="formula-line">${rich(l, { display: true })}</div>`).join("");
    return `<div class="formula" data-safe>${lines}</div>`;
  }
  if (spec.code !== undefined) return `<pre class="code" data-safe><code>${esc(spec.code)}</code></pre>`;
  if (spec.board !== undefined) return board(spec);
  return "";
}

function content(spec) {
  switch (spec.layout) {
    case "lesson":
      return (
        eyebrow(spec) +
        (spec.start ? `<div class="lesson-num" data-safe>${pad2(spec.start)}</div>` : "") +
        `<h1 class="title title--lesson" data-safe>${rich(spec.title)}</h1>` +
        lessonBlock(spec) +
        (spec.body ? `<div class="body" data-safe>${paras(spec.body)}</div>` : "")
      );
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
export function buildHtml(spec, { fontBase = "/fonts/", katexBase = fontBase.replace(/fonts\/$/, "katex/"), safeOverlay = false } = {}) {
  const f = tokens.format[spec.format];
  if (!f) throw new Error(`unknown format ${spec.format}`);
  const shape = shapeOf(f);
  const k = scaleOf(f);
  const [st, sr, sb, sl] = f.safe;
  const dark = spec.theme === "teal" || spec.theme === "ink";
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
${hasMath(spec) ? read(join(KATEX_DIR, "katex.min.css")).replace(/url\(fonts\//g, `url(${katexBase}`) : ""}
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
