/* ============================================================
   qr.js — a QR code as a standalone SVG, drawn in code.

   Encoding by `uqr` (MIT); the drawing is ours: one path of square
   modules in `ink` on a transparent ground, so it prints in one
   colour, survives a photocopy and scales to any size without
   blurring (crispEdges, no raster).
   ============================================================ */
import { encode } from "uqr";
import { tokens } from "@thichhoc-org/tokens";

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * The QR code for `text` as an <svg> string.
 * - `ecc`: error correction, "M" (15 %) by default — enough for a photocopy
 *   or a pen mark across the code.
 * - `quiet`: light modules around the code, 2 by default; the layout keeps
 *   more white paper around it.
 * - `title`: accessible name (role="img").
 */
export function qrSvg(text, { ecc = "M", quiet = 2, title, color = tokens.color.light.ink } = {}) {
  if (!text) throw new Error("qrSvg: nothing to encode");
  const { data, size } = encode(String(text), { ecc, border: 0 });
  const n = size + 2 * quiet;
  let d = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Runs of dark modules on a row become one rectangle.
      if (!data[y][x] || (x > 0 && data[y][x - 1])) continue;
      let w = 1;
      while (x + w < size && data[y][x + w]) w++;
      d += `M${x + quiet} ${y + quiet}h${w}v1h-${w}z`;
    }
  }
  const a11y = title ? ` role="img" aria-label="${esc(title)}"><title>${esc(title)}</title` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"${a11y}>` +
    `<path fill="${color}" d="${d}"/></svg>`
  );
}

/** Modules per side (without the quiet zone), to check a code stays legible at a printed size. */
export function qrModules(text, { ecc = "M" } = {}) {
  return encode(String(text), { ecc, border: 0 }).size;
}
