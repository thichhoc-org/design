/* ============================================================
   text.js — a checked message → the plain-text part.

   Sent alongside the HTML (multipart/alternative): spam filters
   score a mail without one, and some people read mail as text.
   Same blocks, same words; links are written out in full.
   ============================================================ */
import { inlineText } from "./format.js";

const RULE = "—".repeat(24);

const BLOCKS = {
  heading: (b) => inlineText(b.text).toUpperCase(),
  paragraph: (b) => inlineText(b.text),
  note: (b) => inlineText(b.text),
  link: (b) => (b.label ? `${inlineText(b.label)}\n${b.url}` : b.url),
  button: (b) => `${inlineText(b.label)}:\n${b.url}`,
  code: (b) => `    ${b.code}${b.caption ? `\n${inlineText(b.caption)}` : ""}`,
  callout: (b) => inlineText(b.text),
  list: (b) => b.items.map((it, i) => `${b.ordered ? `${i + 1}.` : "-"} ${inlineText(it)}`).join("\n"),
  details: (b) => b.rows.map(([label, value]) => `${inlineText(label)}: ${inlineText(value)}`).join("\n"),
  lines: (b) =>
    [
      ...b.items.map((it) => `${inlineText(it.label)}: ${inlineText(it.value)}${it.note ? `\n  ${inlineText(it.note)}` : ""}`),
      ...(b.total ? [`${inlineText(b.total.label)}: ${inlineText(b.total.value)}`] : []),
    ].join("\n"),
  divider: () => RULE,
};

/** A checked message (see index.js) → plain text, lines joined with \n. */
export function renderText(message, brand) {
  const c = brand.company;
  const foot = [
    message.reason && inlineText(message.reason),
    `${c.shortName} · ${c.address}`,
    `${brand.siteUrl} · ${c.email}`,
    message.unsubscribeUrl && `Hủy đăng ký nhận thư: ${message.unsubscribeUrl}`,
  ].filter(Boolean);
  return [c.website, "", ...message.blocks.flatMap((b) => [BLOCKS[b.type](b), ""]), RULE, ...foot].join("\n") + "\n";
}
