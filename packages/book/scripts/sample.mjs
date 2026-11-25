#!/usr/bin/env node
/* ============================================================
   sample.mjs — render the sample book and keep its outputs honest.

     node scripts/sample.mjs          render examples/ham-so → dist/:
                                      noi-dung.pdf (interior, print-ready),
                                      bia.pdf (cover), previews/*.png
                                      (spreads, the cover at its real
                                      and at 320 pages, the web edition
                                      light and dark), stamp.json
     node scripts/sample.mjs --check  no browser: fail when an output is
                                      missing or the sources (the sample
                                      and this package's src/) changed
                                      since the outputs were rendered

   Previews need poppler's pdftoppm and ImageMagick (`brew install
   poppler imagemagick`); without them only the PDFs are written.
   ============================================================ */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openPrinter } from "@thichhoc-org/print";
import { loadBook, readerDocument, renderCover, renderInterior } from "../src/index.js";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const SAMPLE = join(PKG, "examples", "ham-so");
const DIST = join(SAMPLE, "dist");
const STAMP = join(DIST, "stamp.json");
const OUTPUTS = ["noi-dung.pdf", "bia.pdf"];

function files(dir, skip) {
  return readdirSync(dir)
    .sort()
    .flatMap((f) => {
      const p = join(dir, f);
      if (skip?.(p)) return [];
      return statSync(p).isDirectory() ? files(p, skip) : [p];
    });
}
function sourcesHash() {
  const h = createHash("sha256");
  for (const f of [...files(SAMPLE, (p) => p === DIST), ...files(join(PKG, "src"))]) h.update(relative(PKG, f)).update("\0").update(readFileSync(f));
  return h.digest("hex");
}

if (process.argv.includes("--check")) {
  const problems = [];
  if (!existsSync(STAMP)) problems.push("examples/ham-so/dist/stamp.json is missing");
  else {
    const stamp = JSON.parse(readFileSync(STAMP, "utf8"));
    if (stamp.sources !== sourcesHash()) problems.push("the sample book or src/ changed since examples/ham-so/dist was rendered");
    for (const f of [...OUTPUTS, ...(stamp.previews ?? [])]) if (!existsSync(join(DIST, f))) problems.push(`examples/ham-so/dist/${f} is missing`);
  }
  if (problems.length) {
    console.error(`${problems.join("\n")}\nrun: pnpm --filter @thichhoc-org/book sample`);
    process.exit(1);
  }
  console.log("sample book outputs are up to date");
  process.exit(0);
}

const has = (cmd) => {
  try {
    execFileSync("sh", ["-c", `command -v ${cmd}`], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, "previews"), { recursive: true });
const book = loadBook(SAMPLE);
const printer = await openPrinter();
let interior;
const tmp = mkdtempSync(join(tmpdir(), "thichhoc-book-"));
try {
  interior = await renderInterior(book, { printer, printReady: true });
  writeFileSync(join(DIST, "noi-dung.pdf"), interior.pdf);
  const cover = await renderCover(book, { printer, pages: interior.pages });
  writeFileSync(join(DIST, "bia.pdf"), cover.pdf);
  const thick = await renderCover(book, { printer, pages: 320 });
  writeFileSync(join(tmp, "bia-320.pdf"), thick.pdf);
  console.log(`noi-dung.pdf: ${interior.pages} pages in ${interior.passes} passes; bia.pdf: spine ${cover.geometry.spine} mm`);
} finally {
  await printer.close();
}

const previews = [];
if (has("pdftoppm") && has("magick")) {
  const png = (pdf, out, dpi, extra = []) => execFileSync("pdftoppm", ["-r", String(dpi), "-png", ...extra, pdf, out], { stdio: "ignore" });
  // Interior as spreads, the way a reader sees them: page 1 alone, then 2–3, 4–5…
  png(join(DIST, "noi-dung.pdf"), join(tmp, "p"), 50);
  const pages = readdirSync(tmp).filter((f) => /^p-\d+\.png$/.test(f)).sort();
  const at = (n) => join(tmp, pages[n - 1]);
  for (let n = 0; n <= pages.length; n += 2) {
    const name = `trang-${String(Math.max(n, 1)).padStart(2, "0")}.png`;
    const parts = [n, n + 1].filter((k) => k >= 1 && k <= pages.length).map(at);
    execFileSync("magick", [...parts, "+append", "-strip", join(DIST, "previews", name)]);
    previews.push(`previews/${name}`);
  }
  png(join(DIST, "bia.pdf"), join(tmp, "bia"), 50, ["-singlefile"]);
  png(join(tmp, "bia-320.pdf"), join(tmp, "bia-320"), 50, ["-singlefile"]);
  for (const f of ["bia", "bia-320"]) {
    execFileSync("magick", [join(tmp, `${f}.png`), "-strip", join(DIST, "previews", `${f}.png`)]);
    previews.push(`previews/${f}.png`);
  }
  // The web edition, light and dark, at a phone and a laptop width.
  const web = join(tmp, "web");
  mkdirSync(web);
  const require = createRequire(fileURLToPath(import.meta.resolve("@thichhoc-org/markdown")));
  cpSync(dirname(fileURLToPath(import.meta.resolve("@thichhoc-org/brand/fonts.json"))), join(web, "fonts"), { recursive: true });
  cpSync(join(dirname(require.resolve("katex/dist/katex.min.css")), "fonts"), join(web, "katex", "fonts"), { recursive: true });
  cpSync(join(SAMPLE, "hinh"), join(web, "hinh"), { recursive: true });
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    for (const [theme, width] of [["light", 1100], ["dark", 400]]) {
      writeFileSync(join(web, "index.html"), readerDocument(book, { theme }));
      const page = await browser.newPage({ viewport: { width, height: 1400 }, deviceScaleFactor: 1 });
      await page.goto(pathToFileURL(join(web, "index.html")).href);
      await page.evaluate(() => document.fonts.ready);
      const top = await page.evaluate(() => document.getElementById("ham-so-bac-nhat").getBoundingClientRect().top + window.scrollY);
      const name = `web-${theme}.png`;
      await page.screenshot({ path: join(DIST, "previews", name), fullPage: true, clip: { x: 0, y: top, width, height: 2000 } });
      previews.push(`previews/${name}`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
} else {
  console.warn("pdftoppm or magick not found: PDFs written, previews skipped");
}
rmSync(tmp, { recursive: true, force: true });

writeFileSync(STAMP, JSON.stringify({ sources: sourcesHash(), pages: interior.pages, passes: interior.passes, previews }, null, 2) + "\n");
console.log(`wrote ${relative(process.cwd(), DIST)} (${previews.length} previews)`);
