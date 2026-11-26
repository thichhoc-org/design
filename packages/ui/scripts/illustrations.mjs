#!/usr/bin/env node
/* ============================================================
   illustrations.mjs — the Result and EmptyState illustrations, drawn once
   for web and Flutter.

     node scripts/illustrations.mjs          write the outputs
     node scripts/illustrations.mjs --check  write nothing; fail on drift

   Each drawing is plain SVG in palette tokens, so it follows the colour
   scheme, and reads in greyscale: every status has its own shape (check,
   "i", triangle, cross, padlock, magnifier, server), drawn in the strong tone
   on the soft tone; so does every EmptyState drawing (open box, stacked
   cards under a lens, envelope, struck-out cloud). The daisy is never drawn
   here: it comes from @thichhoc-org/brand, unrecoloured.

   Outputs (generated, never edited by hand):
     ../../flutter/thichhoc_ui/assets/illustrations/result_<status>.svg
         standalone SVG files in the light palette; ThResult maps each light
         token colour to the current scheme's (flutter_svg ColorMapper)
     ../../flutter/thichhoc_ui/assets/illustrations/empty_<name>.svg
         the EmptyState drawings, the same way (ThEmptyState)
     src/illustrations.g.ts
         the same drawings with every colour as var(--token), for inline use
   ============================================================ */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { daisySvg } from "@thichhoc-org/brand";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = join(PKG, "..", "..");
const CHECK = process.argv.includes("--check");
const tokens = JSON.parse(readFileSync(fileURLToPath(import.meta.resolve("@thichhoc-org/tokens/tokens.json")), "utf8"));

/** The palette tokens a drawing may use. Their light values must be unique so Flutter can map them back. */
const PALETTE = [
  "paper-shade",
  "paper-card",
  "ink-soft",
  "accent",
  "accent-soft",
  "leaf",
  "pollen",
  "rule",
  "rule-strong",
  "success",
  "success-soft",
  "warning",
  "warning-soft",
  "danger",
  "danger-soft",
];
const light = Object.fromEntries(PALETTE.map((name) => [name, tokens.color.light[name].toLowerCase()]));
{
  const seen = new Map();
  for (const [name, hex] of Object.entries(light)) {
    if (seen.has(hex)) throw new Error(`illustrations: ${name} and ${seen.get(hex)} share ${hex} in light; Flutter cannot tell them apart`);
    seen.set(hex, name);
  }
}

/** A colour placeholder, resolved per target. */
const c = (name) => {
  if (!PALETTE.includes(name)) throw new Error(`illustrations: ${name} is not in PALETTE`);
  return `{{${name}}}`;
};

const W = 200;
const H = 160;

// ---- shared pieces ----------------------------------------------------------

const ground = `<ellipse cx="100" cy="146" rx="64" ry="6" fill="${c("paper-shade")}"/>`;
const disc = (soft) => `<circle cx="100" cy="78" r="62" fill="${c(soft)}"/>`;
const card = ({ dashed = false } = {}) =>
  `<rect x="62" y="30" width="76" height="100" rx="10" fill="${c("paper-card")}" stroke="${c("rule-strong")}" stroke-width="2"${
    dashed ? ` stroke-dasharray="6 6"` : ""
  }/>`;
const lines = [
  [74, 46, 40],
  [74, 60, 52],
  [74, 74, 30],
]
  .map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="6" rx="3" fill="${c("rule")}"/>`)
  .join("");
const badge = (tone) => `<circle cx="134" cy="112" r="24" fill="${c(tone)}" stroke="${c("paper-card")}" stroke-width="4"/>`;
const glyph = (d, width = 6) =>
  `<path d="${d}" fill="none" stroke="${c("paper-card")}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (cx, cy, r, color = "paper-card") => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c(color)}"/>`;

/** The daisy from @thichhoc-org/brand on its leaf disc, centred at (cx, cy). */
function daisy(cx, cy, size, id) {
  const svg = daisySvg(size, { shadow: false, idSuffix: id });
  const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  return `${dot(cx, cy, size * 0.62, "leaf")}<g transform="translate(${cx - size / 2} ${cy - size / 2})">${inner}</g>`;
}

// ---- the drawings -----------------------------------------------------------

/** status → SVG body. Status names are the contract's (docs/components/result.md). */
const DRAWINGS = {
  success: () =>
    ground +
    disc("success-soft") +
    card() +
    lines +
    badge("success") +
    glyph("M123 112 l8 8 l15 -15") +
    daisy(64, 34, 30, "result-success") +
    dot(160, 52, 4, "pollen") +
    dot(150, 36, 2.5, "pollen"),
  info: () => ground + disc("accent-soft") + card() + lines + badge("accent") + dot(134, 101, 3.5) + glyph("M134 110 v12"),
  warning: () =>
    ground +
    disc("warning-soft") +
    card() +
    lines +
    `<path d="M134 86 L159 130 H109 Z" fill="${c("warning")}" stroke="${c("warning")}" stroke-width="6" stroke-linejoin="round"/>` +
    glyph("M134 101 v13") +
    dot(134, 123, 3.5),
  error: () => ground + disc("danger-soft") + card() + lines + badge("danger") + glyph("M126 104 l16 16 M142 104 l-16 16"),
  forbidden: () =>
    ground +
    disc("accent-soft") +
    card() +
    lines +
    `<path d="M122 106 v-8 a12 12 0 0 1 24 0 v8" fill="none" stroke="${c("accent")}" stroke-width="6" stroke-linecap="round"/>` +
    `<rect x="112" y="104" width="44" height="34" rx="7" fill="${c("accent")}" stroke="${c("paper-card")}" stroke-width="3"/>` +
    dot(134, 118, 4) +
    `<rect x="132" y="119" width="4" height="10" rx="2" fill="${c("paper-card")}"/>`,
  notFound: () =>
    ground +
    disc("accent-soft") +
    card({ dashed: true }) +
    `<path d="M143 115 l16 16" fill="none" stroke="${c("ink-soft")}" stroke-width="9" stroke-linecap="round"/>` +
    `<circle cx="128" cy="100" r="20" fill="${c("paper-card")}" stroke="${c("ink-soft")}" stroke-width="6"/>` +
    `<rect x="118" y="97" width="20" height="6" rx="3" fill="${c("rule")}"/>`,
  serverError: () => {
    const unit = (y) =>
      `<rect x="56" y="${y}" width="88" height="38" rx="8" fill="${c("paper-card")}" stroke="${c("rule-strong")}" stroke-width="2"/>` +
      `<rect x="68" y="${y + 16}" width="36" height="6" rx="3" fill="${c("rule")}"/>` +
      dot(120, y + 19, 3.5, "rule-strong") +
      dot(130, y + 19, 3.5, "rule-strong");
    return (
      ground +
      disc("danger-soft") +
      unit(36) +
      unit(82) +
      badge("danger") +
      `<path d="M137 99 L126 116 H135 L131 127 L143 109 H134 Z" fill="${c("paper-card")}" stroke="${c("paper-card")}" stroke-width="2" stroke-linejoin="round"/>`
    );
  },
};

/** EmptyState drawing → SVG body. Names are the contract's (docs/components/empty-state.md). */
const EMPTY_DRAWINGS = {
  /** Nothing here yet: an open box with the daisy in it. */
  empty: () =>
    ground +
    disc("accent-soft") +
    `<path d="M56 78 L100 62 L90 40 L46 56 Z M144 78 L100 62 L110 40 L154 56 Z" fill="${c("paper-card")}" stroke="${c("rule-strong")}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M56 78 L100 62 L144 78 L100 94 Z" fill="${c("rule")}"/>` +
    daisy(100, 72, 30, "empty-empty") +
    `<path d="M56 78 L100 94 L100 138 L56 122 Z" fill="${c("paper-card")}" stroke="${c("rule-strong")}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M144 78 L100 94 L100 138 L144 122 Z" fill="${c("paper-shade")}" stroke="${c("rule-strong")}" stroke-width="2" stroke-linejoin="round"/>` +
    dot(160, 44, 4, "pollen") +
    dot(40, 40, 2.5, "pollen"),
  /** No search results: two cards under a lens with a dash in it. */
  search: () =>
    ground +
    disc("accent-soft") +
    `<rect x="50" y="40" width="70" height="88" rx="10" fill="${c("paper-shade")}" stroke="${c("rule-strong")}" stroke-width="2" transform="rotate(-8 85 84)"/>` +
    `<rect x="66" y="34" width="70" height="92" rx="10" fill="${c("paper-card")}" stroke="${c("rule-strong")}" stroke-width="2"/>` +
    `<rect x="78" y="50" width="34" height="6" rx="3" fill="${c("rule")}"/><rect x="78" y="64" width="46" height="6" rx="3" fill="${c("rule")}"/>` +
    `<path d="M142 114 l18 18" fill="none" stroke="${c("ink-soft")}" stroke-width="9" stroke-linecap="round"/>` +
    `<circle cx="126" cy="98" r="22" fill="${c("paper-card")}" stroke="${c("ink-soft")}" stroke-width="6"/>` +
    `<path d="M116 98 h20" fill="none" stroke="${c("rule-strong")}" stroke-width="5" stroke-linecap="round"/>`,
  /** No messages or notifications: an empty envelope, open. */
  inbox: () =>
    ground +
    disc("accent-soft") +
    `<path d="M50 66 L100 30 L150 66 Z" fill="${c("paper-shade")}" stroke="${c("rule-strong")}" stroke-width="2" stroke-linejoin="round"/>` +
    `<rect x="50" y="64" width="100" height="68" rx="8" fill="${c("paper-card")}" stroke="${c("rule-strong")}" stroke-width="2"/>` +
    `<path d="M53 68 L100 102 L147 68" fill="none" stroke="${c("rule-strong")}" stroke-width="2" stroke-linejoin="round"/>` +
    dot(160, 40, 4, "pollen") +
    dot(170, 56, 2.5, "pollen") +
    dot(38, 50, 3, "pollen"),
  /** No connection: a cloud, struck out. */
  offline: () =>
    ground +
    disc("warning-soft") +
    `<path d="M62 116 A20 20 0 0 1 66 78 A30 30 0 0 1 122 68 A26 26 0 0 1 140 116 Z" fill="${c("paper-card")}" stroke="${c("rule-strong")}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M58 44 L146 132" fill="none" stroke="${c("paper-card")}" stroke-width="14" stroke-linecap="round"/>` +
    `<path d="M58 44 L146 132" fill="none" stroke="${c("ink-soft")}" stroke-width="6" stroke-linecap="round"/>`,
};

const STATUSES = Object.keys(DRAWINGS);
const EMPTIES = Object.keys(EMPTY_DRAWINGS);
const snake = (s) => s.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);

const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;
const resolve = (svg, colour) => svg.replace(/\{\{([a-z-]+)\}\}/g, (_, name) => colour(name));

// ---- outputs ----------------------------------------------------------------

const outputs = new Map();
const flutterDir = join(REPO, "flutter", "thichhoc_ui", "assets", "illustrations");
for (const status of STATUSES) {
  const svg = wrap(DRAWINGS[status]());
  outputs.set(join(flutterDir, `result_${snake(status)}.svg`), `${resolve(svg, (n) => light[n])}\n`);
}
for (const name of EMPTIES) {
  const svg = wrap(EMPTY_DRAWINGS[name]());
  outputs.set(join(flutterDir, `empty_${snake(name)}.svg`), `${resolve(svg, (n) => light[n])}\n`);
}

const ts = [
  "// GENERATED by scripts/illustrations.mjs — do not edit. The drawings of Result, one per status, and of",
  "// EmptyState, with every colour a palette token (var(--…)), so they follow the colour scheme. Flutter bundles",
  "// the same drawings as flutter/thichhoc_ui/assets/illustrations/result_<status>.svg and empty_<name>.svg.",
  "",
  `export const RESULT_ILLUSTRATION_SIZE = { width: ${W}, height: ${H} } as const;`,
  "",
  "export const resultIllustrations = {",
  ...STATUSES.map((s) => `  ${s}: ${JSON.stringify(resolve(wrap(DRAWINGS[s]()), (n) => `var(--${n})`))},`),
  "} as const;",
  "",
  "/** EmptyState drawings, drawn on the same 200 × 160 canvas as Result's. */",
  "export const emptyStateIllustrations = {",
  ...EMPTIES.map((s) => `  ${s}: ${JSON.stringify(resolve(wrap(EMPTY_DRAWINGS[s]()), (n) => `var(--${n})`))},`),
  "} as const;",
  "",
].join("\n");
outputs.set(join(PKG, "src", "illustrations.g.ts"), ts);

const drift = [];
for (const [path, content] of outputs) {
  const current = existsSync(path) ? readFileSync(path, "utf8") : null;
  if (current === content) continue;
  if (CHECK) drift.push(path);
  else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
}
if (drift.length) {
  console.error(`illustrations out of date (run pnpm --filter @thichhoc-org/ui illustrations):\n  ${drift.join("\n  ")}`);
  process.exit(1);
}
if (!CHECK) console.log(`illustrations: ${STATUSES.length + EMPTIES.length} drawings written`);
