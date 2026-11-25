/* ============================================================
   print.js — exam documents → PDF on @thichhoc-org/print.

   The HTML comes from html.js, the template from print.css; the
   engine does pages, fonts, KaTeX, footers and metadata. This file
   adds what only an exam needs:

     · the choice-column layout pass (layout.js), run in Chromium
       before printing so it measures rendered widths;
     · the running footer "thichhoc.com · Mã đề 101 … Trang x/y";
     · the answer sheet appended to the paper on its own named page
       (its footer says "Phiếu trả lời", and the paper's Trang x/y
       counts the paper only);
     · duplex padding: the paper — and, after it, the sheet — fill
       an even number of pages, padded with "Trang này để trống." so
       the sheet is a leaf of its own that can be torn off.

   Padding needs the page count, which only a print knows, so a paper
   with a sheet or duplex is printed in two or three passes.
   ============================================================ */
import { existsSync, readFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { openPrinter } from "@thichhoc-org/print";
import { tokens } from "@thichhoc-org/tokens";
import { ExamError, assertExam } from "./validate.js";
import { blankPageHtml, footerText, keyHtml, normalizeExam, paperHtml, sheetHtml, subjectText } from "./html.js";
import { layoutChoices } from "./layout.js";

/** The printed documents. */
export const KINDS = ["paper", "sheet", "key", "solutions"];

const PRINT_CSS = readFileSync(new URL("./print.css", import.meta.url), "utf8");
const cssString = (s) => `"${String(s).replace(/[\\"]/g, "\\$&")}"`;

/** The printed text width of a page format, from the page tokens. */
function textWidth(format = "a4") {
  const p = tokens.page[format];
  return `${p.width - p.margin[1] - p.margin[3]}${p.unit}`;
}

/* The sheet's own footer: no Trang x/y (it counts the paper), its name on
   the outside edge — mirrored on left-hand pages when printed duplex, as the
   engine does for the main footer. */
function sheetPageCss(exam, duplex) {
  const left = cssString(footerText(exam));
  const name = cssString("Phiếu trả lời");
  const rules = [`@page ex-sheet { @bottom-left { content: ${left}; } @bottom-right { content: ${name}; } }`];
  if (duplex) rules.push(`@page ex-sheet:left { @bottom-left { content: ${name}; } @bottom-right { content: ${left}; } }`);
  return rules.join("\n");
}

/** Figures must be files beside the exam: print never reaches the network. */
function figureProblems(exam, baseDir) {
  const problems = [];
  exam.parts.forEach((part, pi) =>
    part.questions.forEach((q, qi) =>
      (q.figures ?? []).forEach((f, fi) => {
        const path = `parts[${pi}].questions[${qi}] (Câu ${q.n}).figures[${fi}].src`;
        if (/^https:/i.test(f.src)) {
          problems.push({ path, message: `"${f.src}" is a URL; download it beside the exam first (print never fetches from the network)` });
        } else if (baseDir) {
          const root = resolve(baseDir);
          const file = resolve(root, f.src);
          if (!file.startsWith(root + sep)) problems.push({ path, message: `"${f.src}" points outside the exam's folder` });
          else if (!existsSync(file)) problems.push({ path, message: `"${f.src}" not found in ${baseDir}` });
        }
      }),
    ),
  );
  return problems;
}

const TITLES = {
  paper: (e) => e.title,
  solutions: (e) => `${e.title} — Lời giải`,
  key: (e) => `${e.title} — Đáp án`,
  sheet: (e) => `Phiếu trả lời — ${e.title}`,
};

/**
 * Print one document of an exam. `kind`: paper | sheet | key | solutions.
 * Options: baseDir (where figures are, normally the exam file's folder),
 * printer (an open @thichhoc-org/print printer, for batches), date.
 * Returns { pdf, pages, title, warnings }.
 */
export async function renderExamPdf(exam, kind = "paper", options = {}) {
  if (!KINDS.includes(kind)) throw new ExamError(`unknown document "${kind}" — use one of ${KINDS.join(", ")}`);
  assertExam(exam);
  const e = normalizeExam(exam);
  const figures = kind === "paper" || kind === "solutions" ? figureProblems(e, options.baseDir) : [];
  if (figures.length) throw new ExamError("the exam's figures cannot be printed:", figures);

  const own = !options.printer;
  const printer = options.printer ?? (await openPrinter());
  const warnings = [];
  const duplex = kind === "paper" && e.print.duplex;
  const base = {
    format: "a4",
    title: TITLES[kind](e),
    subject: subjectText(e),
    keywords: [e.subject, e.grade ? `lớp ${e.grade}` : "", e.code ? `mã đề ${e.code}` : ""].filter(Boolean),
    baseDir: options.baseDir,
    date: options.date,
    duplex,
    css: `:root { --ex-text-width: ${textWidth("a4")}; }\n${PRINT_CSS}\n${sheetPageCss(e, duplex)}`,
    prepare: layoutChoices,
    footer: { left: footerText(e), right: "Trang {page}/{pages}" },
  };
  const print = (html, extra = {}) => printer.print({ html }, { ...base, ...extra });

  try {
    if (kind === "key") return { ...(await print(keyHtml(e, { warnings }))), warnings };
    if (kind === "sheet") return { ...(await print(sheetHtml(e, { standalone: true }))), warnings };
    if (kind === "solutions") return { ...(await print(paperHtml(e, { solutions: true, warnings }))), warnings };

    const sheet = e.print.answerSheet;
    const paper = paperHtml(e, { sheet, warnings });
    const first = await print(paper);
    const padPaper = duplex && first.pages % 2 === 1;
    if (!sheet && !padPaper) return { ...first, warnings };
    const paperPages = first.pages + (padPaper ? 1 : 0);
    const body = paper + (padPaper ? blankPageHtml() : "");
    if (!sheet) return { ...(await print(body)), warnings };

    // Trang x/y counts the paper; the sheet pages carry their own footer.
    const footer = { left: footerText(e), right: `Trang {page}/${paperPages}` };
    const withSheet = body + sheetHtml(e);
    const second = await print(withSheet, { footer });
    if (!duplex || (second.pages - paperPages) % 2 === 0) return { ...second, warnings };
    return { ...(await print(withSheet + blankPageHtml({ sheet: true }), { footer })), warnings };
  } finally {
    if (own) await printer.close();
  }
}

/** Print several documents of one exam with one Chromium. Returns { [kind]: result }. */
export async function renderExamPdfs(exam, kinds = KINDS, options = {}) {
  const own = !options.printer;
  const printer = options.printer ?? (await openPrinter());
  try {
    const out = {};
    for (const kind of kinds) out[kind] = await renderExamPdf(exam, kind, { ...options, printer });
    return out;
  } finally {
    if (own) await printer.close();
  }
}
