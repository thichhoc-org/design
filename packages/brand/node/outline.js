/* ============================================================
   node/outline.js — a line of brand type as SVG path data (Node only).

   Reads the committed font files (fonts/) with fontkit, so the result
   does not depend on what the machine has installed. Used at build time
   for the wordmark (scripts/outlines.mjs → src/outlines.g.js) and at run
   time for names that cannot be known in advance, such as a project's
   name in its lockup (projectLockupSvg in node/index.js).
   ============================================================ */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const fonts = JSON.parse(readFileSync(join(PKG, "fonts", "fonts.json"), "utf8"));

/** The wordmark's setting (thichhoc-v2 Wordmark.tsx: Bricolage Grotesque 600,
 *  tracking -0.02em, optical size for 21 px). A project name in a lockup is
 *  set the same way, so the two names read as one line of type. */
export const WORDMARK_TYPE = Object.freeze({
  face: "display",
  variation: Object.freeze({ wght: 600, opsz: 24, wdth: 100 }),
  tracking: -0.02,
});

/** Every outline is set at this font size: its path is in per cent of the size. */
export const OUTLINE_SIZE = 100;
const SIZE = OUTLINE_SIZE;
const r2 = (n) => {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
};

const cache = new Map();
function fontFor(line) {
  const key = JSON.stringify([line.face, line.variation ?? null]);
  if (cache.has(key)) return cache.get(key);
  const file = fonts.files[line.face]?.file;
  if (!file) throw new Error(`outlines: no font file for face "${line.face}" in fonts/fonts.json`);
  const base = fontkit.create(readFileSync(join(PKG, "fonts", file)));
  const font = line.variation ? base.getVariation(line.variation) : base;
  cache.set(key, font);
  return font;
}

/** One line as y-down path data, baseline at y = 0, pen starting at x = 0. */
export function outline(line) {
  const font = fontFor(line);
  const s = SIZE / font.unitsPerEm;
  const run = font.layout(line.text);
  const track = line.tracking * font.unitsPerEm;
  let pen = 0;
  let d = "";
  const ink = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  run.glyphs.forEach((glyph, i) => {
    const pos = run.positions[i];
    const ox = pen + (pos.xOffset || 0);
    const oy = pos.yOffset || 0;
    for (const c of glyph.path.commands) {
      const pts = [];
      for (let j = 0; j < c.args.length; j += 2) {
        const x = (c.args[j] + ox) * s;
        const y = -(c.args[j + 1] + oy) * s;
        pts.push(`${r2(x)} ${r2(y)}`);
        ink.x0 = Math.min(ink.x0, x);
        ink.x1 = Math.max(ink.x1, x);
        ink.y0 = Math.min(ink.y0, y);
        ink.y1 = Math.max(ink.y1, y);
      }
      const op = { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" }[c.command];
      d += op + pts.join(" ");
    }
    pen += pos.xAdvance + (i < run.glyphs.length - 1 ? track : 0);
  });
  return {
    text: line.text,
    size: SIZE,
    advance: r2(pen * s),
    xHeight: r2(font.xHeight * s),
    capHeight: r2(font.capHeight * s),
    // Ink box: control points bound the curve, so this is at most a hair loose.
    ink: { x0: r2(ink.x0), y0: r2(ink.y0), x1: r2(ink.x1), y1: r2(ink.y1) },
    d,
  };
}

