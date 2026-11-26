/* Types for @thichhoc-org/documents. See docs/publications/documents.md. */
import type { PrintOptions, PrintResult } from "@thichhoc-org/print";

export type TemplateName =
  | "worksheet"
  | "handout"
  | "formula-sheet"
  | "letterhead"
  | "official-letter"
  | "quotation"
  | "report"
  | "certificate";

/** A document: the front matter's fields plus the Markdown `body`. Each template reads its own fields. */
export interface DocumentSpec {
  template: TemplateName;
  title?: string;
  /** School subject on learning materials; the PDF's Subject. */
  subject?: string;
  keywords?: string[];
  lang?: string;
  /** Override the company facts (COMPANY) for this document. */
  company?: Partial<Company>;
  body?: string;
  [field: string]: unknown;
}

export interface Template {
  name: TemplateName;
  /** Vietnamese name, for listings. */
  label: string;
  family: "learning" | "company" | "certificate" | "official";
  /** Field → "string" | "number" | "boolean" | "array" | "object" (or "a|b"), or the allowed values. */
  fields: Record<string, string | readonly unknown[]>;
  required: string[];
}

export const TEMPLATES: Readonly<Record<TemplateName, Template>>;

export interface Company {
  name: string;
  shortName: string;
  abbreviation: string;
  taxId: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  representative: { name: string; title: string };
}
/** The operating company, as registered (from thichhoc.com's legal page). */
export const COMPANY: Readonly<Company>;
export function companyOf(spec: Partial<DocumentSpec>): Company;

/** A bad front matter or body: names the file and the field. */
export class SpecError extends Error {}

/** Split a document file into its front matter and Markdown `body`. */
export function parseDocument(text: string, filename?: string): DocumentSpec;

/** A document (file text or spec) → its HTML and the options for @thichhoc-org/print. No browser. */
export function composeDocument(
  input: string | DocumentSpec,
  options?: { where?: string; baseDir?: string },
): { html: string; options: PrintOptions; template: TemplateName };

export interface DocumentPrinter {
  render(input: string | DocumentSpec, options?: { where?: string; baseDir?: string; date?: Date }): Promise<PrintResult & { template: TemplateName }>;
  close(): Promise<void>;
}
/** Open Chromium once for several documents. */
export function openDocumentPrinter(): Promise<DocumentPrinter>;
/** One document → PDF. */
export function renderDocument(
  input: string | DocumentSpec,
  options?: { where?: string; baseDir?: string; date?: Date },
): Promise<PrintResult & { template: TemplateName }>;

/** A Markdown body with the answer-space directives ({{lines n}}, {{box n}}, {{grid n}}, {{blank}}, {{page-break}}). */
export function renderBody(markdown: string, options?: { where?: string }): string;
/** Split Markdown at headings of `level`. */
export function splitSections(markdown: string, level?: number): { intro: string; sections: { heading: string; body: string }[] };

/** A QR code as a standalone one-colour SVG. */
export function qrSvg(text: string, options?: { ecc?: "L" | "M" | "Q" | "H"; quiet?: number; title?: string; color?: string }): string;
/** Modules per side of the QR code for `text`. */
export function qrModules(text: string, options?: { ecc?: "L" | "M" | "Q" | "H" }): number;

/** 1250000 → "Một triệu hai trăm năm mươi nghìn đồng". */
export function amountInWords(amount: number, unit?: string): string;
/** "2026-01-05" → "ngày 05 tháng 01 năm 2026" (Nghị định 30/2020). */
export function longDate(date: string | Date): string;
/** "2026-11-26" → "26/11/2026". */
export function shortDate(date: string | Date): string;

/** The values Nghị định 30/2020, Phụ lục I prescribes (pt, mm). */
export const ND30: Readonly<Record<string, number | readonly number[]>>;

/** The Word templates in office/. */
export const OFFICE_FILES: readonly string[];
/** Build them: file name → .docx bytes, the same on every run. */
export function buildOfficeTemplates(): Promise<Record<string, Uint8Array>>;
