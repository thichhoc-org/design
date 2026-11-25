/* ============================================================
   examples.mjs — render every exam in examples/ into examples/out/:
   the paper, sheet, key and solutions as PDF plus one PNG per page,
   and the static web paper as HTML. The outputs are committed, so a
   change to the renderer shows up in review as changed pictures.

     pnpm --filter @thichhoc-org/exam examples

   Needs Playwright's Chromium (like test:pdf) and poppler's pdftoppm
   for the PNGs (brew install poppler / apt install poppler-utils).
   ============================================================ */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { openPrinter } from "@thichhoc-org/print";
import { KINDS, examHtml, renderExamPdf } from "../src/index.js";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXAMPLES = join(PKG, "examples");
const OUT = join(EXAMPLES, "out");
const DPI = 80; // enough to read a page in review, small enough to commit

try {
  execFileSync("pdftoppm", ["-v"], { stdio: "ignore" });
} catch {
  console.error("pdftoppm not found: install poppler (brew install poppler / apt install poppler-utils)");
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const printer = await openPrinter();
try {
  for (const file of readdirSync(EXAMPLES).filter((f) => f.endsWith(".json"))) {
    const name = file.replace(/\.json$/, "");
    const exam = JSON.parse(readFileSync(join(EXAMPLES, file), "utf8"));
    for (const kind of KINDS) {
      const { pdf, pages, warnings } = await renderExamPdf(exam, kind, { printer, baseDir: EXAMPLES });
      const pdfPath = join(OUT, `${name}.${kind}.pdf`);
      writeFileSync(pdfPath, pdf);
      execFileSync("pdftoppm", ["-r", String(DPI), "-png", pdfPath, join(OUT, `${name}.${kind}`)]);
      console.log(`✓ ${name}.${kind}.pdf  ${pages} ${pages === 1 ? "page" : "pages"} + PNGs`);
      for (const w of warnings) console.warn(`  ! ${w}`);
    }
    writeFileSync(join(OUT, `${name}.paper.html`), examHtml(exam, { assetBase: ".." }));
    console.log(`✓ ${name}.paper.html`);
  }
} finally {
  await printer.close();
}
