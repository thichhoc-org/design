/* ============================================================
   motif.js — the daisy as a line drawing, for decoration.

   The brand guide's illustration rules ask for "the daisy / plant line
   as a restrained ornament" (Mô-típ hoa cúc). This is that ornament,
   drawn from the same petal geometry as the mark so it rhymes with the
   logo instead of approximating it.

   It is NOT the logo: no teal tile, no gold centre, no shadow — just
   outlines in one colour. It may be large, cropped by the canvas edge
   and tinted with a quiet colour; it must never stand in for the mark
   (see docs/brand.md).
   ============================================================ */
import { NATIVE_DIAMETER, PETAL_PATH } from "./daisy.js";
import { assertSize, num, suffixFor, svgOpen } from "./util.js";

const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
/* The centre ring sits where the mark's gold rim is; inside it the petal
   bases are masked away, so the petals grow out of the circle. */
const RIM_R = 82;

/** The daisy outline on a transparent square of `size` px. `strokeWidth` is in
 *  output px whatever the size; `color` defaults to currentColor.
 *
 *  The eight petals overlap near the centre, so stroking each one would draw
 *  their crossings. Instead every petal is stroked at twice the width and the
 *  union of the petal fills is masked out: what remains is the outer half of
 *  each stroke — the silhouette of the flower, at exactly `strokeWidth`. */
export function motifSvg(size = 512, { color = "currentColor", strokeWidth = 2, centre = true, idSuffix, title } = {}) {
  assertSize("size", size);
  assertSize("strokeWidth", strokeWidth);
  const id = `th-motif-${suffixFor("motif", [size, color, strokeWidth, centre], idSuffix)}`;
  // Leave room for the stroke at the petal tips.
  const k = (size - strokeWidth * 2) / NATIVE_DIAMETER;
  const c = num(size / 2);
  const place = `translate(${c} ${c}) scale(${num(k)})`;
  const petals = (attrs) =>
    ANGLES.map((a) => `<g transform="rotate(${a}) scale(0.76 1)"><path d="${PETAL_PATH}"${attrs}/></g>`).join("");
  const sw = num(strokeWidth * 2);
  const ring = centre
    ? `<circle r="${RIM_R}" fill="none" stroke="${color}" vector-effect="non-scaling-stroke" stroke-width="${num(strokeWidth)}"/>`
    : "";
  return (
    svgOpen(size, size, { title }) +
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${num(size)}" height="${num(size)}">` +
    `<rect width="${num(size)}" height="${num(size)}" fill="white"/>` +
    `<g transform="${place}" fill="black">${petals("")}${centre ? `<circle r="${RIM_R}"/>` : ""}</g></mask>` +
    `<g mask="url(#${id})"><g transform="${place}" fill="none" stroke="${color}" stroke-linejoin="round">` +
    petals(` vector-effect="non-scaling-stroke" stroke-width="${sw}"`) +
    `</g></g>` +
    `<g transform="${place}">${ring}</g>` +
    `</svg>`
  );
}
