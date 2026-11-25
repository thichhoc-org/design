/* ============================================================
   util.js — small helpers shared by every SVG builder.

   Everything in src/ is a pure string function: no Node, no DOM, no
   randomness, no module state. The same call returns the same bytes on
   the server, in the browser and in the asset generator, which is what
   lets a React component render the mark during SSR and hydrate it
   without a mismatch, and lets `pnpm check` compare committed files
   byte for byte.
   ============================================================ */

/** A number as it goes into an attribute: at most 3 decimals, no float noise. */
export const num = (x) => {
  const r = Math.round(x * 1000) / 1000;
  return Object.is(r, -0) ? 0 : r;
};

/* Ids inside <defs> are document-global once an SVG is inlined into HTML:
   `url(#shadow)` resolves to the FIRST element with that id in the page. Two
   marks drawn at different sizes would then share one shadow filter, and the
   second would be clipped by the first one's squircle. So every id carries a
   suffix.

   The default suffix is a hash of the call's own parameters — deterministic
   (SSR-safe, byte-stable on disk) and different for every drawing that differs.
   Two IDENTICAL calls produce identical ids, which is harmless: they point at
   identical definitions. Pass `idSuffix` (e.g. React's useId()) to force a
   fresh set, for instance when the first copy may sit inside display:none. */
export function suffixFor(kind, params, idSuffix) {
  if (idSuffix != null && idSuffix !== "") return String(idSuffix).replace(/[^A-Za-z0-9_-]/g, "");
  const s = `${kind}|${JSON.stringify(params)}`;
  // FNV-1a, 32 bit.
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

const escapeXml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

/** The opening <svg> tag. With a `title` the drawing is announced as an image
 *  with that name; without one it carries no accessibility attributes, so the
 *  host decides (the committed asset files have none). */
export function svgOpen(width, height, { viewBox, title } = {}) {
  const vb = viewBox ?? `0 0 ${num(width)} ${num(height)}`;
  const a11y = title ? ` role="img" aria-label="${escapeXml(title)}"` : "";
  const t = title ? `<title>${escapeXml(title)}</title>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${num(width)}" height="${num(height)}"${a11y}>${t}`;
}

export function assertSize(name, value) {
  if (!(typeof value === "number" && Number.isFinite(value) && value > 0)) {
    throw new TypeError(`[@thichhoc-org/brand] ${name} must be a positive number, got ${value}`);
  }
}
