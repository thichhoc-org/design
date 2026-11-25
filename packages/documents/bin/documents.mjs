#!/usr/bin/env node
/* ============================================================
   thichhoc-documents — document files (Markdown + front matter) → PDF.

     thichhoc-documents <file.md>... [options]

     -o, --out <path>  the PDF (one input) or a directory (several);
                       default: <file>.pdf beside each input
     --png             ALSO write a PNG per page (<name>-1.png …, needs
                       poppler's pdftoppm)
     --html            ALSO write the composed HTML, to inspect
     --date <iso>      stamp a creation date (default none: same input,
                       same bytes)
     --templates       list the templates and their fields

   The front matter's `template:` picks the layout (worksheet, handout,
   formula-sheet, letterhead, official-letter, quotation, report,
   certificate). Images the body links are read from its directory.
   ============================================================ */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { buildDocument as buildHtml } from "@thichhoc-org/print";
import { PrintError } from "@thichhoc-org/print";
import { SpecError, TEMPLATES, composeDocument, openDocumentPrinter } from "../src/index.js";

const USAGE = "usage: thichhoc-documents <file.md>... [-o out.pdf|dir] [--png] [--html] [--date 2026-11-26] | --templates";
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

if (flag("-h", "--help")) {
  console.log(USAGE);
  process.exit(0);
}
if (flag("--templates")) {
  for (const t of Object.values(TEMPLATES)) {
    console.log(`${t.name.padEnd(16)} ${t.label}\n${"".padEnd(16)} fields: ${Object.keys(t.fields).join(", ")}${t.required.length ? `; required: ${t.required.join(", ")}` : ""}`);
  }
  process.exit(0);
}
const out = option("-o", "--out");
const date = option("--date");
const png = flag("--png");
const html = flag("--html");
if (!args.length) fail("no input file");
const unknown = args.find((a) => a.startsWith("-"));
if (unknown) fail(`unknown option ${unknown}`);
if (date && Number.isNaN(Date.parse(date))) fail(`--date: "${date}" is not a date`);

// pnpm --filter runs scripts inside the package; INIT_CWD is where the user typed.
const base = process.env.INIT_CWD ?? process.cwd();
const find = (p) => {
  for (const c of [resolve(base, p), resolve(process.cwd(), p)]) if (existsSync(c)) return c;
  fail(`${p}: no such file (looked in ${base})`);
};
const inputs = args.map(find);
const outDir = out && (inputs.length > 1 || (existsSync(resolve(base, out)) && statSync(resolve(base, out)).isDirectory())) ? resolve(base, out) : null;

const printer = await openDocumentPrinter();
let failed = 0;
try {
  for (const input of inputs) {
    const name = basename(input, extname(input));
    const where = relative(base, input);
    const file = outDir ? join(outDir, `${name}.pdf`) : out ? resolve(base, out) : join(dirname(input), `${name}.pdf`);
    try {
      const text = readFileSync(input, "utf8");
      const { pdf, pages, template } = await printer.render(text, { where, baseDir: dirname(input), date: date ? new Date(date) : undefined });
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, pdf);
      if (png) execFileSync("pdftoppm", ["-r", "96", "-png", file, file.replace(/\.pdf$/, "")]);
      if (html) {
        const composed = composeDocument(text, { where });
        writeFileSync(file.replace(/\.pdf$/, ".html"), buildHtml({ html: composed.html }, composed.options).html);
      }
      console.log(`✓ ${relative(base, file)}  ${template}, ${pages} ${pages === 1 ? "page" : "pages"}`);
    } catch (e) {
      failed++;
      if (e instanceof PrintError) console.error(`✗ ${where}:\n  ${e.problems.join("\n  ")}`);
      else if (e instanceof SpecError) console.error(`✗ ${e.message}`);
      else throw e;
    }
  }
} finally {
  await printer.close();
}
process.exit(failed ? 1 : 0);
