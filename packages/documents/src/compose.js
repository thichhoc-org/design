/* ============================================================
   compose.js — a document spec → the HTML and the print options
   @thichhoc-org/print needs. Pure: no browser, so tests and the
   examples check run without Chromium.
   ============================================================ */
import { readFileSync } from "node:fs";
import { SpecError, checkFields, parseDocument } from "./spec.js";
import { TEMPLATES } from "./templates/index.js";
import { officialLetterCss } from "./templates/official-letter.js";

const BRAND_CSS = readFileSync(new URL("./styles/documents.css", import.meta.url), "utf8");

/**
 * Compose a document. `input` is the text of a document file (front matter +
 * Markdown) or an already parsed spec. Returns { html, options, template }
 * where `options` go straight to @thichhoc-org/print's print()/renderPdf().
 */
export function composeDocument(input, { where = "document", baseDir } = {}) {
  const spec = typeof input === "string" ? parseDocument(input, where) : { body: "", ...input };
  const template = TEMPLATES[spec.template];
  if (!template) {
    throw new SpecError(`${where}: "template" must be one of ${Object.keys(TEMPLATES).join(", ")}${spec.template ? ` (got "${spec.template}")` : ""}`);
  }
  checkFields(spec, template, where);
  let composed;
  try {
    composed = template.compose(spec, { where });
  } catch (e) {
    if (e instanceof SpecError) throw e;
    throw new SpecError(e.message.startsWith(where) ? e.message : `${where}: ${e.message}`);
  }
  const css = template.family === "official" ? officialLetterCss() : BRAND_CSS;
  const options = {
    format: "a4",
    lang: spec.lang ?? "vi",
    ...(spec.title && { title: spec.title }),
    ...(spec.subject && { subject: spec.subject }),
    ...(spec.keywords && { keywords: spec.keywords.map(String) }),
    ...composed.options,
    css,
    ...(baseDir && { baseDir }),
  };
  for (const k of Object.keys(options)) if (options[k] === undefined) delete options[k];
  return { html: composed.html, options, template: template.name };
}
