/* ============================================================
   figures.mjs — the reference figures of examples/, drawn as code.

   A figure on a thichhoc paper is vector, grey lines, ink text, no
   colour coding (docs/exam.md §4), and its text is in the faces of the
   paper around it: Be Vietnam Pro for words, KaTeX's faces for maths
   (Math-Italic for variables, Main for digits and signs). The text is
   written as OUTLINES laid out with fontkit from the committed fonts,
   so the SVG looks the same in Chromium, in an <img>, in flutter_svg
   and in a print shop's software, with no font installed.

     node scripts/figures.mjs           write examples/figures/*.svg
     node scripts/figures.mjs --check   fail if a committed file is stale
   ============================================================ */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";
import { tokens } from "@thichhoc-org/tokens";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const KATEX_FONTS = join(dirname(createRequire(fileURLToPath(import.meta.resolve("@thichhoc-org/markdown"))).resolve("katex/dist/katex.min.css")), "fonts");
const BRAND_FONTS = dirname(fileURLToPath(import.meta.resolve("@thichhoc-org/brand/fonts.json")));

const FACES = {
  math: join(KATEX_FONTS, "KaTeX_Math-Italic.ttf"),
  main: join(KATEX_FONTS, "KaTeX_Main-Regular.ttf"),
  body: join(BRAND_FONTS, "BeVietnamPro-Regular.ttf"),
};
const fonts = {};
const font = (face) => (fonts[face] ??= fontkit.create(readFileSync(FACES[face])));

const C = tokens.color.light;
const r2 = (n) => {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
};

/* ---------- text as outlines ---------- */

/**
 * A run of [face, text, { scale, rise }?] pieces at `size` (scale and rise
 * set a superscript, as KaTeX sets the prime of f′), as one path. Returns { d, width }
 * with the baseline at y = 0 and the pen starting at x = 0.
 */
function runPath(pieces, size) {
  let pen = 0;
  let d = "";
  for (const [face, text, { scale = 1, rise = 0 } = {}] of pieces) {
    const f = font(face);
    const s = (size * scale) / f.unitsPerEm;
    const run = f.layout(text);
    run.glyphs.forEach((glyph, i) => {
      const pos = run.positions[i];
      const ox = pen / s + (pos.xOffset || 0);
      const oy = (pos.yOffset || 0) + (rise * size) / s;
      for (const c of glyph.path.commands) {
        const pts = [];
        for (let j = 0; j < c.args.length; j += 2) pts.push(`${r2((c.args[j] + ox) * s)} ${r2(-(c.args[j + 1] + oy) * s)}`);
        d += { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" }[c.command] + pts.join(" ");
      }
      pen += pos.xAdvance * s;
    });
  }
  return { d, width: pen };
}

/* Math strings → [face, text] pieces: letters italic, everything else upright. */
const math = (tex) => [...tex].map((ch) => [/[a-z]/i.test(ch) ? "math" : "main", ch]);

/** A text path centred on (x, y) — y is the middle of the digits' height. */
function text(pieces, x, y, size, anchor = "middle") {
  const { d, width } = runPath(pieces, size);
  const dx = anchor === "middle" ? x - width / 2 : anchor === "end" ? x - width : x;
  const dy = y + size * 0.35;
  return `<path transform="translate(${r2(dx)} ${r2(dy)})" d="${d}"/>`;
}

/* ---------- bảng biến thiên ---------- */

/**
 * A variation table (bảng biến thiên) in the Vietnamese textbook layout:
 * rows x, f'(x), f(x); f' signs between the critical points with 0 under
 * each; f(x) values high or low and arrows between them.
 *
 * spec: { xs: [tex…], signs: ["+"|"-"…], zeros: [bool per inner x],
 *         values: [{ tex, at: "top"|"bottom" }…] (one per x), title }
 */
export function variationTable(spec) {
  const W = 420;
  const SIZE = 16;
  const LABEL = 66;
  const ROW = 30;
  const FROW = 84;
  const H = ROW * 2 + FROW;
  const PAD = 26;
  const n = spec.xs.length;
  const colX = (i) => LABEL + PAD + ((W - LABEL - 2 * PAD) * i) / (n - 1);
  const rowMid = (r) => (r < 2 ? ROW * r + ROW / 2 : ROW * 2 + FROW / 2);
  const out = [];

  // Grid: grey rules, the frame a little stronger.
  const rule = C["rule-strong"];
  out.push(
    `<g fill="none" stroke="${rule}" stroke-width="1">`,
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}"/>`,
    `<path d="M${LABEL} 0.5V${H - 0.5}M0.5 ${ROW}H${W - 0.5}M0.5 ${ROW * 2}H${W - 0.5}"/>`,
    "</g>",
  );

  const ink = [];
  // Row labels.
  ink.push(text(math("x"), LABEL / 2, rowMid(0), SIZE));
  // f′(x): the prime is a superscript at script size, as KaTeX draws f'(x).
  ink.push(text([["math", "f"], ["main", "′", { scale: 0.7, rise: 0.36 }], ["main", "("], ["math", "x"], ["main", ")"]], LABEL / 2, rowMid(1), SIZE));
  ink.push(text([["math", "f"], ["main", "("], ["math", "x"], ["main", ")"]], LABEL / 2, rowMid(2), SIZE));

  // x row.
  spec.xs.forEach((tex, i) => ink.push(text(math(tex), colX(i), rowMid(0), SIZE)));

  // f' row: a sign between neighbours, 0 under each inner point.
  spec.signs.forEach((sign, i) => ink.push(text([["main", sign === "-" ? "−" : "+"]], (colX(i) + colX(i + 1)) / 2, rowMid(1), SIZE)));
  for (let i = 1; i < n - 1; i++) if (spec.zeros[i - 1]) ink.push(text([["main", "0"]], colX(i), rowMid(1), SIZE));

  // f(x) row: values high or low, arrows between them.
  const top = ROW * 2 + 18;
  const bottom = H - 18;
  const pos = spec.values.map((v, i) => ({ x: colX(i), y: v.at === "top" ? top : bottom }));
  spec.values.forEach((v, i) => ink.push(text(math(v.tex), pos[i].x, pos[i].y, SIZE)));
  const arrows = [];
  for (let i = 0; i < n - 1; i++) {
    const a = pos[i];
    const b = pos[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    // Leave room around the values' text at both ends.
    const gapA = 22;
    const gapB = 24;
    const x1 = a.x + ux * gapA;
    const y1 = a.y + uy * gapA;
    const x2 = b.x - ux * gapB;
    const y2 = b.y - uy * gapB;
    // Arrowhead: two strokes at ±25° behind the tip.
    const head = 7;
    const ang = Math.atan2(uy, ux);
    const h1 = [x2 - head * Math.cos(ang - 0.44), y2 - head * Math.sin(ang - 0.44)];
    const h2 = [x2 - head * Math.cos(ang + 0.44), y2 - head * Math.sin(ang + 0.44)];
    arrows.push(`M${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}M${r2(h1[0])} ${r2(h1[1])}L${r2(x2)} ${r2(y2)}L${r2(h2[0])} ${r2(h2[1])}`);
  }
  out.push(`<path fill="none" stroke="${C.ink}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" d="${arrows.join("")}"/>`);
  out.push(`<g fill="${C.ink}">`, ...ink, "</g>");

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(spec.title)}">`,
    `<title>${esc(spec.title)}</title>`,
    ...out,
    "</svg>",
    "",
  ].join("\n");
}

/* ---------- the figures of examples/ ---------- */

export const FIGURES = {
  "examples/figures/bbt-1.svg": () =>
    variationTable({
      title: "Bảng biến thiên: f'(x) dương trên (−∞; −1), âm trên (−1; 3), dương trên (3; +∞); f(−1) = 4, f(3) = −2.",
      xs: ["−∞", "−1", "3", "+∞"],
      signs: ["+", "-", "+"],
      zeros: [true, true],
      values: [
        { tex: "−∞", at: "bottom" },
        { tex: "4", at: "top" },
        { tex: "−2", at: "bottom" },
        { tex: "+∞", at: "top" },
      ],
    }),
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const check = process.argv.includes("--check");
  let stale = 0;
  for (const [rel, draw] of Object.entries(FIGURES)) {
    const file = join(PKG, rel);
    const svg = draw();
    let current = null;
    try {
      current = readFileSync(file, "utf8");
    } catch {}
    if (check) {
      if (current !== svg) {
        console.error(`✗ ${rel} is stale — run \`pnpm --filter @thichhoc-org/exam figures\``);
        stale++;
      }
    } else if (current !== svg) {
      writeFileSync(file, svg);
      console.log(`wrote ${rel}`);
    }
  }
  if (stale) process.exit(1);
  if (check) console.log(`✓ ${Object.keys(FIGURES).length} figure(s) up to date`);
}
