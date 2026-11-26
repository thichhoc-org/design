#!/usr/bin/env node
/* ============================================================
   generate.mjs — every committed brand file, from src/.

     node scripts/generate.mjs          write src/outlines.g.js and assets/
     node scripts/generate.mjs --check  write nothing; fail if anything on
                                        disk is stale or hand-edited

   1. src/outlines.g.js — the wordmark and tagline as outlines (fontkit).
   2. assets/**.svg / .xml / .json — text outputs, compared byte for byte.
   3. assets/**.png / .ico — rasters, drawn with resvg. A raster's bytes
      can differ between platforms, so --check does NOT re-render: it
      hashes what each raster is drawn FROM (SVG, size, background,
      renderer version) and compares that with assets/stamp.json, then
      compares every raster's own hash with the stamp. A changed mark
      without a regenerate, a hand-edited PNG, a missing or an extra file
      all fail. CI therefore needs no renderer and no browser.
   ============================================================ */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@thichhoc-org/tokens";
import { outlinesModule } from "./outlines.mjs";
import { TARGETS } from "./targets.mjs";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = join(PKG, "assets");
const STAMP = join(ASSETS, "stamp.json");
const CHECK = process.argv.includes("--check");
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const rel = (p) => relative(PKG, p).split("\\").join("/");
const RESVG_VERSION = createRequire(import.meta.url)("@resvg/resvg-js/package.json").version;

const errors = [];
const fail = (msg) => errors.push(msg);

/* ---------- 0. fonts are the files fonts.json says they are ---------- */
const fonts = JSON.parse(readFileSync(join(PKG, "fonts", "fonts.json"), "utf8"));
for (const [role, f] of Object.entries(fonts.files)) {
  const p = join(PKG, "fonts", f.file);
  if (!existsSync(p)) fail(`fonts/${f.file} (${role}) is missing`);
  else if (sha256(readFileSync(p)) !== f.sha256) fail(`fonts/${f.file} does not match its sha256 in fonts.json`);
  if (!existsSync(join(PKG, "fonts", f.license))) fail(`fonts/${f.license} (licence of ${f.file}) is missing`);
}
for (const [role, f] of Object.entries(tokens.font)) {
  if (!Object.values(fonts.files).some((x) => x.family === f.family)) {
    fail(`token font.${role} is "${f.family}" but no committed font file has that family`);
  }
}

/* ---------- 1. outlines ---------- */
const outlinesPath = join(PKG, "src", "outlines.g.js");
const outlines = outlinesModule();
if (CHECK) {
  if (!existsSync(outlinesPath) || readFileSync(outlinesPath, "utf8") !== outlines) {
    fail("src/outlines.g.js is stale — run `pnpm --filter @thichhoc-org/brand generate`");
  }
} else {
  writeFileSync(outlinesPath, outlines);
}

/* Targets import src/, which imports outlines.g.js: load them only now, after
   the module on disk is current (in --check mode it was just verified). */
const { texts, rasters } = await TARGETS();

/* ---------- 2. text outputs ---------- */
function write(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}
for (const [out, content] of Object.entries(texts)) {
  const p = join(ASSETS, out);
  if (CHECK) {
    if (!existsSync(p)) fail(`assets/${out} is missing`);
    else if (readFileSync(p, "utf8") !== content) fail(`assets/${out} differs from what src/ draws`);
  } else write(p, content);
}

/* ---------- 3. rasters ---------- */
const plan = rasters.map((r) => ({
  out: r.out,
  kind: r.kind,
  width: r.width,
  height: r.height,
  background: r.background ?? null,
  sizes: r.sizes ?? null,
  svg: sha256(r.svg ?? r.svgs.join("\n")),
}));
const inputs = sha256(JSON.stringify({ resvg: RESVG_VERSION, plan }));

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

if (CHECK) {
  const stamp = existsSync(STAMP) ? JSON.parse(readFileSync(STAMP, "utf8")) : null;
  if (!stamp) fail("assets/stamp.json is missing");
  else {
    if (stamp.inputs !== inputs) {
      fail("the rasters were drawn from different inputs (mark, sizes or renderer changed) — regenerate");
    }
    for (const r of rasters) {
      const p = join(ASSETS, r.out);
      if (!existsSync(p)) fail(`assets/${r.out} is missing`);
      else if (sha256(readFileSync(p)) !== stamp.outputs[r.out]) fail(`assets/${r.out} was changed after generation`);
    }
  }
} else {
  const { render } = await import("./render.mjs");
  const outputs = {};
  for (const r of rasters) {
    const data = await render(r);
    write(join(ASSETS, r.out), data);
    outputs[r.out] = sha256(data);
  }
  write(STAMP, JSON.stringify({ inputs, renderer: `@resvg/resvg-js ${RESVG_VERSION}`, outputs }, null, 2) + "\n");
}

/* ---------- 4. nothing in assets/ that this script did not write ---------- */
const known = new Set([...Object.keys(texts), ...rasters.map((r) => r.out), "stamp.json"]);
for (const p of walk(ASSETS)) {
  const r = relative(ASSETS, p).split("\\").join("/");
  if (r.endsWith(".DS_Store")) continue;
  if (!known.has(r)) fail(`assets/${r} is not produced by generate.mjs — delete it or add a target`);
}

if (errors.length) {
  console.error(`@thichhoc-org/brand: ${CHECK ? "check failed" : "generate failed"}:\n  - ${errors.join("\n  - ")}`);
  process.exit(1);
}
console.log(
  `@thichhoc-org/brand: ${Object.keys(texts).length} text + ${rasters.length} raster files ${CHECK ? "match src/" : "written"} (${rel(ASSETS)}/).`,
);
