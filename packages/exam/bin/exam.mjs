#!/usr/bin/env node
/* ============================================================
   thichhoc-exam — an exam JSON file → its documents.

     thichhoc-exam <command> <exam.json> [options]

     validate    check the file against the schema; print every problem
     paper       Đề (with the phiếu trả lời when print.answerSheet)  → PDF
     sheet       Phiếu trả lời                                      → PDF
     key         Đáp án                                             → PDF
     solutions   Lời giải: the paper with a solution after each Câu → PDF
     html        the paper as one static web page                   → HTML
     all         every one of the above into a folder

     -o, --out <path>     the output file (for all: a folder); default
                          beside the input: <name>.<command>.pdf / .html
     --date <iso>         stamp a PDF creation date (default none: same
                          input, same bytes)
     --asset-base <url>   html: prefix for relative figure paths
     --solutions          html: include the Lời giải blocks

   Figures are read from the exam file's folder; nothing is fetched.
   ============================================================ */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { openPrinter, PrintError } from "@thichhoc-org/print";
import { ExamError, KINDS, examHtml, formatProblem, renderExamPdf, validateExam } from "../src/index.js";

const COMMANDS = ["validate", ...KINDS, "html", "all"];
const USAGE = `usage: thichhoc-exam <${COMMANDS.join("|")}> <exam.json> [-o out] [--date 2026-11-26]
       [--asset-base url] [--solutions]`;

const args = process.argv.slice(2);
const fail = (msg) => {
  console.error(`${msg}\n${USAGE}`);
  process.exit(2);
};
const option = (...names) => {
  const i = args.findIndex((a) => names.includes(a));
  if (i === -1) return null;
  if (args[i + 1] === undefined) fail(`${args[i]} needs a value`);
  return args.splice(i, 2)[1];
};
const flag = (name) => {
  const i = args.indexOf(name);
  return i !== -1 && Boolean(args.splice(i, 1));
};

if (flag("-h") || flag("--help")) {
  console.log(USAGE);
  process.exit(0);
}
const out = option("-o", "--out");
const date = option("--date");
const assetBase = option("--asset-base");
const solutions = flag("--solutions");
if (args.length !== 2 || args.some((a) => a.startsWith("-"))) fail(args.find((a) => a.startsWith("-")) ? `unknown option ${args.find((a) => a.startsWith("-"))}` : "need a command and an exam file");
const [command, file] = args;
if (!COMMANDS.includes(command)) fail(`unknown command "${command}"`);
if (date && Number.isNaN(Date.parse(date))) fail(`--date: "${date}" is not a date`);

// pnpm --filter runs scripts inside the package; INIT_CWD is where the user typed.
const base = process.env.INIT_CWD ?? process.cwd();
const input = [resolve(base, file), resolve(process.cwd(), file)].find(existsSync) ?? fail(`${file}: no such file`);
let exam;
try {
  exam = JSON.parse(readFileSync(input, "utf8"));
} catch (e) {
  console.error(`✗ ${relative(base, input)}: not JSON — ${e.message}`);
  process.exit(1);
}

const { valid, problems } = validateExam(exam);
if (!valid) {
  console.error(`✗ ${relative(base, input)}: ${problems.length} ${problems.length === 1 ? "problem" : "problems"}\n  ${problems.map(formatProblem).join("\n  ")}`);
  process.exit(1);
}
if (command === "validate") {
  console.log(`✓ ${relative(base, input)} is a valid exam`);
  process.exit(0);
}

const name = basename(input).replace(/\.json$/i, "");
const target = (kind, ext) => (command === "all" ? join(resolve(base, out ?? dirname(input)), `${name}.${kind}.${ext}`) : out ? resolve(base, out) : join(dirname(input), `${name}.${kind}.${ext}`));
const write = (path, data, note) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
  console.log(`✓ ${relative(base, path)}  ${note}`);
};

try {
  const kinds = command === "all" ? KINDS : KINDS.includes(command) ? [command] : [];
  if (kinds.length) {
    const printer = await openPrinter();
    try {
      for (const kind of kinds) {
        const r = await renderExamPdf(exam, kind, { printer, baseDir: dirname(input), date: date ? new Date(date) : undefined });
        write(target(kind, "pdf"), r.pdf, `${r.pages} ${r.pages === 1 ? "page" : "pages"}`);
        for (const w of r.warnings) console.warn(`  ! ${w}`);
      }
    } finally {
      await printer.close();
    }
  }
  if (command === "html" || command === "all") {
    const path = target("paper", "html");
    const html = examHtml(exam, { solutions, assetBase: assetBase ?? (relative(dirname(path), dirname(input)) || undefined) });
    write(path, html, "static web page");
  }
} catch (e) {
  if (e instanceof ExamError || e instanceof PrintError) {
    console.error(`✗ ${relative(base, input)}:\n  ${e instanceof ExamError ? e.problems.map(formatProblem).join("\n  ") || e.message : e.problems.join("\n  ")}`);
    process.exit(1);
  }
  throw e;
}
