#!/usr/bin/env node
/* ============================================================
   examples.mjs — render every sample in examples/ and keep the
   committed PDFs and previews honest.

     node scripts/examples.mjs          examples/*.md → <name>.pdf and a
                                        PNG preview per page
                                        (<name>-1.png …, 60 dpi, via
                                        poppler's pdftoppm), stamp.json
     node scripts/examples.mjs --check  no browser: fail if a PDF or
                                        preview is missing, was edited
                                        by hand, or was rendered from
                                        different HTML than the templates
                                        produce today

   Chromium output differs slightly between machines, so the check
   compares what each PDF was rendered FROM (the composed HTML and
   print options, the fonts, the Playwright version) and the hashes
   recorded when it was written — never the bytes of a fresh render.
   ============================================================ */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { composeDocument } from "../src/compose.js";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(PKG, "examples");
const STAMP = join(DIR, "stamp.json");
const CHECK = process.argv.includes("--check");
const DPI = 60;
const sha256 = (d) => createHash("sha256").update(d).digest("hex");
const resolvePath = (spec) => fileURLToPath(import.meta.resolve(spec));
const playwright = JSON.parse(readFileSync(resolvePath("@thichhoc-org/print/package.json"), "utf8")).dependencies.playwright;
const FONTS = sha256(
  readFileSync(resolvePath("@thichhoc-org/brand/fonts.json")) + readFileSync(join(PKG, "fonts", "fonts.json")),
);

/** Every sample, with the fingerprint of what its PDF is drawn from. */
function plan() {
  return readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((file) => {
      const name = file.replace(/\.md$/, "");
      const { html, options } = composeDocument(readFileSync(join(DIR, file), "utf8"), { where: `examples/${file}` });
      const input = sha256(`${playwright}\n${FONTS}\n${DPI}\n${JSON.stringify({ ...options, fonts: options.fonts?.map((f) => f.file.split("/").pop()) })}\n${html}`);
      return { file, name, input, html, options };
    });
}

const items = plan();
const errors = [];
const previews = (name) => readdirSync(DIR).filter((f) => new RegExp(`^${name}-\\d+\\.png$`).test(f)).sort();

if (CHECK) {
  const stamp = existsSync(STAMP) ? JSON.parse(readFileSync(STAMP, "utf8")) : { files: {} };
  const expected = new Set(["stamp.json"]);
  for (const it of items) {
    const s = stamp.files[it.name];
    const pdf = join(DIR, `${it.name}.pdf`);
    expected.add(it.file).add(`${it.name}.pdf`);
    if (!s) {
      errors.push(`examples/${it.name} is not in stamp.json`);
      continue;
    }
    if (s.input !== it.input) errors.push(`examples/${it.name}.pdf is stale: the sample, templates, tokens or fonts changed since it was rendered`);
    if (!existsSync(pdf)) errors.push(`examples/${it.name}.pdf is missing`);
    else if (sha256(readFileSync(pdf)) !== s.pdf) errors.push(`examples/${it.name}.pdf was changed after rendering`);
    for (const [png, hash] of Object.entries(s.previews)) {
      expected.add(png);
      if (!existsSync(join(DIR, png))) errors.push(`examples/${png} is missing`);
      else if (sha256(readFileSync(join(DIR, png))) !== hash) errors.push(`examples/${png} was changed after rendering`);
    }
  }
  for (const f of readdirSync(DIR)) if (!expected.has(f)) errors.push(`examples/${f} has no sample — delete it`);
  if (errors.length) {
    console.error(`@thichhoc-org/documents: examples out of date — run \`pnpm --filter @thichhoc-org/documents examples\`:\n  - ${errors.join("\n  - ")}`);
    process.exit(1);
  }
  console.log(`@thichhoc-org/documents: ${items.length} sample PDFs match their sources and templates.`);
} else {
  const { openPrinter } = await import("@thichhoc-org/print");
  const printer = await openPrinter();
  const files = {};
  try {
    for (const it of items) {
      try {
        const { pdf, pages } = await printer.print({ html: it.html }, { ...it.options, baseDir: DIR });
        const out = join(DIR, `${it.name}.pdf`);
        writeFileSync(out, pdf);
        for (const old of previews(it.name)) rmSync(join(DIR, old));
        execFileSync("pdftoppm", ["-r", String(DPI), "-png", out, join(DIR, it.name)]);
        const pngs = {};
        for (const png of previews(it.name)) pngs[png] = sha256(readFileSync(join(DIR, png)));
        files[it.name] = { input: it.input, pdf: sha256(pdf), previews: pngs };
        console.log(`✓ examples/${it.name}.pdf  ${pages} ${pages === 1 ? "page" : "pages"}`);
      } catch (e) {
        errors.push(`${it.file}: ${e.problems?.join("; ") ?? e.message}`);
      }
    }
  } finally {
    await printer.close();
  }
  if (errors.length) {
    console.error(`✗ ${errors.join("\n✗ ")}`);
    process.exit(1);
  }
  writeFileSync(STAMP, JSON.stringify({ renderer: `playwright ${playwright} (chromium), pdftoppm ${DPI} dpi`, files }, null, 2) + "\n");
}
