/* ============================================================
   lockup.js — the mark beside the wordmark, and the OG card.

   The wordmark is Bricolage Grotesque 600 as OUTLINES (outlines.g.js),
   so the files render identically with or without the font installed.
   Proportions follow the site header, the lockup people already know
   (thichhoc-v2 Wordmark.tsx): a 32 px tile, a 10 px gap, 21 px type.
   ============================================================ */
import { tokens } from "@thichhoc-org/tokens";
import { OUTLINES } from "./outlines.g.js";
import { SQUIRCLE_RATIO, defs, ids, placedFlower } from "./daisy.js";
import { assertSize, num, suffixFor, svgOpen } from "./util.js";

const B = tokens.brand;
const C = tokens.color;

/* Native units: the mark's box is 200. */
const MARK = 200;
const DAISY = MARK * 0.8;
const GAP = MARK * (10 / 32);
const TYPE = MARK * (21 / 32);

const word = (domain) => (domain ? OUTLINES.wordmarkDomain : OUTLINES.wordmark);

/* The wordmark's optical centre sits on the mark's centre. Centring the full
   ink box (ascender to baseline) would leave the x-height — where the eye
   reads a lowercase word — visibly low; centring the x-height alone floats
   the word. Halfway between the two is what the header's line box does. */
function baselineFor(o, scale) {
  const ascender = -o.ink.y0;
  return MARK / 2 + ((ascender + o.xHeight) / 4) * scale;
}

/** The lockup's native box, for callers that need its aspect ratio. */
export function lockupBox({ domain = true } = {}) {
  const o = word(domain);
  const s = TYPE / o.size;
  return { width: num(MARK + GAP + (o.ink.x1 - o.ink.x0) * s), height: MARK };
}

/** The primary logo: the daisy beside "thichhoc.com", the brand's one name
 *  (or the short "thichhoc" with `domain: false`, for tight spaces). `theme: "light"` puts the rounded teal tile on a light surface
 *  with ink type; `theme: "dark"` is for dark or teal surfaces — the tile would
 *  disappear there, so the bare daisy stands on the host colour, with petal
 *  type. `height` is in px; the width follows the aspect ratio. */
export function lockupSvg({ theme = "light", domain = true, height = 64, idSuffix, title } = {}) {
  assertSize("height", height);
  if (theme !== "light" && theme !== "dark") throw new TypeError(`[@thichhoc-org/brand] theme must be "light" or "dark"`);
  const o = word(domain);
  const s = TYPE / o.size;
  const box = lockupBox({ domain });
  const id = ids(suffixFor("lockup", [theme, domain, height], idSuffix));
  const width = (box.width * height) / box.height;
  const c = MARK / 2;
  const mark =
    theme === "light"
      ? `<clipPath id="${id.clip}"><rect width="${MARK}" height="${MARK}" rx="${num(MARK * SQUIRCLE_RATIO)}" ry="${num(MARK * SQUIRCLE_RATIO)}"/></clipPath>` +
        `<g clip-path="url(#${id.clip})"><rect width="${MARK}" height="${MARK}" fill="${B.teal}"/>${placedFlower(c, c, DAISY, id)}</g>`
      : placedFlower(c, c, DAISY, id);
  const ink = theme === "light" ? C.light.ink : B.petal;
  const x = MARK + GAP - o.ink.x0 * s;
  const y = baselineFor(o, s);
  return (
    svgOpen(width, height, { title, viewBox: `0 0 ${box.width} ${box.height}` }) +
    defs(id) +
    mark +
    `<path transform="translate(${num(x)} ${num(y)}) scale(${num(s)})" fill="${ink}" d="${o.d}"/>` +
    `</svg>`
  );
}

/* ============================================================
   OG card — the fallback link preview (1200 × 630, format.og).
   ============================================================ */
const OG = tokens.format.og;

/** The fallback Open Graph / Twitter card: the daisy beside "thichhoc.com"
 *  and the tagline, on brand teal. Composed at its native 1200 × 630;
 *  `width` scales the whole card. Everything sits inside format.og.safe. */
export function ogCardSvg({ width = OG.width, idSuffix, title } = {}) {
  assertSize("width", width);
  const W = OG.width;
  const H = OG.height;
  const id = ids(suffixFor("og", [width], idSuffix));
  const wm = OUTLINES.wordmarkDomain;
  const tg = OUTLINES.tagline;
  const wmSize = 92;
  const tgSize = 31;
  const ws = wmSize / wm.size;
  const ts = tgSize / tg.size;
  const daisy = 330;
  const textX = 548;
  // Block: wordmark cap line .. tagline baseline, centred on the card.
  const wmAsc = -wm.ink.y0 * ws;
  const lineGap = 34;
  const tgAsc = -tg.ink.y0 * ts;
  const blockH = wmAsc + lineGap + tgAsc;
  const wmBase = H / 2 - blockH / 2 + wmAsc;
  const tgBase = wmBase + lineGap + tgAsc;
  return (
    svgOpen(width, (width * H) / W, { title, viewBox: `0 0 ${W} ${H}` }) +
    defs(id) +
    `<rect width="${W}" height="${H}" fill="${B.teal}"/>` +
    placedFlower(282, H / 2, daisy, id) +
    `<path transform="translate(${num(textX - wm.ink.x0 * ws)} ${num(wmBase)}) scale(${num(ws)})" fill="${B.petal}" d="${wm.d}"/>` +
    `<path transform="translate(${num(textX - tg.ink.x0 * ts)} ${num(tgBase)}) scale(${num(ts)})" fill="${C.light["accent-soft"]}" d="${tg.d}"/>` +
    `</svg>`
  );
}
