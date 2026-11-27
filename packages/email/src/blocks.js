/* ============================================================
   blocks.js — what an email is made of. A message is a list of
   plain objects; html.js and text.js each walk the same list, so
   the HTML part and the plain-text part never say different things.

   Text fields accept **strong** spans. Everything is escaped.
   ============================================================ */
import { EmailError, required, safeUrl } from "./format.js";

export const TONES = ["info", "success", "warning", "danger"];

/** The email's one headline, at the top of the card. */
export const heading = (text) => ({ type: "heading", text });
/** A paragraph of body text. */
export const paragraph = (text) => ({ type: "paragraph", text });
/** The call to action. One per email, two at most. */
export const button = (label, url) => ({ type: "button", label, url });
/** A one-time code, large and monospaced, easy to read off and type. */
export const code = (value, caption) => ({ type: "code", code: value, caption });
/** Numbered steps (`ordered`, the default) or bullet points. */
export const list = (items, { ordered = true } = {}) => ({ type: "list", items, ordered });
/** A tinted box: info (accent), success, warning, danger. */
export const callout = (text, tone = "info") => ({ type: "callout", text, tone });
/** Label–value rows: an order summary, the device that signed in. */
export const details = (rows) => ({ type: "details", rows });
/** Priced lines and a total: a receipt. Amounts are formatted strings. */
export const lines = (items, total) => ({ type: "lines", items, total });
/** A hairline between two parts of the card. */
export const divider = () => ({ type: "divider" });
/** Small secondary text: "Nếu bạn không yêu cầu…". */
export const note = (text) => ({ type: "note", text });
/** A URL written out in full, for when the button does not work. */
export const link = (label, url) => ({ type: "link", label, url });

/** Checks one block and returns it with its URLs normalised. */
export function checkBlock(b, where) {
  const at = (f) => `${where}.${f}`;
  switch (b?.type) {
    case "heading":
    case "paragraph":
    case "note":
      required(b.text, at("text"));
      return b;
    case "button":
      required(b.label, at("label"));
      return { ...b, url: safeUrl(required(b.url, at("url")), at("url")) };
    case "link":
      return { ...b, url: safeUrl(required(b.url, at("url")), at("url")) };
    case "code":
      required(b.code, at("code"));
      return b;
    case "callout":
      required(b.text, at("text"));
      if (!TONES.includes(b.tone)) throw new EmailError(`${at("tone")} must be one of ${TONES.join(", ")}`);
      return b;
    case "details":
      if (!Array.isArray(b.rows) || b.rows.length === 0) throw new EmailError(`${at("rows")} must be a non-empty list of [label, value]`);
      b.rows.forEach(([label, value], i) => {
        required(label, at(`rows[${i}][0]`));
        required(value, at(`rows[${i}][1]`));
      });
      return b;
    case "lines":
      if (!Array.isArray(b.items) || b.items.length === 0) throw new EmailError(`${at("items")} must be a non-empty list`);
      b.items.forEach((it, i) => {
        required(it?.label, at(`items[${i}].label`));
        required(it?.value, at(`items[${i}].value`));
      });
      if (b.total) {
        required(b.total.label, at("total.label"));
        required(b.total.value, at("total.value"));
      }
      return b;
    case "list":
      if (!Array.isArray(b.items) || b.items.length === 0) throw new EmailError(`${at("items")} must be a non-empty list`);
      b.items.forEach((it, i) => required(it, at(`items[${i}]`)));
      return b;
    case "divider":
      return b;
    default:
      throw new EmailError(`${where}: unknown block type "${b?.type}"`);
  }
}
