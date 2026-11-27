/* ============================================================
   format.js — escaping, URL checks and the Vietnamese formats an
   email prints: money in đồng, dates in Vietnam time, durations.

   Dates are always shown in Asia/Ho_Chi_Minh, whatever zone the
   server sending the mail runs in (Cloud Run and Workers run in UTC).
   ============================================================ */

/** A bad template name, missing data or an unsafe URL. Names the field. */
export class EmailError extends Error {
  constructor(message) {
    super(`[@thichhoc-org/email] ${message}`);
    this.name = "EmailError";
  }
}

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Text → HTML text or attribute value. */
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);

/** Text with **strong** spans → plain text (the markers dropped). */
export const inlineText = (s) => String(s).replace(/\*\*(.+?)\*\*/g, "$1");

/** An absolute http(s) or mailto URL, or an EmailError naming `field`.
 *  A relative or javascript: link in a mail is always a bug. */
export function safeUrl(url, field) {
  let u;
  try {
    u = new URL(String(url));
  } catch {
    throw new EmailError(`${field}: "${url}" is not an absolute URL`);
  }
  if (!["https:", "http:", "mailto:"].includes(u.protocol)) {
    throw new EmailError(`${field}: only https, http and mailto links are allowed, got "${u.protocol}"`);
  }
  return u.href;
}

/** A required non-empty value, or an EmailError naming `field`. */
export function required(value, field) {
  if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
    throw new EmailError(`${field} is required`);
  }
  return value;
}

const VND = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

/** 1290000 → "1.290.000 ₫". Negative amounts (discounts) keep a real minus sign. */
export function formatVnd(amount, field = "amount") {
  if (typeof amount !== "number" || !Number.isFinite(amount)) throw new EmailError(`${field} must be a number of đồng`);
  return `${amount < 0 ? "−" : ""}${VND.format(Math.abs(Math.round(amount)))} ₫`;
}

const ZONE = "Asia/Ho_Chi_Minh";
const DATE_PARTS = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function toDate(value, field) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) throw new EmailError(`${field}: "${value}" is not a date`);
  return d;
}

/** A date in Vietnam time: "27/11/2026", or "14:05, 27/11/2026" with `time`. */
export function formatDate(value, { time = false, field = "date" } = {}) {
  const p = Object.fromEntries(DATE_PARTS.formatToParts(toDate(value, field)).map((x) => [x.type, x.value]));
  const day = `${p.day}/${p.month}/${p.year}`;
  return time ? `${p.hour}:${p.minute}, ${day}` : day;
}

/** 15 → "15 phút", 60 → "1 giờ", 1440 → "24 giờ", 90 → "90 phút". */
export function formatMinutes(minutes, field = "expiresInMinutes") {
  if (!Number.isInteger(minutes) || minutes <= 0) throw new EmailError(`${field} must be a positive whole number of minutes`);
  return minutes % 60 === 0 ? `${minutes / 60} giờ` : `${minutes} phút`;
}
