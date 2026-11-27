#!/usr/bin/env node
/* ============================================================
   build.mjs — generate every platform's tokens from ONE source.

     node scripts/build.mjs          write the outputs
     node scripts/build.mjs --check  write nothing; fail if any output on
                                     disk differs from what would be written

   Source:  src/tokens.json
   Outputs: dist/tokens.css      CSS custom properties (light, dark, auto)
            dist/theme.css       Tailwind 4 bridge (@theme inline)
            dist/index.js/.d.ts  the resolved values for JS/TS
            dist/tokens.json     the same, as plain JSON (scripts, renderers)
            dist/print.css       print custom properties (pages in mm, type in pt)
            ../../flutter/thichhoc_ui/lib/src/tokens.g.dart

   --check exists for CI: it catches an edit to tokens.json that was never
   regenerated, and a hand edit to a generated file.
   ============================================================ */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { contrast, greyContrast } from "./contrast.mjs";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = join(PKG, "..", "..");
const CHECK = process.argv.includes("--check");
const SRC = join(PKG, "src", "tokens.json");
const t = JSON.parse(readFileSync(SRC, "utf8"));

const SCHEMES = ["light", "dark"];
const entries = (group) => Object.entries(group ?? {}).filter(([k]) => !k.startsWith("$"));
const camel = (s) => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const rem = (px) => `${+(px / 16).toFixed(4)}rem`;
const HEX = /^#[0-9a-f]{6}$/;
// Every surface a focusable control sits on, and WCAG 1.4.11's minimum.
const FOCUS_SURFACES = ["paper", "paper-shade", "paper-card"];
const FOCUS_MIN = 3;

/* ============================================================
   Validate first: a bad value should fail here with a clear
   message, not surface later as a Dart compile error.
   ============================================================ */
{
  const errors = [];
  const need = (cond, msg) => cond || errors.push(msg);
  for (const [k, v] of entries(t.brand)) {
    need(HEX.test(v.value), `brand.${k}: "${v.value}" is not a lowercase #rrggbb`);
    need(v.why, `brand.${k}: missing "why"`);
  }
  for (const [k, v] of entries(t.color)) {
    for (const s of SCHEMES) need(HEX.test(v[s] ?? ""), `color.${k}.${s}: "${v[s]}" is not a lowercase #rrggbb`);
    need(v.why, `color.${k}: missing "why"`);
  }
  for (const [k, v] of entries(t.font)) {
    need(v.family && v.fallback && v.why, `font.${k}: needs family, fallback and why`);
  }
  for (const [k, v] of entries(t.text)) {
    need(t.font[v.font], `text.${k}: font "${v.font}" is not declared under "font"`);
    for (const f of ["size", "lineHeight", "weight", "tracking"]) {
      need(typeof v[f] === "number", `text.${k}.${f} must be a number`);
    }
    need(v.why, `text.${k}: missing "why"`);
  }
  for (const g of ["space", "size", "radius", "breakpoint", "email"]) {
    for (const [k, v] of entries(t[g])) {
      need(typeof v.value === "number", `${g}.${k}: value must be a number (px)`);
      need(v.why, `${g}.${k}: missing "why"`);
    }
  }
  // Focus ring: colours name a `color` key; the inner ring is the part that
  // must meet WCAG 1.4.11 (non-text contrast, 3:1) on every surface a
  // focusable control sits on, in every scheme. The halo is decoration.
  for (const k of ["inner", "halo"]) {
    const v = t.focus?.[k];
    need(v && t.color[v.color], `focus.${k}.color: "${v?.color}" is not a key of "color"`);
    need(v && typeof v.width === "number" && v.width > 0, `focus.${k}.width must be a positive number (px)`);
    need(v?.why, `focus.${k}: missing "why"`);
  }
  need(typeof t.focus?.offset?.value === "number" && t.focus.offset.value >= 0, "focus.offset.value must be a number ≥ 0 (px)");
  need(t.focus?.offset?.why, `focus.offset: missing "why"`);
  const inner = t.color[t.focus?.inner?.color];
  if (inner) {
    for (const bg of FOCUS_SURFACES) {
      for (const s of SCHEMES) {
        const r = contrast(inner[s], t.color[bg][s]);
        need(r >= FOCUS_MIN, `focus ${s}: inner ring ${t.focus.inner.color} on ${bg} is ${r.toFixed(2)}:1, needs ${FOCUS_MIN}:1`);
      }
    }
  }
  for (const [k, v] of entries(t.format)) {
    need(Number.isInteger(v.width) && Number.isInteger(v.height), `format.${k}: width/height must be integers`);
    need(Array.isArray(v.safe) && v.safe.length === 4, `format.${k}: safe must be [top, right, bottom, left]`);
  }
  // Contrast: every listed pair, in every scheme.
  for (const [fg, bg, min] of t.contrast.pairs) {
    if (!t.color[fg] || !t.color[bg]) {
      errors.push(`contrast pair [${fg}, ${bg}] names a colour that does not exist`);
      continue;
    }
    for (const s of SCHEMES) {
      const r = contrast(t.color[fg][s], t.color[bg][s]);
      need(r >= min, `contrast ${s}: ${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${min}:1`);
    }
  }
  // Density: each override names an existing size/space token, and no two
  // overrides share a short name (Dart exposes them as one flat class).
  for (const [mode, overrides] of entries(t.density)) {
    const seen = new Set();
    for (const [ref, v] of entries(overrides)) {
      const [g, k, extra] = ref.split(".");
      need(extra === undefined && (g === "size" || g === "space") && t[g]?.[k], `density.${mode}.${ref}: names no size.* or space.* token`);
      need(typeof v.value === "number", `density.${mode}.${ref}: value must be a number (px)`);
      need(v.why, `density.${mode}.${ref}: missing "why"`);
      need(!seen.has(k), `density.${mode}: two overrides are called "${k}"`);
      seen.add(k);
    }
  }
  // Print: explicit units, sizes on paper never below 9.5 pt, and every
  // contrast pair of the light scheme (paper is light) must survive a
  // black-and-white printer: re-checked after converting both colours to grey.
  const UNITS = { page: ["mm"], print: ["mm", "pt"] };
  for (const [k, v] of entries(t.page)) {
    need(UNITS.page.includes(v.unit), `page.${k}: unit must be one of ${UNITS.page.join(", ")}`);
    need(typeof v.width === "number" && typeof v.height === "number", `page.${k}: width/height must be numbers`);
    need(Array.isArray(v.margin) && v.margin.length === 4, `page.${k}: margin must be [top, outside, bottom, inside]`);
    need(v.why, `page.${k}: missing "why"`);
  }
  for (const [k, v] of entries(t.print)) {
    need(typeof v.value === "number", `print.${k}: value must be a number`);
    need(UNITS.print.includes(v.unit), `print.${k}: unit must be one of ${UNITS.print.join(", ")}`);
    need(v.why, `print.${k}: missing "why"`);
  }
  for (const [k, v] of entries(t["print-text"])) {
    need(t.font[v.font], `print-text.${k}: font "${v.font}" is not declared under "font"`);
    need(t.text[v.from], `print-text.${k}: from "${v.from}" is not a step of "text"`);
    for (const f of ["size", "lineHeight", "weight", "tracking"]) {
      need(typeof v[f] === "number", `print-text.${k}.${f} must be a number`);
    }
    need(v.size >= 9.5, `print-text.${k}: ${v.size} pt is below the 9.5 pt minimum on paper`);
    need(v.why, `print-text.${k}: missing "why"`);
  }
  for (const [fg, bg, min] of t.contrast.pairs) {
    if (!t.color[fg] || !t.color[bg]) continue;
    const r = greyContrast(t.color[fg].light, t.color[bg].light);
    need(r >= min, `contrast in grey (print): ${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${min}:1`);
  }
  if (errors.length) {
    console.error(`tokens.json is invalid:\n  - ${errors.join("\n  - ")}`);
    process.exit(1);
  }
}

/* ============================================================
   Resolved values — what JS, JSON and every renderer reads.
   ============================================================ */
const noWhy = ({ why, ...v }) => v;
const strip = (group, pick) => Object.fromEntries(entries(group).map(([k, v]) => [k, pick(v)]));
const resolved = {
  version: t.version,
  brand: strip(t.brand, (v) => v.value),
  color: Object.fromEntries(SCHEMES.map((s) => [s, strip(t.color, (v) => v[s])])),
  font: strip(t.font, ({ why, ...v }) => v),
  text: strip(t.text, ({ why, ...v }) => v),
  space: strip(t.space, (v) => v.value),
  size: strip(t.size, (v) => v.value),
  radius: strip(t.radius, (v) => v.value),
  elevation: strip(t.elevation, ({ why, ...v }) => v),
  focus: { inner: noWhy(t.focus.inner), halo: noWhy(t.focus.halo), offset: t.focus.offset.value },
  motion: strip(t.motion, ({ why, ...v }) => v.value ?? v.bezier),
  breakpoint: strip(t.breakpoint, (v) => v.value),
  format: strip(t.format, ({ why, ...v }) => v),
  email: strip(t.email, (v) => v.value),
  density: densityResolved(),
  page: strip(t.page, ({ why, ...v }) => v),
  print: strip(t.print, ({ why, ...v }) => v),
  printText: strip(t["print-text"], ({ why, ...v }) => v),
};

/** `{ compact: { size: { "control-md": 36 }, space: { inset: 12 } } }`. */
function densityResolved() {
  const out = {};
  for (const [mode, overrides] of entries(t.density)) {
    out[mode] = {};
    for (const [ref, v] of entries(overrides)) {
      const [g, k] = ref.split(".");
      (out[mode][g] ??= {})[k] = v.value;
    }
  }
  return out;
}

/** The CSS variable a size/space token is emitted as (see css()). */
const cssVarOf = (g, k) => (g === "space" ? `--space-${k}` : `--${k}`);

const BANNER = (c, close = "", cont = c) =>
  `${c} AUTO-GENERATED from packages/tokens/src/tokens.json by packages/tokens/scripts/build.mjs.\n` +
  `${cont} Do not edit by hand: change tokens.json and run \`pnpm tokens\`. Token set ${t.version}.${close}\n`;

/* ============================================================
   CSS. Light is the default. Dark is OPT-IN — data-theme="dark"
   forces it, data-theme="auto" follows the OS — so an app that was
   never designed for dark does not flip when the phone does.
   ============================================================ */
function css() {
  const colorVars = (s, ind) => entries(t.color).map(([k, v]) => `${ind}--${k}: ${v[s]};`).join("\n");
  const elev = (ind, none) => entries(t.elevation).map(([k, v]) => `${ind}--elev-${k}: ${none ? "none" : v.css};`).join("\n");
  const dark = (ind) => `${colorVars("dark", ind)}\n${elev(ind, true)}\n${ind}color-scheme: dark;`;
  const lines = [
    BANNER("/*", " */", "  ").trimEnd(),
    "",
    ":root {",
    "  color-scheme: light;",
    "",
    "  /* brand — the logo's own colours, for drawing the mark and large decorative areas */",
    ...entries(t.brand).map(([k, v]) => `  --brand-${k}: ${v.value};`),
    "",
    "  /* colour — light scheme */",
    colorVars("light", "  "),
    "",
    "  /* type faces. next/font apps: put the font's `variable` class on <html> and",
    "     name it --font-<role>-face, so these resolve to the hashed family. */",
    ...entries(t.font).map(([k, v]) => `  --face-${k}: var(--font-${k}-face, "${v.family}"), ${v.fallback};`),
    "",
    "  /* type scale: --t-<name> size, -lh line height, -w weight, -ls letter spacing */",
    ...entries(t.text).flatMap(([k, v]) => [
      `  --t-${k}: ${rem(v.size)};`,
      `  --t-${k}-lh: ${v.lineHeight};`,
      `  --t-${k}-w: ${v.weight};`,
      `  --t-${k}-ls: ${v.tracking}em;`,
      `  --t-${k}-face: var(--face-${v.font});`,
    ]),
    "",
    "  /* space */",
    ...entries(t.space).map(([k, v]) => `  --space-${k}: ${rem(v.value)};`),
    "",
    "  /* size */",
    ...entries(t.size).map(([k, v]) => `  --${k}: ${rem(v.value)};`),
    "",
    "  /* radius */",
    ...entries(t.radius).map(([k, v]) => `  --r-${k}: ${v.value >= 999 ? "9999px" : rem(v.value)};`),
    "",
    "  /* elevation */",
    elev("  ", false),
    "",
    "  /* focus ring: the inner ring (it carries the contrast) against the control,",
    "     the halo outside it: the inner ring is the outline, the halo a box-shadow",
    "     (--focus-shadow, spread --focus-spread from the control's edge). The",
    "     -inset variants draw the halo inside the edge, for rings that would be",
    "     clipped. */",
    `  --focus-inner: var(--${t.focus.inner.color});`,
    `  --focus-halo: var(--${t.focus.halo.color});`,
    `  --focus-inner-width: ${t.focus.inner.width}px;`,
    `  --focus-halo-width: ${t.focus.halo.width}px;`,
    `  --focus-offset: ${t.focus.offset.value}px;`,
    "  --focus-spread: calc(var(--focus-offset) + var(--focus-inner-width) + var(--focus-halo-width));",
    "  --focus-inset-spread: calc(var(--focus-inner-width) + var(--focus-halo-width));",
    "  --focus-shadow: 0 0 0 var(--focus-spread) var(--focus-halo);",
    "  --focus-shadow-inset: inset 0 0 0 var(--focus-inset-spread) var(--focus-halo);",
    "",
    "  /* motion */",
    ...entries(t.motion).map(([k, v]) =>
      v.bezier ? `  --${k.replace(/^ease-/, "easing-")}: cubic-bezier(${v.bezier.join(", ")});` : `  --${k}: ${v.value}ms;`,
    ),
    "}",
    "",
    ':root[data-theme="dark"] {',
    dark("  "),
    "}",
    "",
    "@media (prefers-color-scheme: dark) {",
    '  :root[data-theme="auto"] {',
    dark("    "),
    "  }",
    "}",
    "",
    "@media (prefers-reduced-motion: reduce) {",
    "  :root {",
    ...entries(t.motion).filter(([, v]) => !v.bezier).map(([k]) => `    --${k}: 0ms;`),
    "  }",
    "}",
    "",
    ...densityAndMotionScopes(),
  ];
  return lines.join("\n");
}

/* Density and forced reduced motion are attributes, not media queries, and
   work on <html> or on any element (a dense table inside a comfortable page). */
function densityAndMotionScopes() {
  const lines = [];
  for (const [mode, overrides] of entries(t.density)) {
    lines.push(`/* density: ${mode} — ThemeProvider density="${mode}" */`, `[data-density="${mode}"] {`);
    for (const [ref, v] of entries(overrides)) {
      const [g, k] = ref.split(".");
      lines.push(`  ${cssVarOf(g, k)}: ${rem(v.value)};`);
    }
    lines.push("}", "");
  }
  lines.push(
    '/* motion: ThemeProvider reducedMotion="reduce" forces what the media query does */',
    '[data-motion="reduce"] {',
    ...entries(t.motion).filter(([, v]) => !v.bezier).map(([k]) => `  --${k}: 0ms;`),
    "}",
    "",
  );
  return lines;
}

/* ============================================================
   Print. A separate stylesheet so screens never load it: page
   sizes and margins in mm, print production values, and the print
   type scale in pt (--pt-<name>, same suffixes as --t-<name>). It
   reads --face-* from tokens.css, so import that first. @page rules
   cannot read custom properties; @thichhoc-org/print writes them with
   literal values from the JS tokens.
   ============================================================ */
function printCss() {
  const u = (v, unit) => `${v}${unit}`;
  const lines = [
    BANNER("/*", " */", "  ").trimEnd(),
    "/* Import AFTER @thichhoc-org/tokens/tokens.css. */",
    "",
    ":root {",
    "  /* page — trimmed size and margins [top, outside, bottom, inside] */",
    ...entries(t.page).flatMap(([k, v]) => [
      `  --page-${k}-width: ${u(v.width, v.unit)};`,
      `  --page-${k}-height: ${u(v.height, v.unit)};`,
      `  --page-${k}-margin: ${v.margin.map((m) => u(m, v.unit)).join(" ")};`,
    ]),
    "",
    "  /* print production */",
    ...entries(t.print).map(([k, v]) => `  --print-${k}: ${u(v.value, v.unit)};`),
    "",
    "  /* print type scale: --pt-<name> size, -lh line height, -w weight, -ls letter spacing */",
    ...entries(t["print-text"]).flatMap(([k, v]) => [
      `  --pt-${k}: ${v.size}pt;`,
      `  --pt-${k}-lh: ${v.lineHeight};`,
      `  --pt-${k}-w: ${v.weight};`,
      `  --pt-${k}-ls: ${v.tracking}em;`,
      `  --pt-${k}-face: var(--face-${v.font});`,
    ]),
    "}",
    "",
  ];
  return lines.join("\n");
}

/* ============================================================
   Tailwind 4. Raw tokens use names outside Tailwind's namespaces
   (--face-*, --t-*, --r-*, --elev-*) so a mapping such as
   `--font-display: var(--face-display)` can never refer to itself.
   ============================================================ */
function theme() {
  const lines = [
    BANNER("/*", " */", "  ").trimEnd(),
    "/* Import AFTER tailwindcss and @thichhoc-org/tokens/tokens.css. */",
    "",
    "@theme inline {",
    ...entries(t.brand).map(([k]) => `  --color-brand-${k}: var(--brand-${k});`),
    ...entries(t.color).map(([k]) => `  --color-${k}: var(--${k});`),
    "  --color-focus-inner: var(--focus-inner);",
    "  --color-focus-halo: var(--focus-halo);",
    "",
    ...entries(t.font).map(([k]) => `  --font-${k}: var(--face-${k});`),
    "  --font-sans: var(--face-body);",
    "",
    ...entries(t.text).flatMap(([k]) => [
      `  --text-${k}: var(--t-${k});`,
      `  --text-${k}--line-height: var(--t-${k}-lh);`,
      `  --text-${k}--font-weight: var(--t-${k}-w);`,
      `  --text-${k}--letter-spacing: var(--t-${k}-ls);`,
    ]),
    "",
    "  --spacing: var(--space-unit);",
    ...entries(t.space).filter(([k]) => k !== "unit").map(([k]) => `  --spacing-${k}: var(--space-${k});`),
    ...entries(t.size).map(([k]) => `  --spacing-${k.replace(/-width$/, "")}: var(--${k});`),
    "",
    ...entries(t.radius).map(([k]) => `  --radius-${k}: var(--r-${k});`),
    ...entries(t.elevation).map(([k]) => `  --shadow-${k}: var(--elev-${k});`),
    ...entries(t.motion).filter(([, v]) => v.bezier).map(([k]) => `  --${k}: var(--${k.replace(/^ease-/, "easing-")});`),
    "}",
    "",
    "@theme {",
    ...entries(t.breakpoint).map(([k, v]) => `  --breakpoint-${k}: ${rem(v.value)};`),
    "}",
    "",
  ];
  return lines.join("\n");
}

/* ============================================================
   JS / TS / JSON
   ============================================================ */
const json = () => JSON.stringify(resolved, null, 2) + "\n";
const js = () => `${BANNER("//")}export const tokens = ${JSON.stringify(resolved, null, 2)};\nexport default tokens;\n`;
const dts = () =>
  `${BANNER("//")}export declare const tokens: ${JSON.stringify(resolved, null, 2)};\n` +
  "export default tokens;\n" +
  "export type Scheme = keyof typeof tokens.color;\n" +
  "export type ColorName = keyof typeof tokens.color.light;\n" +
  "export type TextStyleName = keyof typeof tokens.text;\n" +
  "export type FormatName = keyof typeof tokens.format;\n" +
  "export type PageName = keyof typeof tokens.page;\n" +
  "export type PrintTextStyleName = keyof typeof tokens.printText;\n";

/* ============================================================
   Dart. Values only, plus ThColors with copyWith/lerp (copyWith
   and lerp are mechanical, so they are generated too). Only
   package:flutter/widgets.dart is imported, so the file has no
   opinion on Material: assembling ThemeData (via material_ui) is the
   hand-written layer's job, lib/src/theme.dart.
   ============================================================ */
function dart() {
  const color = (hex) => `Color(0xFF${hex.slice(1).toUpperCase()})`;
  const dbl = (n) => (Number.isInteger(n) ? `${n}.0` : String(n));
  const cls = (name, doc, body) => [`/// ${doc}`, `abstract final class ${name} {`, ...body, "}", ""];
  const doc = (why) => `  /// ${why}`;
  const fields = entries(t.color).map(([k]) => camel(k));
  const scheme = (s) =>
    `  static const ${s} = ThColors(\n${entries(t.color).map(([k, v]) => `    ${camel(k)}: ${color(v[s])},`).join("\n")}\n  );`;
  const weight = (w) => `FontWeight.w${w}`;
  // "0 1px 2px rgb(20 48 46 / 0.06), …" → one BoxShadow per layer.
  const boxShadows = (css) => {
    const layer = /(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?(?:\s+(-?[\d.]+)(?:px)?)?\s+rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[/,]\s*([\d.]+))?\s*\)/g;
    const out = [...css.matchAll(layer)].map(([, x, y, blur, spread, r, g, b, a]) => {
      const hex = (n) => Number(n).toString(16).padStart(2, "0").toUpperCase();
      const argb = hex(Math.round(Number(a ?? 1) * 255)) + hex(r) + hex(g) + hex(b);
      const s = spread ? `, spreadRadius: ${dbl(Number(spread))}` : "";
      return `BoxShadow(color: Color(0x${argb}), offset: Offset(${dbl(Number(x))}, ${dbl(Number(y))}), blurRadius: ${dbl(Number(blur))}${s})`;
    });
    if (!out.length) throw new Error(`elevation: cannot parse css shadow "${css}"`);
    return out;
  };
  const L = [
    BANNER("//").trimEnd(),
    "// ignore_for_file: lines_longer_than_80_chars, constant_identifier_names",
    "",
    "import 'package:flutter/widgets.dart';",
    "",
    `/// Token set version.`,
    `const String thTokensVersion = '${t.version}';`,
    "",
    ...cls("ThBrand", "The daisy logo's own colours. Drawing the mark and large decorative areas only.", [
      ...entries(t.brand).flatMap(([k, v]) => [doc(v.why), `  static const ${camel(k)} = ${color(v.value)};`]),
    ]),
    "/// Semantic UI colours for one scheme. Plain values: lib/src/theme.dart wraps",
    "/// them in a ThemeExtension, read them with `context.th.colors`.",
    "@immutable",
    "class ThColors {",
    "  const ThColors({",
    ...fields.map((f) => `    required this.${f},`),
    "  });",
    "",
    ...entries(t.color).flatMap(([k, v]) => [doc(v.why), `  final Color ${camel(k)};`]),
    "",
    ...SCHEMES.map(scheme),
    "",
    "  ThColors copyWith({",
    ...fields.map((f) => `    Color? ${f},`),
    "  }) {",
    "    return ThColors(",
    ...fields.map((f) => `      ${f}: ${f} ?? this.${f},`),
    "    );",
    "  }",
    "",
    "  static ThColors lerp(ThColors a, ThColors b, double t) {",
    "    return ThColors(",
    ...fields.map((f) => `      ${f}: Color.lerp(a.${f}, b.${f}, t)!,`),
    "    );",
    "  }",
    "}",
    "",
    ...cls("ThFonts", "Font family names. The families are bundled in this package (see pubspec.yaml).", [
      "  /// Pass as `package:` when building a TextStyle outside ThTheme.",
      "  static const package = 'thichhoc_ui';",
      ...entries(t.font).flatMap(([k, v]) => [doc(v.why), `  static const ${camel(k)} = '${v.family}';`]),
    ]),
    "/// One step of the type scale. `tracking` is in em; multiply by size for letterSpacing.",
    "@immutable",
    "class ThTextSpec {",
    "  const ThTextSpec({required this.size, required this.lineHeight, required this.weight, required this.tracking, required this.family});",
    "  final double size;",
    "  final double lineHeight;",
    "  final FontWeight weight;",
    "  final double tracking;",
    "  final String family;",
    "",
    "  /// A TextStyle in [color], with the family resolved from this package.",
    "  TextStyle style({Color? color}) => TextStyle(",
    "        fontFamily: family,",
    "        package: ThFonts.package,",
    "        fontSize: size,",
    "        height: lineHeight,",
    "        fontWeight: weight,",
    "        letterSpacing: tracking * size,",
    "        color: color,",
    "      );",
    "}",
    "",
    ...cls("ThText", "The type scale.", [
      ...entries(t.text).flatMap(([k, v]) => [
        doc(v.why),
        `  static const ${camel(k)} = ThTextSpec(size: ${dbl(v.size)}, lineHeight: ${dbl(v.lineHeight)}, weight: ${weight(v.weight)}, tracking: ${dbl(v.tracking)}, family: ThFonts.${camel(v.font)});`,
      ]),
    ]),
    ...[
      ["ThSpace", "Spacing in logical pixels.", "space"],
      ["ThSize", "Fixed sizes in logical pixels.", "size"],
      ["ThRadius", "Corner radii in logical pixels.", "radius"],
      ["ThBreakpoint", "Viewport widths in logical pixels.", "breakpoint"],
    ].flatMap(([name, d, g]) =>
      cls(name, d, entries(t[g]).flatMap(([k, v]) => [doc(v.why), `  static const ${camel(k)} = ${dbl(v.value)};`])),
    ),
    ...cls("ThElevation", "Material elevation levels for the shadow tokens.", [
      ...entries(t.elevation).flatMap(([k, v]) => [doc(v.why), `  static const e${k} = ${dbl(v.level)};`]),
    ]),
    ...cls("ThShadow", "The elevation tokens' `css` shadows as BoxShadows, for widgets that draw their own surface. Light scheme only: dark uses borders and paper-card instead, so it gets none.", [
      ...entries(t.elevation).flatMap(([k, v]) => [doc(v.why), `  static const e${k} = <BoxShadow>[${boxShadows(v.css).join(", ")}];`]),
    ]),
    ...cls("ThFocus", "The keyboard focus ring: the [inner] ring against the control (it carries the contrast), the [halo] outside it.", [
      doc(t.focus.inner.why),
      `  static Color inner(ThColors c) => c.${camel(t.focus.inner.color)};`,
      `  static const innerWidth = ${dbl(t.focus.inner.width)};`,
      doc(t.focus.halo.why),
      `  static Color halo(ThColors c) => c.${camel(t.focus.halo.color)};`,
      `  static const haloWidth = ${dbl(t.focus.halo.width)};`,
      doc(t.focus.offset.why),
      `  static const offset = ${dbl(t.focus.offset.value)};`,
    ]),
    ...cls("ThMotion", "Durations and curves. Honour MediaQuery.disableAnimationsOf(context).", [
      ...entries(t.motion).flatMap(([k, v]) => [
        doc(v.why),
        v.bezier
          ? `  static const ${camel(k)} = Cubic(${v.bezier.map(dbl).join(", ")});`
          : `  static const ${camel(k)} = Duration(milliseconds: ${v.value});`,
      ]),
    ]),
    ...densityDart(),
    "/// A canvas for published artwork and the inset platform UI covers.",
    "@immutable",
    "class ThFormatSpec {",
    "  const ThFormatSpec({required this.size, required this.safe});",
    "  final Size size;",
    "  final EdgeInsets safe;",
    "}",
    "",
    ...cls("ThFormat", "Social and web artwork canvases.", [
      ...entries(t.format).flatMap(([k, v]) => [
        doc(v.why),
        `  static const ${camel(k)} = ThFormatSpec(size: Size(${dbl(v.width)}, ${dbl(v.height)}), safe: EdgeInsets.fromLTRB(${[v.safe[3], v.safe[0], v.safe[1], v.safe[2]].map(dbl).join(", ")}));`,
      ]),
    ]),
  ];
  return L.join("\n").replace(/\n+$/, "\n");
}

/* The tokens that change with density, as one value class with a constant
   per density. Comfortable reads the plain size/space tokens. */
function densityDart() {
  const dbl = (n) => (Number.isInteger(n) ? `${n}.0` : String(n));
  const modes = entries(t.density);
  const keys = [...new Map(modes.flatMap(([, o]) => entries(o).map(([ref]) => [ref.split(".")[1], ref.split(".")[0]]))).entries()];
  if (!keys.length) return [];
  const cls = { size: "ThSize", space: "ThSpace" };
  const inst = (name, doc, value) => [
    `  /// ${doc}`,
    `  static const ${name} = ThDensityValues(`,
    ...keys.map(([k, g]) => `    ${camel(k)}: ${value(k, g)},`),
    "  );",
  ];
  return [
    "/// The sizes that change with density (tokens.json `density`). Read the",
    "/// current ones with `context.th.sizes`; the plain ThSize / ThSpace",
    "/// constants are the comfortable values.",
    "@immutable",
    "class ThDensityValues {",
    `  const ThDensityValues({${keys.map(([k]) => `required this.${camel(k)}`).join(", ")}});`,
    "",
    ...keys.flatMap(([k, g]) => [`  /// ${t[g][k].why}`, `  final double ${camel(k)};`]),
    "",
    ...inst("comfortable", "The default density: the ThSize / ThSpace tokens.", (k, g) => `${cls[g]}.${camel(k)}`),
    ...modes.flatMap(([mode, o]) =>
      inst(camel(mode), `Density \`${mode}\`.`, (k, g) => {
        const v = o[`${g}.${k}`];
        return v ? dbl(v.value) : `${cls[g]}.${camel(k)}`;
      }),
    ),
    "}",
    "",
  ];
}

/* ============================================================
   Write or check.
   ============================================================ */
const outputs = [
  [join(PKG, "dist", "tokens.css"), css()],
  [join(PKG, "dist", "theme.css"), theme()],
  [join(PKG, "dist", "index.js"), js()],
  [join(PKG, "dist", "index.d.ts"), dts()],
  [join(PKG, "dist", "tokens.json"), json()],
  [join(PKG, "dist", "print.css"), printCss()],
  [join(REPO, "flutter", "thichhoc_ui", "lib", "src", "tokens.g.dart"), dart()],
];

let drift = 0;
for (const [file, content] of outputs) {
  const rel = relative(REPO, file);
  if (CHECK) {
    const onDisk = existsSync(file) ? readFileSync(file, "utf8") : null;
    if (onDisk !== content) {
      drift++;
      console.error(`drift: ${rel} is not what tokens.json generates`);
    }
  } else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    console.log(`wrote ${rel}`);
  }
}
if (drift) {
  console.error("\nRun `pnpm tokens` and commit the result. Never edit generated files by hand.");
  process.exit(1);
}
if (CHECK) console.log("tokens: outputs match tokens.json");
