/* ============================================================
   typeset.js — Vietnamese typesetting on plain text.

   Applied to the TEXT of a document only (never to code, math or
   URLs). Each rule glues two words with a no-break space (U+00A0)
   where a line break between them reads wrong:

     · a label and its number: "Câu 3", "Hình 1.2", "Bảng 2", "Bài 4";
     · a number and its unit: "5 cm", "2,5 kg", "30 °C", "45 %".

   Hyphenation is NOT done here, and must not be: Vietnamese is written
   in single syllables separated by spaces, so a line only ever breaks
   at a space. The stylesheets set `hyphens: manual` on :lang(vi), and
   this module never inserts soft hyphens.
   ============================================================ */

export const NBSP = " ";
/** U+202F, the narrow no-break space: the thousands separator in prose (10 000). */
export const NNBSP = " ";

/* Words followed by a number in running text. Capitalised and lower-case,
   because both appear ("xem hình 2"). */
const LABELS = ["Câu", "Hình", "Bảng", "Bài", "Ví dụ", "Phần", "Chương", "Mục", "Trang", "Đề", "Mã đề"];

/* Units that follow a number. Longest first so "cm" wins over "m". */
const UNITS = [
  "km/h", "m/s", "m/s²", "km²", "cm²", "mm²", "dm²", "m²", "km³", "cm³", "dm³", "m³",
  "km", "dm", "cm", "mm", "nm", "µm", "m",
  "kg", "mg", "g", "tấn", "tạ", "yến",
  "ml", "l", "lít",
  "giờ", "phút", "giây", "ngày", "tuần", "tháng", "năm", "h", "min", "s", "ms",
  "°C", "°F", "K", "°", "%", "‰",
  "kWh", "kW", "MW", "W", "kJ", "J", "kN", "N", "Pa", "kPa", "atm", "V", "mA", "A", "Ω", "Hz", "kHz", "MHz", "mol",
  "đồng", "đ", "VNĐ", "USD",
].sort((a, b) => b.length - a.length);

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const lower = (s) => s[0].toLowerCase() + s.slice(1);
const labelAlt = [...new Set(LABELS.flatMap((l) => [l, lower(l)]))].map(escapeRe).join("|");

// "Câu 3", "Hình 1.2", "Bảng IV", "Câu 3a" — the space before the number.
const LABEL_RE = new RegExp(`(^|[^\\p{L}])(${labelAlt}) (?=(?:\\d|[IVXLC]+\\b))`, "gu");
// "5 cm", "2,5 kg", "10 000 đồng" — the space between a number and a unit
// that ends the word (so "5 m" matches but "5 mét" and "5 mèo" do not).
const UNIT_RE = new RegExp(`(\\d) (${UNITS.map(escapeRe).join("|")})(?![\\p{L}\\p{N}])`, "gu");

/**
 * Apply the Vietnamese spacing rules to plain text (not HTML: the caller
 * escapes afterwards, or passes text nodes only).
 */
export function typeset(text) {
  return String(text)
    .replace(LABEL_RE, (_, pre, label) => `${pre}${label}${NBSP}`)
    .replace(UNIT_RE, (_, digit, unit) => `${digit}${NBSP}${unit}`);
}

/**
 * A number in Vietnamese notation: decimal comma, narrow no-break space
 * between thousands (only from 10 000 up, as Vietnamese style guides do:
 * 1000 stays 1000). `fractionDigits` fixes the decimals; otherwise they
 * are kept as given.
 */
export function formatNumber(value, { fractionDigits } = {}) {
  if (!Number.isFinite(value)) throw new TypeError(`formatNumber: ${value} is not a finite number`);
  const s = fractionDigits === undefined ? String(Math.abs(value)) : Math.abs(value).toFixed(fractionDigits);
  if (/e/i.test(s)) throw new RangeError(`formatNumber: ${value} needs exponent notation; write it in math`);
  const [int, frac] = s.split(".");
  const grouped = int.length > 4 ? int.replace(/\B(?=(\d{3})+$)/g, NNBSP) : int;
  // U+2212 MINUS SIGN, not a hyphen.
  return `${value < 0 && Number(s) !== 0 ? "−" : ""}${grouped}${frac ? `,${frac}` : ""}`;
}

/**
 * Inside TeX: a comma between two digits is a decimal comma. KaTeX treats
 * "," as punctuation and puts a thin space after it ("2, 5"); "{,}" makes it
 * an ordinary symbol ("2,5"). Vietnamese separates list items and
 * coordinates with ";" — A(1; 2), {1; 2; 3} — so a digit-comma-digit is
 * always a decimal.
 */
export function decimalCommaTex(tex) {
  return String(tex).replace(/(\d),(?=\d)/g, "$1{,}");
}
