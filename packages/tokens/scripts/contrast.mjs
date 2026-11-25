/* WCAG 2.x relative luminance and contrast ratio for #rrggbb colours. */

const channel = (c) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

export function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/* The grey a black-and-white laser printer or a photocopier makes of a colour.
   Two common conversions are used, and the caller takes the worse result:
     · "luma601": 0.299 R + 0.587 G + 0.114 B on the gamma-encoded values
       (Ghostscript, most printer drivers, photocopiers);
     · "luma709": 0.2126 R + 0.7152 G + 0.0722 B on the gamma-encoded values
       (CSS filter: grayscale(), many image tools).
   Returns #rrggbb with r = g = b. */
const LUMA = { luma601: [0.299, 0.587, 0.114], luma709: [0.2126, 0.7152, 0.0722] };
export const GREY_CONVERSIONS = Object.keys(LUMA);

export function grey(hex, conversion = "luma601") {
  const n = parseInt(hex.slice(1), 16);
  const [kr, kg, kb] = LUMA[conversion];
  const y = Math.round(kr * ((n >> 16) & 255) + kg * ((n >> 8) & 255) + kb * (n & 255));
  return `#${y.toString(16).padStart(2, "0").repeat(3)}`;
}

/** The lowest contrast of a pair after either grey conversion. */
export function greyContrast(a, b) {
  return Math.min(...GREY_CONVERSIONS.map((c) => contrast(grey(a, c), grey(b, c))));
}
