/* ============================================================
   daisy.js — the mark, and its square / rounded / adaptive forms.

   The daisy (thichhoc-v2 brand/logo-master.svg) rebuilt as parametric
   SVG. thichhoc-v2 (brand/daisy.mjs, web/src/lib/brand.ts) and
   thichhoc-class (brand/daisy.mjs) carried byte-identical copies of
   this geometry; this file replaces all three.

   Colours come from @thichhoc-org/tokens `brand.*` only. The masks of the
   monochrome form use white/black as luminance values, not as colours.
   ============================================================ */
import { tokens } from "@thichhoc-org/tokens";
import { assertSize, num, suffixFor, svgOpen } from "./util.js";

const B = tokens.brand;

/* ---- flower geometry, in the master's native units ----
   One petal pointing up, tip at y = -362; the mark is 8 of them at 45° steps,
   each squeezed to 0.76 of its width. Native extent is ±362, a 724-unit
   diameter centred on (0, 0). The centre is a gold rim (r 82) around a
   gradient disc (r 70). */
export const PETAL_PATH =
  "M 17,-52 C 78,-118 104,-210 92,-278 C 84,-332 38,-362 0,-362 " +
  "C -38,-362 -84,-332 -92,-278 C -104,-210 -78,-118 -17,-52 " +
  "C -8.5,-42 8.5,-42 17,-52 Z";
export const NATIVE_DIAMETER = 724;
const PETAL_SQUEEZE = 0.76;
const RIM_R = 82;
const DISC_R = 70;
/* The petal shadow, in native units. The filter sits INSIDE the flower's
   scale(k) group, so these scale with the mark by themselves. (The old copies
   pre-multiplied them by k as well, which shrank the shadow by k² — invisible
   below ~64 px and ~13% too strong at 1024 px. At k = 1, the master, the two
   agree.) */
const SHADOW = { dx: 14, dy: 20, blur: 10, opacity: 0.55 };
/* How far the shadow reaches past the petal tips, as a fraction of the
   diameter: the dy offset plus ~3σ of blur. Used to size transparent canvases
   so the shadow is never cut off. */
const SHADOW_REACH = (SHADOW.dy + 3 * SHADOW.blur) / NATIVE_DIAMETER;

/** iOS-like corner ratio of the rounded tile (radius / side). */
export const SQUIRCLE_RATIO = 0.2237;

const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function ids(suffix) {
  return {
    shadow: `th-shadow-${suffix}`,
    center: `th-center-${suffix}`,
    clip: `th-clip-${suffix}`,
    mask: `th-mask-${suffix}`,
  };
}

/** <defs> for one drawing: the petal shadow and the centre gradient. */
export function defs(id, { shadow = true } = {}) {
  const filter = shadow
    ? `<filter id="${id.shadow}" x="-40%" y="-40%" width="180%" height="180%">` +
      `<feDropShadow dx="${SHADOW.dx}" dy="${SHADOW.dy}" stdDeviation="${SHADOW.blur}" ` +
      `flood-color="${B.shadow}" flood-opacity="${SHADOW.opacity}"/></filter>`
    : "";
  return (
    `<defs>${filter}` +
    `<radialGradient id="${id.center}" cx="42%" cy="40%" r="65%">` +
    `<stop offset="0%" stop-color="${B["center-light"]}"/>` +
    `<stop offset="55%" stop-color="${B.center}"/>` +
    `<stop offset="100%" stop-color="${B["center-deep"]}"/>` +
    `</radialGradient></defs>`
  );
}

function petals(fill) {
  return ANGLES.map(
    (a) => `<g transform="rotate(${a}) scale(${PETAL_SQUEEZE} 1)"><path d="${PETAL_PATH}" fill="${fill}"/></g>`,
  ).join("");
}

/** The daisy centred at (0, 0), `diameter` units across. Needs defs(id). */
export function flower(diameter, id, { shadow = true } = {}) {
  const k = num(diameter / NATIVE_DIAMETER);
  const f = shadow ? ` filter="url(#${id.shadow})"` : "";
  return (
    `<g transform="scale(${k})">` +
    `<g${f}>${petals(B.petal)}</g>` +
    `<circle r="${RIM_R}" fill="${B.gold}"/>` +
    `<circle r="${DISC_R}" fill="url(#${id.center})"/>` +
    `</g>`
  );
}

/** The flower placed at (cx, cy). */
export function placedFlower(cx, cy, diameter, id, opts) {
  return `<g transform="translate(${num(cx)} ${num(cy)})">${flower(diameter, id, opts)}</g>`;
}

const tealRect = (w, h) => `<rect width="${num(w)}" height="${num(h)}" fill="${B.teal}"/>`;

/* ============================================================
   Public SVG functions
   ============================================================ */

/** The bare daisy on a transparent square, sized so the shadow fits. */
export function daisySvg(size = 512, { shadow = true, idSuffix, title } = {}) {
  assertSize("size", size);
  // Largest diameter whose shadow still fits the canvas, rounded down a hair.
  const fraction = shadow ? 0.86 : 0.98;
  const id = ids(suffixFor("daisy", [size, shadow], idSuffix));
  return (
    svgOpen(size, size, { title }) +
    defs(id, { shadow }) +
    placedFlower(size / 2, size / 2, size * fraction, id, { shadow }) +
    `</svg>`
  );
}

/** Full-bleed square: teal to the edges, daisy at `fraction` of the side. For
 *  places that apply their own mask: the iOS home screen, the App Store, the
 *  apple-touch-icon, PWA "maskable" (use fraction 0.66 there: its safe zone is
 *  the inscribed circle of 80%). */
export function squareSvg(size = 1024, { fraction = 0.8, idSuffix, title } = {}) {
  assertSize("size", size);
  const id = ids(suffixFor("square", [size, fraction], idSuffix));
  return (
    svgOpen(size, size, { title }) +
    defs(id) +
    tealRect(size, size) +
    placedFlower(size / 2, size / 2, size * fraction, id) +
    `</svg>`
  );
}

/** The rounded tile: squareSvg with its corners clipped (radius 0.2237 of the
 *  side). For places nothing masks for us: the site header, the favicon, PWA
 *  "any" icons, the legacy Android launcher. */
export function roundedSvg(size = 1024, { fraction = 0.8, idSuffix, title } = {}) {
  assertSize("size", size);
  const id = ids(suffixFor("rounded", [size, fraction], idSuffix));
  const r = num(size * SQUIRCLE_RATIO);
  return (
    svgOpen(size, size, { title }) +
    defs(id) +
    `<clipPath id="${id.clip}"><rect width="${num(size)}" height="${num(size)}" rx="${r}" ry="${r}"/></clipPath>` +
    `<g clip-path="url(#${id.clip})">` +
    tealRect(size, size) +
    placedFlower(size / 2, size / 2, size * fraction, id) +
    `</g></svg>`
  );
}

/** Transparent daisy for the Android adaptive-icon foreground layer. At 0.58
 *  the petals stay inside the 66/108 circle no launcher mask ever clips. */
export function foregroundSvg(size = 432, { fraction = 0.58, idSuffix, title } = {}) {
  assertSize("size", size);
  const id = ids(suffixFor("foreground", [size, fraction], idSuffix));
  return svgOpen(size, size, { title }) + defs(id) + placedFlower(size / 2, size / 2, size * fraction, id) + `</svg>`;
}

/** One-colour daisy: solid petals, and the centre as a solid disc separated
 *  from them by an empty ring (otherwise the flower turns into one blob). For
 *  the Android 13+ themed-icon layer (the launcher reads alpha only) and for
 *  places that need a single ink: embossing, one-colour print, a watermark.
 *  `color` defaults to currentColor, so an inline copy takes the text colour. */
export function monochromeSvg(size = 432, { fraction = 0.58, color = "currentColor", idSuffix, title } = {}) {
  assertSize("size", size);
  const id = ids(suffixFor("monochrome", [size, fraction, color], idSuffix));
  const k = (size * fraction) / NATIVE_DIAMETER;
  const c = num(size / 2);
  return (
    svgOpen(size, size, { title }) +
    `<mask id="${id.mask}" maskUnits="userSpaceOnUse" x="0" y="0" width="${num(size)}" height="${num(size)}">` +
    `<g transform="translate(${c} ${c})"><g transform="scale(${num(k)})">${petals("white")}</g>` +
    `<circle r="${num(96 * k)}" fill="black"/><circle r="${num(DISC_R * k)}" fill="white"/></g></mask>` +
    `<rect width="${num(size)}" height="${num(size)}" fill="${color}" mask="url(#${id.mask})"/>` +
    `</svg>`
  );
}

/** Share of a transparent canvas the shadow needs past the petal tips. */
export const shadowReach = (diameter) => diameter * SHADOW_REACH;
