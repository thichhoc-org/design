/* @thichhoc-org/email — transactional and announcement emails on the design
   tokens: HTML that survives Gmail, Outlook and Apple Mail, plus the
   plain-text part, from one list of blocks. Pure functions: no Node API,
   no DOM, so it runs in a Cloud Function, a Worker or a Next.js route. */
import { COMPANY } from "@thichhoc-org/brand";
import { checkBlock } from "./blocks.js";
import { EmailError, inlineText, required, safeUrl } from "./format.js";
import { renderHtml } from "./html.js";
import { TEMPLATES } from "./templates.js";
import { renderText } from "./text.js";

export * from "./blocks.js";
export { EmailError, escapeHtml, formatDate, formatMinutes, formatVnd } from "./format.js";
export { PAIRS } from "./html.js";
export { SECURITY_EVENTS, TEMPLATES } from "./templates.js";

/** The sender's identity, checked once per call. */
function brandOf(options = {}) {
  const company = { ...COMPANY, ...(options.company ?? {}) };
  return {
    logoUrl: safeUrl(required(options.logoUrl, "options.logoUrl"), "options.logoUrl"),
    logoDarkUrl: options.logoDarkUrl ? safeUrl(options.logoDarkUrl, "options.logoDarkUrl") : undefined,
    siteUrl: safeUrl(options.siteUrl ?? `https://${company.website}`, "options.siteUrl"),
    company,
  };
}

/** Any message built from blocks → { subject, preheader, html, text, headers }. */
export function composeEmail(message, options) {
  const brand = brandOf(options);
  if (!Array.isArray(message?.blocks)) throw new EmailError("blocks must be a list");
  const checked = {
    subject: inlineText(required(message.subject, "subject")),
    preheader: message.preheader ? inlineText(message.preheader) : undefined,
    reason: message.reason,
    unsubscribeUrl: message.unsubscribeUrl ? safeUrl(message.unsubscribeUrl, "unsubscribeUrl") : undefined,
    // `cond && block` leaves false/undefined in the list: drop them.
    blocks: message.blocks.filter(Boolean).map((b, i) => checkBlock(b, `blocks[${i}]`)),
  };
  if (checked.blocks.length === 0) throw new EmailError("blocks must not be empty");
  const headers = checked.unsubscribeUrl
    ? { "List-Unsubscribe": `<${checked.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }
    : {};
  return {
    subject: checked.subject,
    preheader: checked.preheader,
    html: renderHtml(checked, brand),
    text: renderText(checked, brand),
    headers,
  };
}

/** One of TEMPLATES with the app's data → { subject, preheader, html, text, headers }. */
export function renderEmail(name, data, options) {
  const t = Object.hasOwn(TEMPLATES, name) ? TEMPLATES[name] : undefined;
  if (!t) throw new EmailError(`unknown template "${name}"; one of ${Object.keys(TEMPLATES).join(", ")}`);
  const brand = brandOf(options);
  return composeEmail(t.build(data ?? {}, brand), options);
}
