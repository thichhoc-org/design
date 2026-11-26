/* ============================================================
   shared.js — pieces several templates draw: the lockup, the
   company identity block, a QR code with its caption, a signature.
   ============================================================ */
import { lockupSvg, motifSvg } from "@thichhoc-org/brand";
import { tokens } from "@thichhoc-org/tokens";
import { formatPhone } from "../company.js";
import { qrSvg } from "../qr.js";
import { esc, text } from "../text.js";

/** The daisy lockup, sized by CSS (print.lockup). */
export const lockup = (className = "th-lockup") =>
  `<span class="${className}">${lockupSvg({ height: 34, title: "thichhoc.com" })}</span>`;

/** A URL as people read it: no scheme, no trailing slash. */
export const displayUrl = (url) => String(url).replace(/^https?:\/\//, "").replace(/\/$/, "");

/** A QR code linking `url`, with a caption and the URL spelled out under it (for those without a phone). */
export function qrBlock(url, caption, className = "th-qr") {
  if (!/^https?:\/\//.test(String(url))) throw new Error(`"${url}" must be a full http(s) URL to make a QR code`);
  return (
    `<a class="${className}" href="${esc(url)}">` +
    qrSvg(url, { title: `Mã QR: ${displayUrl(url)}` }) +
    `<span class="th-qr-caption">${text(caption)}</span>` +
    // Break the URL after a slash, never inside a word.
    `<span class="th-qr-url">${esc(displayUrl(url)).replace(/\//g, "/<wbr>")}</span>` +
    `</a>`
  );
}

/** An address that wraps only after a comma ("đường 30-4" never splits at its hyphen). */
export const address = (a) =>
  String(a)
    .split(/,\s*/)
    .map((part, i, all) => `<span class="th-nowrap">${text(part)}${i < all.length - 1 ? "," : ""}</span>`)
    .join(" ");

/** The company's identity lines: name, address, tax code, contact. */
export function companyBlock(c, { name = true, contact: withContact = true } = {}) {
  const contact = [c.phone && `ĐT: ${formatPhone(c.phone)}`, c.email && `Email: ${c.email}`, c.website && `Web: ${c.website}`]
    .filter(Boolean)
    .map(text)
    .join(" · ");
  return [
    name ? `<p class="th-co-name">${text(c.name)}</p>` : "",
    c.address ? `<p>${address(c.address)}</p>` : "",
    c.taxId ? `<p>Mã số thuế: ${text(c.taxId)}</p>` : "",
    withContact && contact ? `<p>${contact}</p>` : "",
  ].join("");
}

/** The brand letterhead band: lockup left, the company right, a rule below. */
export const letterheadBand = (c) =>
  `<header class="th-letterhead">${lockup()}<div class="th-letterhead-co">${companyBlock(c)}</div></header>`;

/**
 * A signature block: what the signer signs as (e.g. "TM. CÔNG TY"), their
 * title, room for the signature and seal, their name.
 */
export function signatureBlock({ onBehalf, title, name }, className = "th-sign") {
  return (
    `<div class="${className}">` +
    (onBehalf ? `<p class="th-sign-role">${text(onBehalf)}</p>` : "") +
    (title ? `<p class="th-sign-role">${text(title)}</p>` : "") +
    `<div class="th-sign-space" aria-hidden="true"></div>` +
    (name ? `<p class="th-sign-name">${text(name)}</p>` : "") +
    `</div>`
  );
}

/**
 * The daisy motif as a quiet ornament cropped by a corner of the page
 * (docs/brand.md: large, one step from the paper, cut by the edge). The crop
 * is done in the SVG's viewBox, so the ornament never overflows its box —
 * Chromium drops overflowing positioned SVG from a printed page.
 * `corner` is where it sits: "top-left" or "bottom-right".
 */
export function cornerMotif(corner) {
  const size = 400;
  const shown = 0.68 * size;
  const at = corner === "top-left" ? size - shown : 0;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${at} ${at} ${shown} ${shown}" aria-hidden="true">` +
    motifSvg(size, { color: tokens.color.light.rule, strokeWidth: 3 }) +
    `</svg>`
  );
}
