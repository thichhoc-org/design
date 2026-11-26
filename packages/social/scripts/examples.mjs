#!/usr/bin/env node
/* ============================================================
   examples.mjs — render every spec in examples/ and keep the PNGs
   honest.

     node scripts/examples.mjs          render examples/*.json|md → PNG
                                        (+ .safe.png for specs with
                                        "$preview": true), write stamp.json
     node scripts/examples.mjs --check  no browser: fail if a PNG is
                                        missing, has the wrong size, was
                                        edited by hand, or was rendered
                                        from different HTML than the
                                        templates produce today

   Chromium output differs slightly between operating systems, so the
   check compares the HTML each PNG was rendered FROM (deterministic,
   built without a browser) and the PNG's own hash as recorded at render
   time — never pixels. That keeps `pnpm check` browser-free for CI.
   ============================================================ */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@thichhoc-org/tokens";
import { FONTS_JSON, buildHtml } from "../src/html.js";
import { expandSpec, parseSpec } from "../src/spec.js";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(PKG, "examples");
const STAMP = join(DIR, "stamp.json");
const CHECK = process.argv.includes("--check");
const sha256 = (d) => createHash("sha256").update(d).digest("hex");
const FONTS = sha256(readFileSync(FONTS_JSON));
const PW_VERSION = JSON.parse(readFileSync(join(PKG, "package.json"), "utf8")).dependencies.playwright;

/** Every PNG the examples should produce, with the HTML it is drawn from. */
async function plan() {
  const specs = readdirSync(DIR)
    .filter((f) => /\.(json|md)$/.test(f) && f !== "stamp.json")
    .sort();
  const out = [];
  for (const file of specs) {
    const name = file.replace(/\.(json|md)$/, "");
    const raw = await parseSpec(readFileSync(join(DIR, file), "utf8"), file);
    const slides = expandSpec(raw, `examples/${file}`);
    for (const spec of slides) {
      const stem = slides.length > 1 ? `${name}-${spec.slide.index}` : name;
      const variants = [{ png: `${stem}.png`, safeOverlay: false }];
      if (raw.$preview) variants.push({ png: `${stem}.safe.png`, safeOverlay: true });
      for (const v of variants) {
        const html = buildHtml(spec, { fontBase: "/fonts/", safeOverlay: v.safeOverlay });
        out.push({ ...v, spec, input: sha256(`${PW_VERSION}\n${FONTS}\n${html}`) });
      }
    }
  }
  return out;
}

const ihdr = (buf) => ({ width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) });
const items = await plan();
const errors = [];

if (CHECK) {
  const stamp = existsSync(STAMP) ? JSON.parse(readFileSync(STAMP, "utf8")) : { files: {} };
  for (const it of items) {
    const p = join(DIR, it.png);
    const s = stamp.files[it.png];
    if (!existsSync(p)) {
      errors.push(`examples/${it.png} is missing`);
      continue;
    }
    const buf = readFileSync(p);
    const f = tokens.format[it.spec.format];
    const { width, height } = ihdr(buf);
    if (width !== f.width || height !== f.height) errors.push(`examples/${it.png} is ${width}×${height}, ${it.spec.format} is ${f.width}×${f.height}`);
    if (!s) errors.push(`examples/${it.png} is not in stamp.json`);
    else {
      if (s.input !== it.input) errors.push(`examples/${it.png} is stale: the spec, templates, tokens or brand changed since it was rendered`);
      if (s.png !== sha256(buf)) errors.push(`examples/${it.png} was changed after rendering`);
    }
  }
  const expected = new Set(items.map((i) => i.png));
  for (const f of readdirSync(DIR)) {
    if (f.endsWith(".png") && !expected.has(f)) errors.push(`examples/${f} has no spec — delete it`);
  }
  if (errors.length) {
    console.error(`@thichhoc-org/social: examples out of date — run \`pnpm --filter @thichhoc-org/social examples\`:\n  - ${errors.join("\n  - ")}`);
    process.exit(1);
  }
  console.log(`@thichhoc-org/social: ${items.length} example PNGs match their specs and templates.`);
} else {
  const { openRenderer } = await import("../src/render.js");
  const renderer = await openRenderer();
  const files = {};
  try {
    for (const it of items) {
      try {
        const { png, fit } = await renderer.render(it.spec, { safeOverlay: it.safeOverlay });
        writeFileSync(join(DIR, it.png), png);
        files[it.png] = { input: it.input, png: sha256(png) };
        console.log(`✓ examples/${it.png}${fit < 1 ? `  (text at ${Math.round(fit * 100)}%)` : ""}`);
      } catch (e) {
        errors.push(`${it.png}: ${e.message}`);
      }
    }
  } finally {
    await renderer.close();
  }
  if (errors.length) {
    console.error(`✗ ${errors.join("\n✗ ")}`);
    process.exit(1);
  }
  writeFileSync(STAMP, JSON.stringify({ renderer: `playwright ${PW_VERSION} (chromium)`, files }, null, 2) + "\n");
}
