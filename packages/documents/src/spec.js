/* ============================================================
   spec.js — a document file: YAML front matter + a Markdown body.

     ---
     template: worksheet
     title: Phân số
     subject: Toán
     ---
     ## Tính
     …

   The front matter picks the template and fills its fields; the
   body is the document's text. Every template declares the fields
   it reads (templates/*.js), and an unknown or mistyped field fails
   loudly instead of silently vanishing from the page.
   ============================================================ */
import { parse } from "yaml";

export class SpecError extends Error {
  constructor(message) {
    super(message);
    this.name = "SpecError";
  }
}

/** Fields every template accepts. */
export const COMMON_FIELDS = {
  template: "string",
  title: "string",
  /** The school subject on learning materials ("Toán"); always the PDF's Subject. */
  subject: "string",
  keywords: "array",
  lang: "string",
  /** Override the company facts (src/company.js) for this document. */
  company: "object",
};

/** Split a document file into { ...frontMatter, body }. */
export function parseDocument(textValue, filename = "document.md") {
  const m = String(textValue).match(/^﻿?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/);
  if (!m) throw new SpecError(`${filename}: a document starts with YAML front matter between --- lines (template: …)`);
  let data;
  try {
    data = parse(m[1]) ?? {};
  } catch (e) {
    throw new SpecError(`${filename}: front matter is not valid YAML — ${e.message.split("\n")[0]}`);
  }
  if (typeof data !== "object" || Array.isArray(data)) throw new SpecError(`${filename}: front matter must be a mapping`);
  if ("body" in data) throw new SpecError(`${filename}: "body" is the Markdown after the front matter, not a field`);
  return { ...data, body: (m[2] ?? "").replace(/^\s*\n/, "").trimEnd() };
}

const typeOf = (v) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);

/**
 * Check a spec against a template's declared fields. `fields` maps a name to
 * "string" | "number" | "boolean" | "array" | "object" (or several joined
 * with "|", e.g. "string|array") or an array of allowed strings; `required` lists the fields that must be present.
 */
export function checkFields(spec, { name, fields, required = [] }, where = "document") {
  const all = { ...COMMON_FIELDS, ...fields, body: "string" };
  const err = (m) => {
    throw new SpecError(`${where}: ${m}`);
  };
  for (const [k, v] of Object.entries(spec)) {
    const want = all[k];
    if (!want) err(`template "${name}" has no field "${k}" (fields: ${Object.keys(all).filter((f) => f !== "body").join(", ")})`);
    if (Array.isArray(want)) {
      if (!want.includes(v)) err(`"${k}" must be one of ${want.join(", ")}`);
    } else {
      const types = want.split("|");
      const ok = types.some((t) => (t === "number" ? typeof v === "number" && Number.isFinite(v) : typeOf(v) === t));
      // YAML reads 15 as a number: accept a number where text is wanted.
      if (!ok && !(types.includes("string") && typeof v === "number")) {
        err(`"${k}" must be ${types.map((t) => (t === "array" || t === "object" ? `an ${t}` : `a ${t}`)).join(" or ")}`);
      }
    }
  }
  for (const k of required) {
    if (spec[k] == null || (typeof spec[k] === "string" && !spec[k].trim())) err(`template "${name}" needs "${k}"`);
  }
}
