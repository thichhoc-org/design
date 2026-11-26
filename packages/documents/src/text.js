/* ============================================================
   text.js — small pure helpers the templates share: escaping,
   Markdown for front-matter fields, Vietnamese dates and money.
   ============================================================ */
import { formatNumber, renderMarkdown, typeset } from "@thichhoc-org/markdown";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Plain text with the Vietnamese spacing rules, escaped. */
export const text = (s) => esc(typeset(String(s ?? "")));

/** A front-matter field written in Markdown, rendered inline (no <p>). */
export const inline = (s) => (s == null || s === "" ? "" : renderMarkdown(String(s), { inline: true, strict: true }).trim());

/** A front-matter field written in Markdown, rendered as blocks. */
export const block = (s) => (s == null || s === "" ? "" : renderMarkdown(String(s), { strict: true }));

/** Multi-line plain text (an address block) → lines joined with <br>. */
export const lines = (s) =>
  (Array.isArray(s) ? s : String(s ?? "").split(/\r?\n/))
    .map((l) => text(String(l).trim()))
    .filter(Boolean)
    .join("<br>");

/* ---------- dates ---------- */

/** "2026-11-26" (or a Date) → { day, month, year } — no time zone games: the calendar date as written. */
export function parseDate(value) {
  if (value instanceof Date) return { day: value.getUTCDate(), month: value.getUTCMonth() + 1, year: value.getUTCFullYear() };
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? "").trim());
  if (!m) throw new Error(`"${value}" is not a date — write it as YYYY-MM-DD`);
  const [year, month, day] = [+m[1], +m[2], +m[3]];
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCMonth() !== month - 1) throw new Error(`"${value}" is not a calendar date`);
  return { day, month, year };
}

const pad2 = (n) => String(n).padStart(2, "0");

/** "26/11/2026". */
export function shortDate(value) {
  const { day, month, year } = parseDate(value);
  return `${pad2(day)}/${pad2(month)}/${year}`;
}

/**
 * "ngày 05 tháng 01 năm 2026", the form Nghị định 30/2020 prescribes: a day
 * below 10 and the months 1 and 2 take a leading zero, other months do not
 * ("ngày 26 tháng 11", "ngày 09 tháng 6").
 */
export function longDate(value) {
  const { day, month, year } = parseDate(value);
  return `ngày ${pad2(day)} tháng ${month <= 2 ? pad2(month) : month} năm ${year}`;
}

/* ---------- money ---------- */

/** 1250000 → "1 250 000" (narrow no-break spaces from 10 000, decimal comma). */
export const money = (n) => formatNumber(n);

const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const GROUPS = ["", "nghìn", "triệu", "tỷ"];

/* 0–999, `full` when a higher group precedes it (then "không trăm", "lẻ"). */
function hundreds(n, full) {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const u = n % 10;
  const out = [];
  if (h || full) out.push(DIGITS[h], "trăm");
  if (t === 0) {
    if (u && (h || full)) out.push("lẻ");
  } else if (t === 1) out.push("mười");
  else out.push(DIGITS[t], "mươi");
  if (u) {
    if (u === 1 && t >= 2) out.push("mốt");
    else if (u === 5 && t >= 1) out.push("lăm");
    else out.push(DIGITS[u]);
  }
  return out.join(" ");
}

/**
 * A whole amount in Vietnamese words, as written on a quotation or payment
 * request ("Bằng chữ: …"): 1250000 → "Một triệu hai trăm năm mươi nghìn đồng".
 */
export function amountInWords(amount, unit = "đồng") {
  let n = Math.round(Number(amount));
  if (!Number.isFinite(n) || n < 0) throw new Error(`amountInWords: ${amount} is not a non-negative amount`);
  if (n === 0) return `Không ${unit}`;
  // Split into groups of three digits, lowest first.
  const groups = [];
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }
  if (groups.length > GROUPS.length) throw new Error(`amountInWords: ${amount} is too large`);
  const words = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i]) words.push(hundreds(groups[i], i < groups.length - 1), GROUPS[i]);
  }
  const s = words.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  return `${s[0].toUpperCase()}${s.slice(1)} ${unit}`;
}
