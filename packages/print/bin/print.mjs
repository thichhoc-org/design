#!/usr/bin/env node
/* ============================================================
   thichhoc-print — an HTML or Markdown file → PDF.

     thichhoc-print <input.html|input.md> [options]

     --format <name>   a4 (default), a5, book (17 × 24), b5, slide
     -o, --out <file>  the PDF (default: <input>.pdf beside the input)
     --title <text>    PDF title (default: <title>, else the first <h1>)
     --css <file>      a template stylesheet, loaded after the base
     --header <l|c|r>  running head: "left|center|right", {page}/{pages}
     --footer <l|c|r>  running footer (default "||Trang {page}/{pages}");
                       "none" removes it
     --duplex          double-sided: mirrored margins, outside slots
     --print-ready     bleed + crop marks, for a trimmed product
     --date <iso>      stamp this creation date (default: no dates, so
                       the same input gives the same bytes)

   Images and other files the document links are read from the
   input's directory; nothing is fetched from the network.
   ============================================================ */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { FORMATS, PrintError, renderPdf } from "../src/index.js";

const USAGE = `usage: thichhoc-print <input.html|input.md> [--format ${FORMATS.join("|")}] [-o out.pdf]
       [--title t] [--css file] [--header "l|c|r"] [--footer "l|c|r"|none]
       [--duplex] [--print-ready] [--date 2026-11-26]`;

const args = process.argv.slice(2);
const flag = (...names) => {
  const i = args.findIndex((a) => names.includes(a));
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

const slots = (v) => {
  if (v === null) return undefined;
  if (v === "none") return null;
  const [left, center, right] = v.split("|");
  return Object.fromEntries(Object.entries({ left, center, right }).filter(([, t]) => t));
};

if (flag("-h", "--help")) {
  console.log(USAGE);
  process.exit(0);
}
const format = option("--format") ?? "a4";
const out = option("-o", "--out");
const title = option("--title");
const cssFile = option("--css");
const header = slots(option("--header"));
const footer = slots(option("--footer"));
const date = option("--date");
const duplex = flag("--duplex");
const printReady = flag("--print-ready");
if (args.length !== 1 || args[0].startsWith("-")) fail(args.length ? `unknown argument: ${args.find((a) => a.startsWith("-")) ?? args[1]}` : "no input file");
if (!FORMATS.includes(format)) fail(`unknown format "${format}"`);
if (date && Number.isNaN(Date.parse(date))) fail(`--date: "${date}" is not a date`);

// pnpm --filter runs scripts inside the package; INIT_CWD is where the user typed.
const base = process.env.INIT_CWD ?? process.cwd();
const find = (p) => {
  for (const c of [resolve(base, p), resolve(process.cwd(), p)]) if (existsSync(c)) return c;
  fail(`${p}: no such file (looked in ${base})`);
};
const input = find(args[0]);
const text = readFileSync(input, "utf8");
const source = /\.(md|markdown)$/i.test(extname(input)) ? { markdown: text } : { html: text };
const options = {
  format,
  title: title ?? undefined,
  css: cssFile ? readFileSync(find(cssFile), "utf8") : "",
  ...(header !== undefined && { header }),
  ...(footer !== undefined && { footer }),
  duplex,
  printReady,
  date: date ? new Date(date) : undefined,
  baseDir: dirname(input),
};

try {
  const file = out ? resolve(base, out) : join(dirname(input), `${basename(input, extname(input))}.pdf`);
  const { pdf, pages } = await renderPdf(source, options);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, pdf);
  console.log(`✓ ${relative(base, file)}  ${format}, ${pages} ${pages === 1 ? "page" : "pages"}${printReady ? ", print-ready" : ""}`);
} catch (e) {
  if (e instanceof PrintError) {
    console.error(`✗ ${relative(base, input)}:\n  ${e.problems.join("\n  ")}`);
    process.exit(1);
  }
  throw e;
}
