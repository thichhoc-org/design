/* ============================================================
   ean13.js — ISBN-13 checking and its EAN-13 barcode as SVG.

   Drawn here from the GS1 specification, so a back cover needs no
   third-party image or font: 95 modules (start guard, 6 digits in
   the L/G sets chosen by the first digit, centre guard, 6 digits in
   the R set, end guard), quiet zones of 11 and 7 modules, guard bars
   5 modules longer than the others, and the human-readable digits
   under the bars. Geometry at 100 % magnification: module
   tokens.print.barcode-module (0.33 mm), bars 69.24 modules
   (22.85 mm) tall, the whole symbol 37.29 × 25.93 mm.
   ============================================================ */
import { tokens } from "@thichhoc-org/tokens";

export class IsbnError extends Error {
  constructor(message) {
    super(message);
    this.name = "IsbnError";
  }
}

const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
const R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"];
/* Which set (L or G) each of the left six digits uses, by the first digit. */
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

/** The EAN-13 check digit of 12 digits. */
export function ean13CheckDigit(digits12) {
  const d = String(digits12);
  if (!/^\d{12}$/.test(d)) throw new IsbnError(`a check digit needs 12 digits, got "${d}"`);
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(d[i]) * (i % 2 ? 3 : 1);
  return (10 - (sum % 10)) % 10;
}

/**
 * Normalise and check an ISBN-13 ("978-604-…", spaces or hyphens allowed).
 * Returns the 13 digits. Throws IsbnError for a wrong length, prefix or
 * check digit — a typo in an ISBN prints a barcode that scans as another book.
 */
export function parseIsbn(isbn) {
  const digits = String(isbn ?? "").replace(/^ISBN[\s:]*/i, "").replace(/[\s-]/g, "");
  if (!/^\d{13}$/.test(digits)) throw new IsbnError(`ISBN "${isbn}" must have 13 digits (ISBN-13)`);
  if (!/^97[89]/.test(digits)) throw new IsbnError(`ISBN "${isbn}" must start with 978 or 979`);
  const check = ean13CheckDigit(digits.slice(0, 12));
  if (Number(digits[12]) !== check) throw new IsbnError(`ISBN "${isbn}": check digit should be ${check}, not ${digits[12]}`);
  return digits;
}

/** The 95 modules of an EAN-13 symbol as a string of 0 (space) and 1 (bar). */
export function ean13Modules(code) {
  const d = String(code);
  if (!/^\d{13}$/.test(d)) throw new IsbnError(`EAN-13 needs 13 digits, got "${d}"`);
  const parity = PARITY[Number(d[0])];
  let m = "101";
  for (let i = 1; i <= 6; i++) m += (parity[i - 1] === "L" ? L : G)[Number(d[i])];
  m += "01010";
  for (let i = 7; i <= 12; i++) m += R[Number(d[i])];
  return m + "101";
}

const QUIET_LEFT = 11;
const QUIET_RIGHT = 7;
const BAR_HEIGHT = 69.24; // modules: 22.85 mm at 100 %
const GUARD_EXTRA = 5; // guard bars run this many modules further down
const DIGIT_SIZE = 8.3; // modules: OCR-B digits 2.75 mm tall at 100 %
const GUARDS = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * An EAN-13 barcode as a standalone <svg>, sized in mm (`magnification` 1 =
 * 100 %, GS1 allows 0.8–2). Bars are `color` (default the ink token, which
 * the printer should map to 100 % K); the digits are set in `font` (the mono
 * brand face by default — OCR-B is not a brand font, and any clear
 * monospaced figures are accepted under the bars).
 */
export function ean13Svg(code, { magnification = 1, color = tokens.color.light.ink, font = tokens.font.mono.family, title } = {}) {
  if (!(magnification >= 0.8 && magnification <= 2)) throw new IsbnError("EAN-13 magnification must be between 0.8 and 2 (80–200 %)");
  const digits = /^\d{13}$/.test(String(code)) ? String(code) : parseIsbn(code);
  const modules = ean13Modules(digits);
  const module = tokens.print["barcode-module"].value * magnification; // mm
  const width = QUIET_LEFT + 95 + QUIET_RIGHT;
  const height = BAR_HEIGHT + GUARD_EXTRA + 3;
  // Merge runs of bars into rects.
  const rects = [];
  for (let i = 0; i < 95; ) {
    if (modules[i] !== "1") {
      i++;
      continue;
    }
    let j = i;
    while (j < 95 && modules[j] === "1" && GUARDS.has(j) === GUARDS.has(i)) j++;
    const h = GUARDS.has(i) ? BAR_HEIGHT + GUARD_EXTRA : BAR_HEIGHT;
    rects.push(`<rect x="${QUIET_LEFT + i}" y="0" width="${j - i}" height="${h}"/>`);
    i = j;
  }
  const baseline = BAR_HEIGHT + DIGIT_SIZE - 0.5;
  const text = (x, s, anchor = "middle") =>
    `<text x="${x}" y="${baseline}" text-anchor="${anchor}">${s}</text>`;
  const spread = (s, from) => [...s].map((c, k) => text(from + 7 * k + 3.5, c)).join("");
  const label = title ?? `ISBN ${digits}`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" class="th-ean13" role="img" aria-label="${esc(label)}" width="${+(width * module).toFixed(3)}mm" height="${+(height * module).toFixed(3)}mm" viewBox="0 0 ${width} ${height}">`,
    `<title>${esc(label)}</title>`,
    `<g fill="${esc(color)}">${rects.join("")}</g>`,
    `<g fill="${esc(color)}" font-family="${esc(font)}" font-size="${DIGIT_SIZE}" font-weight="400">`,
    text(QUIET_LEFT - 2, digits[0], "end"),
    spread(digits.slice(1, 7), QUIET_LEFT + 3),
    spread(digits.slice(7), QUIET_LEFT + 50),
    `</g>`,
    `</svg>`,
  ].join("");
}

/** "9786040000000" → "978-604-0-00000-0" when the parts are known, else grouped as given. */
export function formatIsbn(isbn) {
  const raw = String(isbn).replace(/^ISBN[\s:]*/i, "").trim();
  return /-/.test(raw) ? raw : raw.replace(/^(\d{3})(\d{3})(\d+)(\d)$/, "$1-$2-$3-$4");
}
