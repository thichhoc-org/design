#!/usr/bin/env node
/* ============================================================
   build.mjs — assemble @thichhoc-org/css from the tokens and src/.

     node scripts/build.mjs          write dist/
     node scripts/build.mjs --check  write nothing; fail if dist/ on disk
                                     differs from what would be written, or
                                     if the stylesheet is over its size budget

   Inputs:  @thichhoc-org/tokens/tokens.css   the CSS variables, copied verbatim
            @thichhoc-org/tokens/tokens.json  breakpoint values for media queries
            src/*.css                     hand-written rules, in SOURCES order
   Outputs: dist/thichhoc.css             the core: tokens, base, prose, layout and the
                                          everyday components (readable, with comments)
            dist/thichhoc.min.css         the same, minified — what a page loads
            dist/thichhoc-extra.css       every other component (tables, navigation,
            dist/thichhoc-extra.min.css   feedback, data entry…); load it AFTER the core,
                                          only on pages that use those classes

   src/ never contains a design value. It reads the token variables, and the
   one thing CSS variables cannot do — appear in a media query — is solved
   here: `@media (width < --bp-sm)` is rewritten to the token's rem value.
   ============================================================ */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const pkg = JSON.parse(readFileSync(join(PKG, "package.json"), "utf8"));

/* Every src file, in cascade order, with the layer it lands in. All rules
   live inside `@layer th`, so any unlayered CSS a page adds wins over them
   without a specificity fight. Prose sits BELOW components: a .th-btn inside
   .th-prose stays a button, not an underlined prose link. */
/* The core bundle: what a blog post or a landing page needs. Everything else in
   SOURCES goes to thichhoc-extra.css, so a new component never slows down the
   first paint of every page — it is opt-in. Move a file into CORE deliberately,
   in review, and only if most static pages use it. */
export const CORE = new Set([
  "reset.css", "base.css", "prose.css", "layout.css", "button.css", "link.css", "field.css", "choice.css",
  "segmented.css", "tabs.css", "badge.css", "card.css", "list.css", "banner.css", "dialog.css",
  "foundations.css", "utilities.css",
]);
export const LAYERS = ["reset", "base", "prose", "layout", "components", "utilities"];
export const SOURCES = [
  ["reset.css", "reset"],
  ["base.css", "base"],
  ["prose.css", "prose"],
  ["layout.css", "layout"],
  ["button.css", "components"],
  ["link.css", "components"],
  ["field.css", "components"],
  ["choice.css", "components"],
  ["entry.css", "components"],
  ["segmented.css", "components"],
  ["tabs.css", "components"],
  ["badge.css", "components"],
  ["card.css", "components"],
  ["list.css", "components"],
  ["table.css", "components"],
  ["banner.css", "components"],
  ["dialog.css", "components"],
  ["feedback.css", "components"],
  ["foundations.css", "components"],
  ["navigation.css", "components"],
  ["display.css", "components"],
  ["media.css", "components"],
  ["form.css", "components"],
  ["data-entry-2.css", "components"],
  ["utilities.css", "utilities"],
];

/* Size budget for dist/thichhoc.min.css, the file a page actually loads.
   A blog post's first paint waits for this stylesheet; 10 KB gzipped is
   about one round trip on a slow phone connection. Raise it deliberately,
   in review, never to make a build pass. */
export const BUDGET = { minBytes: 48 * 1024, gzipBytes: 10 * 1024 };
/* thichhoc-extra.min.css loads only on pages that use its components (and can
   load without blocking the first paint of the article around them). */
export const EXTRA_BUDGET = { minBytes: 64 * 1024, gzipBytes: 12 * 1024 };

const resolveDep = (spec) => fileURLToPath(import.meta.resolve(spec));
const tokensCss = readFileSync(resolveDep("@thichhoc-org/tokens/tokens.css"), "utf8");
const tokensJson = JSON.parse(readFileSync(resolveDep("@thichhoc-org/tokens/tokens.json"), "utf8"));
const rem = (px) => `${+(px / 16).toFixed(4)}rem`;

/* ---------- assemble ---------- */
export function assemble() {
  const errors = [];
  const listed = new Set(SOURCES.map(([f]) => f));
  for (const f of readdirSync(join(PKG, "src"))) {
    if (f.endsWith(".css") && !listed.has(f)) errors.push(`src/${f} is not listed in SOURCES`);
  }
  const parts = [];
  const extraParts = [];
  for (const [file, layer] of SOURCES) {
    if (!LAYERS.includes(layer)) errors.push(`${file}: unknown layer "${layer}"`);
    const path = join(PKG, "src", file);
    if (!existsSync(path)) {
      errors.push(`src/${file} is listed in SOURCES but missing`);
      continue;
    }
    let css = readFileSync(path, "utf8").trim();
    css = css.replace(/^([ \t]*@media[^{]*)\{/gm, (prelude) =>
      prelude.replace(/--bp-([a-z0-9]+)/g, (m, name) => {
        const px = tokensJson.breakpoint?.[name];
        if (typeof px !== "number") {
          errors.push(`src/${file}: ${m} is not a breakpoint in tokens.json`);
          return m;
        }
        return rem(px);
      }),
    );
    if (/--bp-/.test(css)) errors.push(`src/${file}: --bp-* may only appear in an @media prelude`);
    const body = css.replace(/^/gm, "  ").replace(/^ +$/gm, "");
    (CORE.has(file) ? parts : extraParts).push(`/* ---- src/${file} ---- */\n@layer th.${layer} {\n${body}\n}`);
  }
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }

  const header =
    `/* @thichhoc-org/css ${pkg.version} — the thichhoc design system for plain HTML pages.\n` +
    `   AUTO-GENERATED by packages/css/scripts/build.mjs from @thichhoc-org/tokens (token set ${tokensJson.version})\n` +
    `   and packages/css/src/*.css. Do not edit: change src/ and run \`pnpm build\`. */\n`;
  const order = `@layer th.${LAYERS.join(", th.")};\n`;
  const full = `${header}\n${order}\n${tokensCss.trim()}\n\n${parts.join("\n\n")}\n`;
  const min =
    `/* @thichhoc-org/css ${pkg.version} (tokens ${tokensJson.version}) — generated, do not edit */\n` +
    minify(`${order}\n${tokensCss}\n${parts.join("\n")}`) +
    "\n";
  const extraHeader =
    `/* @thichhoc-org/css ${pkg.version} — extra components (tables, navigation, feedback, data entry…).\n` +
    `   Load AFTER thichhoc.css / thichhoc.min.css, which holds the tokens and the core components.\n` +
    `   AUTO-GENERATED by packages/css/scripts/build.mjs. Do not edit: change src/ and run \`pnpm build\`. */\n`;
  const extraFull = `${extraHeader}\n${order}\n${extraParts.join("\n\n")}\n`;
  const extraMin =
    `/* @thichhoc-org/css ${pkg.version} extra (load after thichhoc.min.css) — generated, do not edit */\n` +
    minify(`${order}\n${extraParts.join("\n")}`) +
    "\n";
  return { full, min, extraFull, extraMin };
}

/* ---------- a small, safe minifier ----------
   Strings are set aside first, so nothing inside url("…") or content: "…"
   changes. Then comments go, whitespace collapses, and spaces are removed
   only where CSS never needs them: around { } ; , and after a colon. A space
   BEFORE a colon is kept (`a :hover` is not `a:hover`), and so are the
   spaces calc() needs around + and -. */
export function minify(css) {
  const strings = [];
  let out = css.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\//g, (m) => {
    if (m.startsWith("/*")) return " ";
    strings.push(m);
    return `\u0000${strings.length - 1}\u0000`;
  });
  out = out
    .replace(/\s+/g, " ")
    .replace(/\s*([{};,])\s*/g, "$1")
    .replace(/:\s+/g, ":")
    .replace(/;}/g, "}")
    .trim();
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => strings[+i]);
}

/* ---------- write or check ---------- */
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { full, min, extraFull, extraMin } = assemble();
  const outputs = {
    "dist/thichhoc.css": full,
    "dist/thichhoc.min.css": min,
    "dist/thichhoc-extra.css": extraFull,
    "dist/thichhoc-extra.min.css": extraMin,
  };
  let drift = 0;
  for (const [rel, content] of Object.entries(outputs)) {
    const file = join(PKG, rel);
    if (CHECK) {
      const onDisk = existsSync(file) ? readFileSync(file, "utf8") : null;
      if (onDisk !== content) {
        drift++;
        console.error(`drift: packages/css/${rel} is not what src/ and the tokens generate`);
      }
    } else {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
      console.log(`wrote packages/css/${rel}`);
    }
  }
  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  let over = 0;
  for (const [name, css, readable, budget] of [
    ["thichhoc.min.css", min, full, BUDGET],
    ["thichhoc-extra.min.css", extraMin, extraFull, EXTRA_BUDGET],
  ]) {
    const minBytes = Buffer.byteLength(css);
    const gzipBytes = gzipSync(css, { level: 9 }).length;
    console.log(
      `css: ${name} ${kb(minBytes)} (budget ${kb(budget.minBytes)}), ` +
        `${kb(gzipBytes)} gzipped (budget ${kb(budget.gzipBytes)}); readable ${kb(Buffer.byteLength(readable))}`,
    );
    if (minBytes > budget.minBytes) over++, console.error(`over budget: ${name} minified ${kb(minBytes)} > ${kb(budget.minBytes)}`);
    if (gzipBytes > budget.gzipBytes) over++, console.error(`over budget: ${name} gzipped ${kb(gzipBytes)} > ${kb(budget.gzipBytes)}`);
  }
  if (drift) console.error("\nRun `pnpm build` and commit dist/. Never edit generated files by hand.");
  if (drift || over) process.exit(1);
  if (CHECK) console.log("css: dist/ matches src/ and the tokens");
}
