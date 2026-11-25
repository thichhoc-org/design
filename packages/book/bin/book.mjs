#!/usr/bin/env node
/* ============================================================
   thichhoc-book — a book directory → print-ready PDFs (+ web edition).

     thichhoc-book <dir|book.yaml> [options]

     -o, --out <dir>     where to write (default: <dir>/dist)
     --screen            no bleed or crop marks (a PDF to read on screen)
     --cover-pages <n>   size the cover's spine for n pages instead of
                         the interior's count (a cover before the text
                         is final)
     --no-cover          interior only
     --web               also write the web reader edition: web/index.html
                         with its fonts
     --date <iso>        stamp a creation date (default: none → the same
                         sources give the same bytes)

   Writes noi-dung.pdf (the interior) and bia.pdf (the cover spread).
   ============================================================ */
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PrintError, openPrinter } from "@thichhoc-org/print";
import { BookError, IsbnError, loadBook, readerDocument, renderCover, renderInterior } from "../src/index.js";

const USAGE = "usage: thichhoc-book <dir|book.yaml> [-o out/] [--screen] [--cover-pages n] [--no-cover] [--web] [--date 2027-01-01]";
const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return false;
  args.splice(i, 1);
  return true;
};
const option = (...names) => {
  const i = args.findIndex((a) => names.includes(a));
  if (i === -1) return null;
  const v = args[i + 1];
  if (v === undefined) fail(`${args[i]} needs a value`);
  args.splice(i, 2);
  return v;
};
function fail(msg) {
  console.error(`${msg}\n${USAGE}`);
  process.exit(2);
}
if (flag("-h") || flag("--help")) {
  console.log(USAGE);
  process.exit(0);
}
const outOpt = option("-o", "--out");
const coverPages = option("--cover-pages");
const date = option("--date");
const screen = flag("--screen");
const noCover = flag("--no-cover");
const web = flag("--web");
if (args.length !== 1 || args[0].startsWith("-")) fail(args.length ? `unknown argument: ${args.find((a) => a.startsWith("-")) ?? args[1]}` : "no book directory");
if (coverPages && !(Number(coverPages) > 0)) fail("--cover-pages needs a page count");
if (date && Number.isNaN(Date.parse(date))) fail(`--date: "${date}" is not a date`);

// pnpm --filter runs scripts inside the package; INIT_CWD is where the user typed.
const base = process.env.INIT_CWD ?? process.cwd();
const input = [resolve(base, args[0]), resolve(process.cwd(), args[0])].find(existsSync) ?? fail(`${args[0]}: no such file or directory`);
const out = resolve(base, outOpt ?? join(input.endsWith(".yaml") ? dirname(input) : input, "dist"));
const show = (p) => relative(base, p) || p;

try {
  const book = loadBook(input);
  mkdirSync(out, { recursive: true });
  const printer = await openPrinter();
  try {
    const opts = { printer, printReady: !screen, date: date ? new Date(date) : undefined };
    const interior = await renderInterior(book, opts);
    writeFileSync(join(out, "noi-dung.pdf"), interior.pdf);
    console.log(`${show(join(out, "noi-dung.pdf"))}: ${interior.pages} pages (${interior.passes} passes)`);
    if (!noCover) {
      const cover = await renderCover(book, { ...opts, pages: Number(coverPages ?? interior.pages) });
      writeFileSync(join(out, "bia.pdf"), cover.pdf);
      const g = cover.geometry;
      console.log(`${show(join(out, "bia.pdf"))}: ${g.width} × ${g.height} mm, spine ${g.spine} mm for ${g.pages} pages${g.spineText ? "" : " (too thin for text)"}`);
    }
  } finally {
    await printer.close();
  }
  if (web) {
    const dir = join(out, "web");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), readerDocument(book, { assetBase: "./" }));
    const fonts = dirname(fileURLToPath(import.meta.resolve("@thichhoc-org/brand/fonts.json")));
    cpSync(fonts, join(dir, "fonts"), { recursive: true });
    const katex = dirname(createRequire(fileURLToPath(import.meta.resolve("@thichhoc-org/markdown"))).resolve("katex/dist/katex.min.css"));
    cpSync(join(katex, "fonts"), join(dir, "katex", "fonts"), { recursive: true });
    cpSync(book.dir, dir, { recursive: true, filter: (src) => !src.startsWith(out) && !/\.(md|yaml)$/.test(src) });
    console.log(`${show(join(dir, "index.html"))}: web edition`);
  }
} catch (e) {
  if (e instanceof BookError || e instanceof PrintError || e instanceof IsbnError) {
    console.error(e.problems ? e.problems.join("\n") : e.message);
    process.exit(1);
  }
  throw e;
}
