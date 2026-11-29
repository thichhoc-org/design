/* ============================================================
   html.js — an exam document → HTML, for paper and for screen.

   One set of builders draws every document (docs/exam.md):

     paper       Đề: header, candidate line, Lưu ý box, parts,
                 questions with their answer areas, — HẾT —
     solutions   Lời giải: the paper with a solution block after
                 each question
     sheet       Phiếu trả lời: bubbles, Đúng/Sai grids, short-answer
                 cells with bubble columns, Mã đề boxes
     key         Đáp án: a compact table per part

   `mode: "print"` writes what the print stylesheet (print.css) lays
   out on A4; `mode: "screen"` the static web paper (screen.css): no
   candidate line, no end mark, no ruled lines, MathML-only maths.
   Everything here is a pure string function: no browser, no files.
   ============================================================ */
import { formatNumber, renderMarkdown, typeset } from "@thichhoc-org/markdown";
import { lockupSvg } from "@thichhoc-org/brand";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* ---------- the document with its defaults ---------- */

/** A copy of the exam with the schema's defaults filled in. */
export function normalizeExam(exam) {
  const e = structuredClone(exam);
  e.issuer ??= "Đề luyện tập";
  e.print = { candidateLine: true, answerSheet: false, duplex: false, ...e.print };
  for (const part of e.parts) {
    for (const q of part.questions) {
      for (const f of q.figures ?? []) f.placement ??= "below";
      if (q.type === "short_answer") q.answerFormat = { cells: 4, charset: "number", ...q.answerFormat };
    }
  }
  return e;
}

/** "PHẦN I" → "PHẦN I." (the label as printed before the heading). */
const labelText = (label) => (/[.:]$/.test(label.trim()) ? label.trim() : `${label.trim()}.`);
const points = (p) => `${formatNumber(p)} điểm`;

/** The left footer text: "thichhoc.com · Mã đề 101". */
export function footerText(exam) {
  return exam.code ? `thichhoc.com · Mã đề ${exam.code}` : "thichhoc.com";
}

/** The duration line: "Thời gian làm bài: 90 phút (không kể thời gian phát đề)". */
export function durationText(exam) {
  if (!exam.durationMinutes) return "";
  return `Thời gian làm bài: ${exam.durationMinutes} phút${exam.durationNote ? ` (${exam.durationNote})` : ""}`;
}

/** "Môn Toán · Lớp 12". */
export function subjectText(exam) {
  return [`Môn ${exam.subject}`, exam.grade ? `Lớp ${exam.grade}` : ""].filter(Boolean).join(" · ");
}

/* ---------- context ---------- */

/**
 * mode: "print" | "screen"; math: KaTeX output; src(url): where a figure is
 * loaded from; sheet: the paper comes with an answer sheet (short answers
 * go there); solutions: draw the Lời giải blocks.
 */
function context(options = {}) {
  const mode = options.mode ?? "print";
  return {
    mode,
    math: mode === "screen" ? "mathml" : "htmlAndMathml",
    src: options.src ?? ((s) => s),
    sheet: Boolean(options.sheet),
    solutions: Boolean(options.solutions),
    warnings: options.warnings ?? [],
  };
}

const md = (text, ctx) => renderMarkdown(text, { strict: true, mathOutput: ctx.math }).trim();
const mdInline = (text, ctx) => renderMarkdown(text, { strict: true, inline: true, mathOutput: ctx.math });

/* The question label runs in with the first paragraph of the stem. */
function runIn(html, label) {
  return html.startsWith("<p>") ? `<p>${label} ${html.slice(3)}` : `<p>${label}</p>\n${html}`;
}

/* ---------- header ---------- */

function lockup(ctx) {
  const light = lockupSvg({ theme: "light", height: 40, title: "thichhoc.com", idSuffix: "ex-l" });
  if (ctx.mode === "print") return `<div class="ex-lockup">${light}</div>`;
  // On screen the dark scheme gets the dark lockup (the stylesheet shows one).
  const dark = lockupSvg({ theme: "dark", height: 40, title: "thichhoc.com", idSuffix: "ex-d" });
  return `<div class="ex-lockup ex-lockup--light">${light}</div><div class="ex-lockup ex-lockup--dark">${dark}</div>`;
}

/** "Năm học 2026 – 2027" from "2026-2027". */
const schoolYearText = (exam) => (exam.schoolYear ? `Năm học ${exam.schoolYear.replace(/\s*[-–]\s*/, " – ")}` : "");

/**
 * The header (docs/exam.md §1): a top row with the lockup on the left and
 * who set the paper on the right (issuer, school year), then the title
 * block centred under it (kind · subject · grade, the title, duration and
 * Mã đề) and the heavy rule. The logo never shares a row with the title,
 * so a long title has the full width. `kind` ("Lời giải", "Đáp án") leads
 * the line above the title on the derived documents; `heading` is the
 * title's element.
 */
function header(exam, ctx, { kind = "", heading = "h1", title = exam.title } = {}) {
  const year = schoolYearText(exam);
  const eyebrow = [kind, subjectText(exam)].filter(Boolean).join(" · ");
  const meta = [
    exam.durationMinutes ? `<span>${esc(typeset(durationText(exam)))}</span>` : "",
    exam.code ? `<span class="ex-head__code">Mã đề <span class="ex-code">${esc(exam.code)}</span></span>` : "",
  ].filter(Boolean);
  return [
    '<header class="ex-head">',
    '<div class="ex-head__top">',
    `<div class="ex-head__brand">${lockup(ctx)}</div>`,
    `<div class="ex-head__by"><p class="ex-head__issuer">${esc(typeset(exam.issuer))}</p>` +
      (year ? `<p class="ex-head__year">${esc(year)}</p>` : "") +
      "</div>",
    "</div>",
    '<div class="ex-head__main">',
    `<p class="ex-head__kind">${esc(typeset(eyebrow))}</p>`,
    `<${heading} class="ex-head__title">${esc(typeset(title))}</${heading}>`,
    meta.length ? `<p class="ex-head__meta">${meta.join('<span class="ex-head__sep" aria-hidden="true"> · </span>')}</p>` : "",
    "</div>",
    "</header>",
  ]
    .filter(Boolean)
    .join("\n");
}

function candidateLine() {
  return [
    '<div class="ex-candidate">',
    '<span class="ex-candidate__label">Họ và tên:</span><span class="ex-fill"></span>',
    '<span class="ex-candidate__label">Số báo danh:</span><span class="ex-fill ex-fill--short"></span>',
    "</div>",
  ].join("");
}

function instructions(exam, ctx) {
  if (!exam.instructions) return "";
  return `<section class="ex-note" aria-label="Lưu ý"><p class="ex-note__title">Lưu ý</p>\n${md(exam.instructions, ctx)}\n</section>`;
}

/* ---------- questions ---------- */

function figureHtml(f, ctx) {
  const width = f.width ?? (f.placement === "right" ? 0.4 : undefined);
  const style = width ? ` style="--ex-fig-w: ${width}"` : "";
  const caption = f.caption ? `<figcaption>${esc(typeset(f.caption))}</figcaption>` : "";
  return `<figure class="ex-fig ex-fig--${f.placement}"${style}><img src="${esc(ctx.src(f.src))}" alt="${esc(f.alt)}">${caption}</figure>`;
}

function choicesHtml(q, ctx) {
  const items = q.choices.map(
    (c) => `<li class="ex-choice"><span class="ex-key">${c.key}.</span><span class="ex-choice__text">${mdInline(c.text, ctx)}</span></li>`,
  );
  // data-cols is set from measured widths (layout.js); 1 is always safe.
  return `<ol class="ex-choices" data-cols="1">\n${items.join("\n")}\n</ol>`;
}

function statementsHtml(q, ctx) {
  const rows = q.statements.map(
    (s) =>
      `<tr><td class="ex-tf__text"><span class="ex-key">${s.key})</span> ${mdInline(s.text, ctx)}</td>` +
      `<td class="ex-tf__mark"><span class="ex-box" role="img" aria-label="Đúng, ý ${s.key}"></span></td>` +
      `<td class="ex-tf__mark"><span class="ex-box" role="img" aria-label="Sai, ý ${s.key}"></span></td></tr>`,
  );
  return [
    '<table class="ex-tf">',
    '<thead><tr><th scope="col" class="ex-tf__text">Mệnh đề</th><th scope="col">Đúng</th><th scope="col">Sai</th></tr></thead>',
    `<tbody>\n${rows.join("\n")}\n</tbody>`,
    "</table>",
  ].join("\n");
}

function cellsHtml(q) {
  const n = q.answerFormat.cells;
  const cells = Array.from({ length: n }, () => '<span class="ex-cell"></span>').join("");
  return `<div class="ex-cells"><span class="ex-cells__label">Đáp số:</span><span class="ex-cells__row" role="img" aria-label="${n} ô ghi đáp số">${cells}</span></div>`;
}

function subpartsHtml(q, ctx) {
  const items = q.subparts.map(
    (s) =>
      `<li><span class="ex-key">${esc(s.key)})</span> <span class="ex-sub__text">${mdInline(s.text, ctx)}${s.points ? ` <span class="ex-pts">(${points(s.points)})</span>` : ""}</span></li>`,
  );
  return `<ol class="ex-sub">\n${items.join("\n")}\n</ol>`;
}

function linesHtml(n) {
  return `<div class="ex-lines" aria-hidden="true">${'<span class="ex-line"></span>'.repeat(n)}</div>`;
}

/** The key of one question in words: "A", "a) Đúng · b) Sai …", "4". "" when there is none. */
export function answerText(q) {
  if (q.type === "mcq") return q.answer ?? "";
  if (q.type === "true_false") {
    if (!q.answer) return "";
    return q.statements.map((s) => `${s.key}) ${s.key in q.answer ? (q.answer[s.key] ? "Đúng" : "Sai") : "—"}`).join(" · ");
  }
  if (q.type === "short_answer") return q.answer ?? "";
  return "";
}

function solutionHtml(q, ctx) {
  const key = answerText(q);
  const accept = q.type === "short_answer" && q.accept?.length ? ` (chấp nhận: ${q.accept.map(esc).join("; ")})` : "";
  const body = [
    key ? `<p class="ex-sol__key"><span class="ex-sol__label">Đáp án:</span> <strong>${esc(key)}</strong>${accept}</p>` : "",
    q.solution ? md(q.solution, ctx) : "",
  ].filter(Boolean);
  if (!body.length) return "";
  return `<aside class="ex-sol" aria-label="Lời giải câu ${q.n}"><p class="ex-sol__title">Lời giải</p>\n${body.join("\n")}\n</aside>`;
}

function questionHtml(q, ctx) {
  const pts = q.points ? ` <span class="ex-pts">(${points(q.points)})</span>` : "";
  const label = `<span class="ex-n">Câu&nbsp;${q.n}.</span>${pts}`;
  const stem = runIn(md(q.stem, ctx), label);
  const right = (q.figures ?? []).filter((f) => f.placement === "right");
  const below = (q.figures ?? []).filter((f) => f.placement === "below");

  const main = right.length
    ? `<div class="ex-q__main ex-q__main--aside" style="--ex-fig-w: ${Math.max(...right.map((f) => f.width ?? 0.4))}"><div class="ex-q__stem">\n${stem}\n</div><div class="ex-q__aside">${right.map((f) => figureHtml({ ...f, width: 1 }, ctx)).join("")}</div></div>`
    : `<div class="ex-q__stem">\n${stem}\n</div>`;

  const area = [];
  if (below.length) area.push(`<div class="ex-figs">${below.map((f) => figureHtml(f, ctx)).join("")}</div>`);
  if (q.type === "mcq") area.push(choicesHtml(q, ctx));
  if (q.type === "true_false") area.push(statementsHtml(q, ctx));
  if (q.type === "short_answer") {
    area.push(ctx.mode === "print" && ctx.sheet ? '<p class="ex-hint">Học sinh ghi kết quả vào phiếu trả lời.</p>' : cellsHtml(q));
  }
  if (q.type === "essay") {
    if (q.subparts?.length) area.push(subpartsHtml(q, ctx));
    if (ctx.mode === "print" && !ctx.solutions && q.answerLines) area.push(linesHtml(q.answerLines));
  }
  if (ctx.solutions) area.push(solutionHtml(q, ctx));

  return [`<div class="ex-q th-keep" id="cau-${q.n}" data-type="${q.type}">`, main, ...area.filter(Boolean), "</div>"].join("\n");
}

function partHtml(part, pi, ctx) {
  const id = `phan-${pi + 1}`;
  const head = `<h2 class="ex-part__head" id="${id}"><span class="ex-part__label">${esc(labelText(part.label))}</span>${part.heading ? ` <span class="ex-part__heading">${esc(typeset(part.heading))}</span>` : ""}</h2>`;
  const note = part.note ? `<div class="ex-part__note">${md(part.note, ctx)}</div>` : "";
  const [first, ...rest] = part.questions.map((q) => questionHtml(q, ctx));
  // The heading and note keep with the first question: they move together.
  return [
    `<section class="ex-part" aria-labelledby="${id}">`,
    `<div class="ex-part__intro th-keep">\n${head}\n${note}\n${first}\n</div>`,
    ...rest,
    "</section>",
  ].join("\n");
}

/* ---------- documents ---------- */

/**
 * The paper (đề) or, with solutions: true, the solutions (lời giải), as an
 * <article>. Options: mode, src, sheet, solutions, warnings.
 */
export function paperHtml(exam, options = {}) {
  const ctx = context(options);
  const e = exam;
  const print = ctx.mode === "print";
  return [
    `<article class="ex ex--${ctx.solutions ? "solutions" : "paper"} ex--${ctx.mode}" lang="vi">`,
    header(e, ctx, { kind: ctx.solutions ? "Lời giải" : "" }),
    print && !ctx.solutions && e.print.candidateLine ? candidateLine() : "",
    ctx.solutions ? "" : instructions(e, ctx),
    ...e.parts.map((p, i) => partHtml(p, i, ctx)),
    print ? '<p class="ex-end">— HẾT —</p>' : "",
    "</article>",
  ]
    .filter(Boolean)
    .join("\n");
}

/** A page left blank on purpose (duplex padding). */
export function blankPageHtml({ sheet = false } = {}) {
  return `<section class="ex-blank${sheet ? " ex-sheet-page" : ""}"><p>Trang này để trống.</p></section>`;
}

/* ---------- answer sheet ---------- */

const bubble = (label, aria) => `<span class="ex-bubble"${aria ? ` aria-label="${esc(aria)}"` : ""}>${esc(label)}</span>`;
const DIGITS = "0123456789".split("");

function codeBoxes(exam) {
  const code = exam.code ?? "";
  const n = Math.max(code.length, 3);
  const numeric = !code || /^\d+$/.test(code);
  const cols = Array.from(
    { length: n },
    (_, i) => `<div class="ex-col"><span class="ex-cell"></span>${numeric ? DIGITS.map((d) => bubble(d, `Mã đề, chữ số ${i + 1}: ${d}`)).join("") : ""}</div>`,
  );
  return `<div class="ex-codebox"><h3 class="ex-sheet__head">Mã đề</h3><div class="ex-codebox__cols">${cols.join("")}</div></div>`;
}

function sheetMcq(questions) {
  const keys = "ABCDEF".slice(0, Math.max(...questions.map((q) => q.choices.length)));
  const columns = [];
  for (let i = 0; i < questions.length; i += 10) {
    const rows = questions.slice(i, i + 10).map((q) => {
      const own = q.choices.map((c) => c.key);
      const cells = [...keys].map((k) => (own.includes(k) ? bubble(k, `Câu ${q.n}, phương án ${k}`) : '<span class="ex-bubble ex-bubble--none"></span>'));
      return `<div class="ex-row"><span class="ex-row__n">${q.n}</span>${cells.join("")}</div>`;
    });
    columns.push(`<div class="ex-mcq__col">${rows.join("")}</div>`);
  }
  return `<div class="ex-mcq">${columns.join("")}</div>`;
}

function sheetTrueFalse(questions) {
  const blocks = questions.map((q) => {
    const rows = q.statements.map(
      (s) => `<div class="ex-row"><span class="ex-row__n">${s.key})</span>${bubble("Đ", `Câu ${q.n} ý ${s.key}: Đúng`)}${bubble("S", `Câu ${q.n} ý ${s.key}: Sai`)}</div>`,
    );
    return `<div class="ex-tfq"><p class="ex-tfq__n">Câu ${q.n}</p><div class="ex-row ex-row--head"><span class="ex-row__n"></span><span class="ex-tfq__h">Đúng</span><span class="ex-tfq__h">Sai</span></div>${rows.join("")}</div>`;
  });
  return `<div class="ex-tfs">${blocks.join("")}</div>`;
}

function sheetShort(questions) {
  const blocks = questions.map((q) => {
    const { cells, charset } = q.answerFormat;
    const marks = charset === "number" ? ["-", ",", ...DIGITS] : [];
    const cols = Array.from(
      { length: cells },
      (_, i) => `<div class="ex-col"><span class="ex-cell"></span>${marks.map((m) => bubble(m, `Câu ${q.n}, ô ${i + 1}: ${m === "-" ? "dấu trừ" : m === "," ? "dấu phẩy" : m}`)).join("")}</div>`,
    );
    return `<div class="ex-saq"><p class="ex-saq__n">Câu ${q.n}</p><div class="ex-saq__cols">${cols.join("")}</div></div>`;
  });
  return `<div class="ex-saqs">${blocks.join("")}</div>`;
}

/** The parts the sheet has rows for: every part with a question a pencil can answer. */
function sheetParts(exam) {
  return exam.parts
    .map((part) => ({
      part,
      mcq: part.questions.filter((q) => q.type === "mcq"),
      tf: part.questions.filter((q) => q.type === "true_false"),
      sa: part.questions.filter((q) => q.type === "short_answer"),
    }))
    .filter((p) => p.mcq.length + p.tf.length + p.sa.length);
}

/**
 * The answer sheet (phiếu trả lời) as a <section>. `standalone` makes its
 * title the document's h1 (a sheet printed on its own).
 */
export function sheetHtml(exam, options = {}) {
  const ctx = context({ ...options, mode: "print" });
  const heading = options.standalone ? "h1" : "h2";
  const parts = sheetParts(exam).map(({ part, mcq, tf, sa }) =>
    [
      '<section class="ex-sheet__part th-keep">',
      // The label only, as on the 2025 sheet: the paper carries the heading.
      `<h3 class="ex-sheet__head"><span class="ex-part__label">${esc(part.label.trim().replace(/[.:]$/, ""))}</span></h3>`,
      mcq.length ? sheetMcq(mcq) : "",
      tf.length ? sheetTrueFalse(tf) : "",
      sa.length ? sheetShort(sa) : "",
      "</section>",
    ]
      .filter(Boolean)
      .join("\n"),
  );
  return [
    '<section class="ex ex--sheet ex-sheet-page" lang="vi" aria-label="Phiếu trả lời">',
    header(exam, ctx, { kind: exam.title, heading, title: "Phiếu trả lời" }).replace("ex-head\"", "ex-head ex-head--sheet\""),
    '<div class="ex-sheet__id">',
    '<div class="ex-sheet__who">',
    '<p class="ex-sheet__line"><span>Họ và tên:</span><span class="ex-fill"></span></p>',
    '<p class="ex-sheet__line"><span>Số báo danh:</span><span class="ex-fill"></span></p>',
    '<p class="ex-hint">Dùng bút chì tô kín một ô tròn cho mỗi lựa chọn. Viết mã đề vào các ô rồi tô các chữ số tương ứng.</p>',
    "</div>",
    "</div>",
    `<div class="ex-sheet__parts">\n${codeBoxes(exam)}\n${parts.join("\n")}\n</div>`,
    "</section>",
  ].join("\n");
}

/* ---------- key ---------- */

function keyMcq(questions) {
  const tables = [];
  for (let i = 0; i < questions.length; i += 10) {
    const chunk = questions.slice(i, i + 10);
    tables.push(
      `<table class="ex-keytab ex-keytab--mcq"><tbody>` +
        `<tr><th scope="row">Câu</th>${chunk.map((q) => `<td>${q.n}</td>`).join("")}</tr>` +
        `<tr><th scope="row">Đáp án</th>${chunk.map((q) => `<td class="ex-keytab__a">${esc(q.answer ?? "—")}</td>`).join("")}</tr>` +
        `</tbody></table>`,
    );
  }
  return tables.join("\n");
}

function keyTrueFalse(questions) {
  const rows = questions.map((q) => {
    const marks = q.statements.map(
      (s) => `<span class="ex-keytab__tf"><span>${s.key}</span> <strong>${!q.answer || !(s.key in q.answer) ? "—" : q.answer[s.key] ? "Đ" : "S"}</strong></span>`,
    );
    return `<tr><td>${q.n}</td><td>${marks.join(" ")}</td></tr>`;
  });
  return `<table class="ex-keytab"><thead><tr><th scope="col">Câu</th><th scope="col">Đáp án (Đ: đúng, S: sai)</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

function keyShort(questions) {
  const rows = questions.map(
    (q) => `<tr><td>${q.n}</td><td class="ex-keytab__a">${esc(q.answer ?? "—")}</td><td>${(q.accept ?? []).map(esc).join("; ")}</td></tr>`,
  );
  return `<table class="ex-keytab"><thead><tr><th scope="col">Câu</th><th scope="col">Đáp án</th><th scope="col">Cũng chấp nhận</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

/** The key (đáp án) as an <article>. Questions without a key show "—" and are listed in warnings. */
export function keyHtml(exam, options = {}) {
  const ctx = context({ ...options, mode: "print" });
  const missing = exam.parts.flatMap((p) =>
    p.questions.filter((q) => q.type !== "essay" && (q.answer === undefined || (q.type === "true_false" && !answerText(q)))).map((q) => q.n),
  );
  if (missing.length) ctx.warnings.push(`key: no answer for Câu ${missing.join(", ")}`);
  const sections = exam.parts.map((part, pi) => {
    const of = (t) => part.questions.filter((q) => q.type === t);
    const essays = of("essay");
    return [
      `<section class="ex-keypart th-keep" aria-labelledby="dap-an-${pi + 1}">`,
      `<h2 class="ex-part__head" id="dap-an-${pi + 1}"><span class="ex-part__label">${esc(labelText(part.label))}</span>${part.heading ? ` <span class="ex-part__heading">${esc(typeset(part.heading))}</span>` : ""}</h2>`,
      of("mcq").length ? keyMcq(of("mcq")) : "",
      of("true_false").length ? keyTrueFalse(of("true_false")) : "",
      of("short_answer").length ? keyShort(of("short_answer")) : "",
      essays.length ? `<p class="ex-hint">${esc(typeset(`Câu ${essays.map((q) => q.n).join(", ")}: chấm theo lời giải.`))}</p>` : "",
      "</section>",
    ]
      .filter(Boolean)
      .join("\n");
  });
  return [`<article class="ex ex--key ex--print" lang="vi">`, header(exam, ctx, { kind: "Đáp án" }), ...sections, "</article>"].join("\n");
}
