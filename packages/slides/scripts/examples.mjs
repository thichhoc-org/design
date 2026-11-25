#!/usr/bin/env node
/* ============================================================
   examples.mjs — render the sample decks and the PPTX template, and
   keep the committed files honest.

     node scripts/examples.mjs          render examples/<deck>/deck.md →
                                        <deck>.pdf + png/NN.png (every
                                        slide), templates/backgrounds/*.png
                                        and templates/thichhoc-slides.pptx;
                                        write stamp.json
     node scripts/examples.mjs --check  no browser: fail if a file is
                                        missing, was edited by hand, or
                                        was rendered from different HTML
                                        than the layouts produce today;
                                        rebuild the PPTX and compare bytes

   Chromium output differs slightly between operating systems, so (as in
   @thichhoc-org/social) the check compares the HTML each file was rendered
   FROM and the file's own hash recorded at render time — never pixels.
   The PPTX is built without a browser, so it is compared byte for byte.
   ============================================================ */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@thichhoc-org/tokens";
import { loadDeck, deckDocument } from "../src/index.js";
import { BACKGROUNDS, TEMPLATES_DIR, backgroundDocuments, buildPptx, readBackgrounds } from "../src/pptx.js";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXAMPLES = join(PKG, "examples");
const STAMP = join(PKG, "examples", "stamp.json");
const PPTX = join(TEMPLATES_DIR, "thichhoc-slides.pptx");
const CHECK = process.argv.includes("--check");
const sha256 = (d) => createHash("sha256").update(d).digest("hex");
const FONTS = sha256(readFileSync(fileURLToPath(import.meta.resolve("@thichhoc-org/brand/fonts.json"))));
const PW = JSON.parse(readFileSync(fileURLToPath(import.meta.resolve("@thichhoc-org/print/package.json")), "utf8")).dependencies.playwright;
const PRINT_SRC = ["render.js", "document.js", "finish.js", "base.css"]
  .map((f) => readFileSync(join(dirname(fileURLToPath(import.meta.resolve("@thichhoc-org/print"))), f), "utf8"))
  .join("\n");
const input = (html, extra = "") => sha256(`${PW}\n${FONTS}\n${sha256(PRINT_SRC)}\n${extra}\n${html}`);
const rel = (p) => relative(PKG, p);
const pad2 = (n) => String(n).padStart(2, "0");

/** Every file to produce: { file, kind, html, render(exporter, printer) }. */
function plan() {
  const items = [];
  const decks = readdirSync(EXAMPLES, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(EXAMPLES, d.name, "deck.md")))
    .map((d) => d.name)
    .sort();
  for (const name of decks) {
    const dir = join(EXAMPLES, name);
    const { deck, baseDir } = loadDeck(join(dir, "deck.md"));
    // Linked images are part of what a render is drawn from.
    const images = readdirSync(dir)
      .filter((f) => /\.(svg|png|jpe?g|webp)$/.test(f))
      .sort()
      .map((f) => sha256(readFileSync(join(dir, f))))
      .join(",");
    items.push({ file: join(dir, `${name}.pdf`), html: deckDocument(deck, { mode: "print" }), extra: images, make: (ex) => ex.pdf(deck, { baseDir }).then((r) => r.pdf) });
    for (const s of deck.slides) {
      items.push({
        file: join(dir, "png", `${pad2(s.index)}.png`),
        html: deckDocument(deck, { mode: "print", only: s.index, answers: true }),
        extra: images,
        png: true,
        make: (ex) => ex.png(deck, s.index, { baseDir }),
      });
    }
  }
  const bg = backgroundDocuments();
  for (const [key, file] of Object.entries(BACKGROUNDS)) {
    items.push({
      file: join(TEMPLATES_DIR, "backgrounds", file),
      html: bg[key],
      png: true,
      make: (ex, printer) => printer.png({ html: bg[key] }, { format: "slide", margin: [0, 0, 0, 0], footer: null }).then((r) => r.png),
    });
  }
  return items;
}

const ihdr = (buf) => ({ width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) });
const items = plan();
const errors = [];
const [RW, RH] = tokens.page.slide.raster;

if (CHECK) {
  const stamp = existsSync(STAMP) ? JSON.parse(readFileSync(STAMP, "utf8")) : { files: {} };
  for (const it of items) {
    const key = rel(it.file);
    const s = stamp.files[key];
    if (!existsSync(it.file)) {
      errors.push(`${key} is missing`);
      continue;
    }
    const buf = readFileSync(it.file);
    if (it.png) {
      const { width, height } = ihdr(buf);
      if (width !== RW || height !== RH) errors.push(`${key} is ${width}×${height}, a slide is ${RW}×${RH}`);
    }
    if (!s) errors.push(`${key} is not in stamp.json`);
    else {
      if (s.input !== input(it.html, it.extra)) errors.push(`${key} is stale: the deck, layouts, tokens, brand or print engine changed since it was rendered`);
      if (s.output !== sha256(buf)) errors.push(`${key} was changed after rendering`);
    }
  }
  const expected = new Set(items.map((i) => rel(i.file)));
  for (const name of readdirSync(EXAMPLES, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const dir = join(EXAMPLES, name.name);
    const files = [...readdirSync(dir).filter((f) => f.endsWith(".pdf")).map((f) => join(dir, f)), ...(existsSync(join(dir, "png")) ? readdirSync(join(dir, "png")).map((f) => join(dir, "png", f)) : [])];
    for (const f of files) if (!expected.has(rel(f))) errors.push(`${rel(f)} has no slide behind it — delete it`);
  }
  if (!existsSync(PPTX)) errors.push(`${rel(PPTX)} is missing`);
  else if (Buffer.compare(readFileSync(PPTX), await buildPptx({ backgrounds: readBackgrounds() })) !== 0) {
    errors.push(`${rel(PPTX)} is out of date: the tokens, brand or template code changed`);
  }
  if (errors.length) {
    console.error(`@thichhoc-org/slides: examples out of date — run \`pnpm --filter @thichhoc-org/slides examples\`:\n  - ${errors.join("\n  - ")}`);
    process.exit(1);
  }
  console.log(`@thichhoc-org/slides: ${items.length} example files and the PPTX template match their sources.`);
} else {
  const { openExporter } = await import("../src/export.js");
  const { openPrinter } = await import("@thichhoc-org/print");
  const ex = await openExporter();
  const printer = await openPrinter();
  const files = {};
  try {
    for (const dir of new Set(items.filter((i) => i.file.includes(`${"/"}png${"/"}`)).map((i) => dirname(i.file)))) rmSync(dir, { recursive: true, force: true });
    for (const it of items) {
      try {
        const data = Buffer.from(await it.make(ex, printer));
        mkdirSync(dirname(it.file), { recursive: true });
        writeFileSync(it.file, data);
        files[rel(it.file)] = { input: input(it.html, it.extra), output: sha256(data) };
        console.log(`✓ ${rel(it.file)}`);
      } catch (e) {
        errors.push(`${rel(it.file)}: ${e.problems?.join("; ") ?? e.message}`);
      }
    }
  } finally {
    await ex.close();
    await printer.close();
  }
  if (errors.length) {
    console.error(`✗ ${errors.join("\n✗ ")}`);
    process.exit(1);
  }
  writeFileSync(PPTX, await buildPptx({ backgrounds: readBackgrounds() }));
  console.log(`✓ ${rel(PPTX)}`);
  writeFileSync(STAMP, JSON.stringify({ renderer: `playwright ${PW} (chromium)`, files }, null, 2) + "\n");
}
