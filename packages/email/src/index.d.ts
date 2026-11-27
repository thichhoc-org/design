/* Types for @thichhoc-org/email. See docs/email.md. */
import type { Company } from "@thichhoc-org/brand";

/* ---- Blocks ---------------------------------------------------------
   Text fields accept **strong** spans and \n line breaks; all text is
   escaped. URLs must be absolute https, http or mailto. */
export type Tone = "info" | "success" | "warning" | "danger";
export type Block =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "note"; text: string }
  | { type: "button"; label: string; url: string }
  | { type: "link"; label?: string; url: string }
  | { type: "code"; code: string; caption?: string }
  | { type: "callout"; text: string; tone: Tone }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "details"; rows: [label: string, value: string][] }
  | { type: "lines"; items: { label: string; value: string; note?: string }[]; total?: { label: string; value: string } }
  | { type: "divider" };

export const TONES: Tone[];
export function heading(text: string): Block;
export function paragraph(text: string): Block;
export function note(text: string): Block;
export function button(label: string, url: string): Block;
export function link(label: string | undefined, url: string): Block;
export function code(value: string, caption?: string): Block;
export function callout(text: string, tone?: Tone): Block;
export function list(items: string[], options?: { ordered?: boolean }): Block;
export function details(rows: [string, string][]): Block;
export function lines(items: { label: string; value: string; note?: string }[], total?: { label: string; value: string }): Block;
export function divider(): Block;

/** A mail an app builds itself (composeEmail). */
export interface Message {
  subject: string;
  /** The grey line after the subject in the inbox list. */
  preheader?: string;
  /** Why the reader got this mail, at the top of the footer. */
  reason?: string;
  /** Set for every mail a reader can opt out of: adds the footer link and the
   *  List-Unsubscribe headers (the URL must accept a one-click POST). */
  unsubscribeUrl?: string;
  /** `false`, `null` and `undefined` entries are dropped (`cond && block`). */
  blocks: (Block | false | null | undefined | "" | 0)[];
}

export interface EmailOptions {
  /** Absolute URL of @thichhoc-org/brand assets/png/lockup-email-light.png, hosted by the app. */
  logoUrl: string;
  /** Absolute URL of lockup-email-dark.png; shown by clients in dark mode. */
  logoDarkUrl?: string;
  /** Where the logo links. Default https://thichhoc.com. */
  siteUrl?: string;
  /** Override the footer's company facts (default: COMPANY from @thichhoc-org/brand). */
  company?: Partial<Company>;
}

export interface Email {
  subject: string;
  preheader?: string;
  /** The HTML part: a complete document, styles inline. */
  html: string;
  /** The plain-text part (multipart/alternative). Always send both. */
  text: string;
  /** Extra headers to send: List-Unsubscribe when the mail has an unsubscribe URL. */
  headers: Record<string, string>;
}

/* ---- Templates ------------------------------------------------------ */
/** A date as a Date or anything `new Date()` reads (ISO 8601). Shown in Vietnam time. */
export type DateInput = Date | string | number;
/** Where a request came from; every field optional except where a template says. */
export interface Origin {
  at?: DateInput;
  device?: string;
  location?: string;
  ip?: string;
}
export type SecurityEvent = "password-changed" | "email-changed" | "new-login";

export interface TemplateData {
  "verify-email": { name?: string; email: string; url: string; code?: string; expiresInMinutes?: number };
  "login-code": Origin & { name?: string; code: string; expiresInMinutes?: number };
  "reset-password": Origin & { name?: string; url: string; expiresInMinutes?: number };
  welcome: { name?: string; email?: string; url: string; steps?: string[] };
  "security-alert": Origin & { event: SecurityEvent; at: DateInput; name?: string; url: string; newEmail?: string };
  invitation: { inviterName: string; groupName: string; url: string; name?: string; role?: string; message?: string; expiresAt?: DateInput };
  receipt: {
    orderId: string;
    paidAt: DateInput;
    method: string;
    /** Amounts in đồng. */
    items: { name: string; detail?: string; amount: number }[];
    /** Discounts (negative) and fees, listed after the items. */
    adjustments?: { name: string; detail?: string; amount: number }[];
    /** Default: the sum of items and adjustments. */
    total?: number;
    name?: string;
    url?: string;
  };
  "payment-failed": { planName: string; amount: number; url: string; name?: string; reason?: string; orderId?: string };
  "subscription-expiring": { planName: string; expiresAt: DateInput; url: string; name?: string; autoRenew?: boolean; price?: number };
  notice: {
    title: string;
    paragraphs: string[];
    subject?: string;
    preheader?: string;
    name?: string;
    cta?: { label: string; url: string };
    footnote?: string;
    reason?: string;
    unsubscribeUrl?: string;
  };
}
export type TemplateName = keyof TemplateData;

/** Every template, with a one-line Vietnamese description. */
export const TEMPLATES: Readonly<Record<TemplateName, { readonly description: string }>>;
export const SECURITY_EVENTS: SecurityEvent[];

/** One of TEMPLATES with the app's data → the mail to send. */
export function renderEmail<T extends TemplateName>(name: T, data: TemplateData[T], options: EmailOptions): Email;
/** A mail built from blocks → the mail to send. */
export function composeEmail(message: Message, options: EmailOptions): Email;

/** Text colour on surface pairs the HTML uses; each is in tokens.contrast.pairs. */
export const PAIRS: [string, string][];

/** A bad template name, missing data or an unsafe URL. Names the field. */
export class EmailError extends Error {}
export function escapeHtml(text: string): string;
/** 1290000 → "1.290.000 ₫". */
export function formatVnd(amount: number, field?: string): string;
/** "27/11/2026", or "14:05, 27/11/2026" with `time`, in Vietnam time. */
export function formatDate(value: DateInput, options?: { time?: boolean; field?: string }): string;
/** 15 → "15 phút", 60 → "1 giờ". */
export function formatMinutes(minutes: number, field?: string): string;
