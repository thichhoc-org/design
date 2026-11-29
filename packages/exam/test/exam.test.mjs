/* Browser-free tests: they run in CI. The PDFs themselves are covered by
   test/render.browser.mjs (`pnpm --filter @thichhoc-org/exam test:pdf`). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ExamError,
  answerText,
  assertExam,
  examHtml,
  examScreenCss,
  fromExamWeb,
  keyHtml,
  layoutScript,
  normalizeExam,
  paperHtml,
  parseTrueFalse,
  sheetHtml,
  validateExam,
} from "../src/index.js";
import { FIGURES } from "../scripts/figures.mjs";

const PKG = new URL("..", import.meta.url);
const EXAMPLE = JSON.parse(readFileSync(new URL("examples/toan-12-giua-ki-1.json", PKG), "utf8"));
const example = () => structuredClone(EXAMPLE);
const messages = (exam) => validateExam(exam).problems.map((p) => `${p.path}: ${p.message}`);
const count = (s, re) => (s.match(re) ?? []).length;

/* ---------- validation ---------- */

test("the reference exam is valid", () => {
  assert.deepEqual(validateExam(EXAMPLE), { valid: true, problems: [] });
});

test("schema errors point at the JSON path and name the question", () => {
  const e = example();
  delete e.parts[0].questions[0].choices;
  delete e.parts[0].questions[1].figures[0].alt;
  e.parts[1].questions[0].answer.g = true;
  e.colour = "teal";
  const m = messages(e);
  assert.ok(m.includes('exam: unknown property "colour"'), m.join("\n"));
  assert.ok(m.some((x) => /^parts\[0\]\.questions\[0\] \(Câu 1\): missing "choices" — an mcq question needs/.test(x)), m.join("\n"));
  assert.ok(m.some((x) => /^parts\[0\]\.questions\[1\] \(Câu 2\)\.figures\[0\]: missing "alt" — every figure needs alt text/.test(x)), m.join("\n"));
  assert.ok(m.some((x) => /^parts\[1\]\.questions\[0\] \(Câu 5\)\.answer\.g \(key\): must be one of/.test(x)), m.join("\n"));
  assert.ok(m.every((x) => !/must match "then" schema/.test(x)));
});

test("the rules a schema cannot say", () => {
  const e = example();
  e.parts[0].questions[0].answer = "E";
  e.parts[0].questions[3].n = 3;
  e.parts[0].questions[1].figures[0].width = 0.8;
  e.parts[0].questions[2].stem = "Tính $\\frac{1}{$.";
  e.parts[2].questions[0].answer = "12,345";
  e.parts[2].questions[0].accept = ["4.0"];
  e.parts[1].questions[0].choices = [];
  e.parts[1].questions[0].answer = { a: true };
  e.parts[3].questions[0].alt = 1;
  const m = messages(e);
  const has = (re) => assert.ok(m.some((x) => re.test(x)), `${re}\n${m.join("\n")}`);
  has(/Câu 1\)\.answer: "E" is not one of the choices \(A, B, C, D\)/);
  has(/\(Câu 3\): Câu 3 appears twice in PHẦN I/);
  has(/\(Câu 2\)\.figures\[0\]\.width: a figure beside the stem takes at most 0\.6/);
  has(/\(Câu 3\)\.stem: formula does not parse/);
  has(/\(Câu 6\)\.answer: "12,345" is 6 characters; the answer sheet has 4 cells/);
  has(/\(Câu 6\)\.accept\[0\]: "4\.0" uses characters a number answer cannot have/);
  has(/\(Câu 5\)\.choices: "choices" is not used by a true_false question/);
  has(/\(Câu 5\)\.answer: no answer for statement b\), c\), d\)/);
  has(/\(Câu 7\)\.alt: "alt" is not used by a essay question/);
});

test("assertExam throws ExamError listing every problem", () => {
  assert.throws(
    () => assertExam({ version: 1, title: "T", parts: [] }),
    (e) => e instanceof ExamError && e.problems.length === 2 && /missing "subject"/.test(e.message) && /parts: needs at least 1 item/.test(e.message),
  );
});

/* ---------- paper ---------- */

test("the paper: header, candidate line, Lưu ý, parts, — HẾT —", () => {
  const e = normalizeExam(example());
  const html = paperHtml(e, { sheet: true });
  assert.match(html, /<h1 class="ex-head__title">Đề luyện tập giữa kỳ I<\/h1>/);
  assert.match(html, /Môn Toán · Lớp 12/);
  // Top row: lockup left, who set it right; the title block under it, never beside the logo.
  assert.match(html, /<div class="ex-head__top">\n<div class="ex-head__brand">[\s\S]*?<\/div>\n<div class="ex-head__by"><p class="ex-head__issuer">Đề luyện tập<\/p><p class="ex-head__year">Năm học 2026 – 2027<\/p><\/div>/);
  assert.match(html, /<p class="ex-head__kind">Môn Toán · Lớp 12<\/p>/);
  assert.match(html, /Thời gian làm bài: 90[  ]phút \(không kể thời gian phát đề\)/);
  assert.match(html, /Mã đề <span class="ex-code">101<\/span>/);
  assert.match(html, /<svg[^>]*aria-label="thichhoc.com"/, "the lockup is inlined");
  assert.match(html, /Họ và tên:[\s\S]*Số báo danh:/);
  assert.match(html, /<p class="ex-note__title">Lưu ý<\/p>/);
  assert.equal(count(html, /<h2 class="ex-part__head"/g), 4);
  assert.match(html, /<span class="ex-part__label">PHẦN I\.<\/span>/);
  for (let n = 1; n <= 7; n++) assert.match(html, new RegExp(`<span class="ex-n">Câu&nbsp;${n}\\.</span>`));
  assert.match(html, /<p class="ex-end">— HẾT —<\/p>/);
  // Every question is kept whole; the part heading moves with its first question.
  assert.equal(count(html, /class="ex-q th-keep"/g), 7);
  assert.equal(count(html, /class="ex-part__intro th-keep"/g), 4);
});

test("answer areas per type", () => {
  const e = normalizeExam(example());
  const html = paperHtml(e, { sheet: true });
  assert.equal(count(html, /<ol class="ex-choices" data-cols="1">/g), 4, "layout.js picks the columns; 1 is the safe default");
  assert.match(html, /<li class="ex-choice"><span class="ex-key">A\.<\/span>/);
  assert.match(html, /<th scope="col">Đúng<\/th><th scope="col">Sai<\/th>/);
  assert.equal(count(html, /class="ex-box"/g), 8);
  assert.match(html, /Học sinh ghi kết quả vào phiếu trả lời\./);
  assert.equal(count(html, /class="ex-line"/g), 8, "answerLines");
  assert.match(html, /<span class="ex-pts">\(0,5 điểm\)<\/span>/);
  assert.match(html, /ex-q__main--aside" style="--ex-fig-w: 0.5"/);
  assert.match(html, /<img src="figures\/bbt-1.svg" alt="Bảng biến thiên/);
  // No sheet: short answers get their cells on the paper.
  const alone = paperHtml(e, { sheet: false });
  assert.equal(count(alone, /class="ex-cell"/g), 4);
  assert.doesNotMatch(alone, /Học sinh ghi kết quả/);
});

test("solutions: a Lời giải block with the key after each question", () => {
  const html = paperHtml(normalizeExam(example()), { solutions: true });
  assert.equal(count(html, /<aside class="ex-sol"/g), 7);
  assert.match(html, /<span class="ex-sol__label">Đáp án:<\/span> <strong>B<\/strong>/);
  assert.match(html, /<strong>a\) Đúng · b\) Đúng · c\) Sai · d\) Đúng<\/strong>/);
  assert.match(html, /<strong>4<\/strong> \(chấp nhận: 4,0\)/);
  assert.doesNotMatch(html, /Họ và tên/);
  assert.doesNotMatch(html, /class="ex-line"/, "no ruled lines in the solutions");
});

test("answerText", () => {
  const [p1, p2, p3, p4] = normalizeExam(example()).parts;
  assert.equal(answerText(p1.questions[0]), "B");
  assert.equal(answerText(p2.questions[0]), "a) Đúng · b) Đúng · c) Sai · d) Đúng");
  assert.equal(answerText(p3.questions[0]), "4");
  assert.equal(answerText(p4.questions[0]), "");
});

/* ---------- answer sheet and key ---------- */

test("the answer sheet: bubbles, Đúng/Sai grid, cells with bubble columns, Mã đề boxes", () => {
  const html = sheetHtml(normalizeExam(example()), { standalone: true });
  assert.match(html, /<h1 class="ex-head__title">Phiếu trả lời<\/h1>/);
  assert.equal(count(html, /aria-label="Câu \d+, phương án [A-D]"/g), 16, "4 MCQ × A–D");
  assert.equal(count(html, /aria-label="Câu 5 ý [a-d]: (Đúng|Sai)"/g), 8);
  assert.equal(count(html, /aria-label="Câu 6, ô \d: /g), 4 * 12, "4 cells × (-, ',', 0–9)");
  assert.equal(count(html, /aria-label="Mã đề, chữ số \d: \d"/g), 3 * 10);
  assert.doesNotMatch(html, /Câu 7/, "essays are written on separate sheets");
  assert.match(html, /class="ex ex--sheet ex-sheet-page"/, "its own named page");
});

test("an MCQ column holds 10 rows", () => {
  const e = example();
  const q = e.parts[0].questions[0];
  e.parts[0].questions = Array.from({ length: 23 }, (_, i) => ({ ...q, n: i + 1 }));
  e.parts.forEach((p, pi) => pi && p.questions.forEach((x, i) => (x.n = 24 + pi * 2 + i)));
  const html = sheetHtml(normalizeExam(e));
  assert.equal(count(html, /class="ex-mcq__col"/g), 3);
});

test("the key: a compact table per part; missing answers are warned about", () => {
  const warnings = [];
  const e = normalizeExam(example());
  delete e.parts[0].questions[2].answer;
  const html = keyHtml(e, { warnings });
  assert.match(html, /<p class="ex-head__kind">Đáp án · Môn Toán · Lớp 12<\/p>/);
  assert.match(html, /<td class="ex-keytab__a">B<\/td><td class="ex-keytab__a">A<\/td><td class="ex-keytab__a">—<\/td>/);
  assert.match(html, /<span>a<\/span> <strong>Đ<\/strong><\/span> <span class="ex-keytab__tf"><span>b<\/span> <strong>Đ<\/strong><\/span> <span class="ex-keytab__tf"><span>c<\/span> <strong>S<\/strong>/);
  assert.match(html, /<td class="ex-keytab__a">4<\/td><td>4,0<\/td>/);
  assert.match(html, /Câu[  ]7: chấm theo lời giải\./);
  assert.deepEqual(warnings, ["key: no answer for Câu 3"]);
});

/* ---------- static web paper ---------- */

test("static HTML: @thichhoc-org/css + screen styles, MathML only, no print furniture", () => {
  const html = examHtml(example(), { assetBase: "../" });
  assert.match(html, /^<!doctype html>\n<html lang="vi" data-theme="auto">/);
  assert.match(html, /<main class="th-reader">/);
  assert.match(html, /\.th-reader\{/, "@thichhoc-org/css is inlined");
  assert.match(html, /\.ex--screen \.ex-q \{/);
  assert.match(html, /@media \(width < 40rem\)/, "breakpoint from the tokens");
  assert.ok(count(html, /<math xmlns/g) > 20);
  assert.doesNotMatch(html, /katex-html|katex\.min\.css/, "no KaTeX HTML, CSS or fonts");
  assert.doesNotMatch(html, /Họ và tên|— HẾT —|class="ex-line"/);
  assert.match(html, /<img src="..\/figures\/bbt-1.svg"/);
  assert.match(html, /ex-lockup--dark/);
  assert.match(html, /<script>\n\(\(\) => \{/);
  assert.doesNotMatch(html, /undefined|NaN/);
  const fragment = examHtml(example(), { fragment: true });
  assert.match(fragment, /^<article class="ex ex--paper ex--screen"/);
  assert.match(examHtml(example(), { stylesheet: "/thichhoc.min.css", fonts: false }), /<link rel="stylesheet" href="\/thichhoc.min.css">/);
});

test("the layout script parses and needs no globals beyond the DOM", () => {
  assert.doesNotThrow(() => new Function(layoutScript()));
  assert.doesNotMatch(examScreenCss(), /--bp-/);
});

/* ---------- stylesheets hold no design values ---------- */

test("print.css and screen.css read tokens: no hex colours, no px or mm sizes", () => {
  for (const file of ["src/print.css", "src/screen.css"]) {
    const css = readFileSync(new URL(file, PKG), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i, `${file}: hex colour`);
    assert.doesNotMatch(css, /\b\d+(\.\d+)?(mm|cm|pt)\b/, `${file}: literal print size`);
    for (const m of css.matchAll(/\b(\d+(?:\.\d+)?)px\b/g)) assert.ok(Number(m[1]) <= 3, `${file}: ${m[0]} (only 1–3px strokes)`);
  }
});

/* ---------- figures ---------- */

test("the committed figures are what scripts/figures.mjs draws", () => {
  for (const [rel, draw] of Object.entries(FIGURES)) {
    const svg = draw();
    assert.equal(readFileSync(new URL(rel, PKG), "utf8"), svg, `${rel} is stale: run pnpm --filter @thichhoc-org/exam figures`);
    assert.doesNotMatch(svg, /<text/, "text is outlined");
    assert.match(svg, /role="img"/);
  }
});

/* ---------- exam-web adapter ---------- */

const CARD = {
  exam_id: "wd-123",
  title: "De_thi_GK1_Toan_12.pdf",
  org_header: "TRƯỜNG THPT CHU VĂN AN",
  subject: "Toán",
  grade: 12,
  exam_type: "giua_ki",
  school_year: "2025-2026",
  code: "132",
  duration: "Thời gian làm bài: 90 phút (không kể thời gian phát đề)",
  parts: [
    { index: 1, title: "PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn", questions: 3 },
    { index: 2, title: "PHẦN II. Câu trắc nghiệm đúng sai", questions: 1 },
    { index: 3, title: null, questions: 2 },
  ],
};
const ROWS = [
  { n: 1, label: "Phần I · Câu 1", type: "mcq", stem: "Cho $\\vec{AB}$.", choices: { B: "$2$", A: "$1$", C: "$3$", D: "$4$" }, answer: "B", status: "ok", figures: [{ file: "q1.png", url: "https://cdn.example.com/q1.png" }] },
  { n: 2, label: "Phần I · Câu 2", type: "mcq", stem: "Không đọc được", choices: {}, answer: null, status: "failed", problems: ["timeout"] },
  { n: 3, label: "Phần I · Câu 3", type: "mcq", stem: "Chọn", choices: { A: "x", B: "y", D: "z" }, answer: "D.", status: "needs_review", problems: ["unbalanced $"] },
  { n: 4, label: "Phần II · Câu 1", type: "true_false", stem: "Cho hàm số.", parts: ["Ý một", "Ý hai", "Ý ba", "Ý bốn"], choices: {}, answer: "a) Đ b) S c) Đ d) S", status: "ok" },
  { n: 5, label: "Phần III · Câu 1", type: "short_answer", stem: "Tính.", parts: [], choices: {}, answer: "2.5", status: "ok" },
  { n: 6, label: "Phần III · Câu 2", type: null, stem: "Chứng minh.", parts: ["Phần a", "Phần b"], choices: null, answer: "Xem hình", status: "ok", solution: "Ta có…" },
];

test("fromExamWeb: card fields, parts from labels, every type", () => {
  const { exam, warnings } = fromExamWeb(CARD, ROWS);
  assert.equal(exam.title, "Đề kiểm tra giữa kỳ", "v2 titles are file names: use the exam type");
  assert.equal(exam.issuer, "TRƯỜNG THPT CHU VĂN AN");
  assert.equal(exam.durationMinutes, 90);
  assert.equal(exam.durationNote, "không kể thời gian phát đề");
  assert.equal(exam.code, "132");
  assert.equal(exam.schoolYear, "2025-2026");
  assert.deepEqual(exam.parts.map((p) => [p.label, p.heading, p.questions.map((q) => q.n)]), [
    ["PHẦN I", "Câu trắc nghiệm nhiều phương án lựa chọn", [1, 3]],
    ["PHẦN II", "Câu trắc nghiệm đúng sai", [1]],
    ["PHẦN III", undefined, [1, 2]],
  ]);
  const [q1, q3] = exam.parts[0].questions;
  assert.equal(q1.stem, "Cho $\\overrightarrow{AB}$.");
  assert.deepEqual(q1.choices.map((c) => c.key), ["A", "B", "C", "D"]);
  assert.equal(q1.answer, "B");
  assert.deepEqual(q1.figures, [{ src: "https://cdn.example.com/q1.png", alt: "Hình vẽ của câu 1" }]);
  assert.deepEqual(q3.choices.map((c) => c.key), ["A", "B", "C"], "relettered");
  assert.equal(q3.answer, "C", "D (the third choice) follows its choice");
  assert.deepEqual(exam.parts[1].questions[0].answer, { a: true, b: false, c: true, d: false });
  assert.equal(exam.parts[2].questions[0].answer, "2,5");
  assert.equal(exam.parts[2].questions[1].type, "essay");
  assert.deepEqual(exam.parts[2].questions[1].subparts.map((s) => s.key), ["a", "b"]);
  assert.equal(exam.parts[2].questions[1].solution, "Ta có…\n\n**Đáp án:** Xem hình");
  const w = warnings.join("\n");
  assert.match(w, /Câu 2 \(Phần I\): left out — the worker could not read it \(timeout\)/);
  assert.match(w, /Câu 3 \(Phần I\): needs review in exam-web/);
  assert.match(w, /choices A, B, D relettered A, B, C/);
  assert.match(w, /no type in exam-web; treated as essay/);
  assert.match(w, /1 figure\(s\) have placeholder alt text/);
  assert.equal(validateExam(exam).valid, true);
});

test("fromExamWeb: options, v1 titles, single-part exams, failures", () => {
  const rows = [{ n: 1, label: "Câu 1", type: "mcq", stem: "x", choices: { A: "1", B: "2" }, answer: "Z", status: "ok", figures: [{ file: "h.png" }] }];
  const { exam, warnings } = fromExamWeb({ exam_id: "abc", title: "12. Đề thi thử Toán [bản đẹp].pdf", subject: null, code: "mã 1" }, rows, {
    subject: "Toán",
    figureAlt: () => "Đồ thị hàm số",
    figureSrc: (f) => `figures/${f.file}`,
  });
  assert.equal(exam.title, "Đề thi thử Toán");
  assert.equal(exam.parts[0].label, "PHẦN I");
  assert.equal(exam.parts[0].heading, "Câu trắc nghiệm nhiều phương án lựa chọn");
  assert.deepEqual(exam.parts[0].questions[0].figures, [{ src: "figures/h.png", alt: "Đồ thị hàm số" }]);
  assert.equal(exam.parts[0].questions[0].answer, undefined);
  assert.match(warnings.join("\n"), /answer "Z" is not one of the choices/);
  assert.match(warnings.join("\n"), /code "mã 1" is not a Mã đề/);
  assert.throws(() => fromExamWeb({ exam_id: "x" }, rows), /has no subject; pass options.subject/);
  assert.throws(() => fromExamWeb({ exam_id: "x", subject: "Toán" }, [{ n: 1, stem: null, status: "failed" }]), /no question that could be read/);
});

test("parseTrueFalse reads the shapes key tables use", () => {
  const key = { a: true, b: false, c: true, d: false };
  for (const s of ["ĐSĐS", "Đ S Đ S", "a) Đ b) S c) Đ d) S", "a-Đúng; b-Sai; c-Đúng; d-Sai", "TFTF", "dsds", "a.Đ, b.S, c.Đ, d.S"]) {
    assert.deepEqual(parseTrueFalse(s, 4), key, s);
  }
  assert.equal(parseTrueFalse("ĐSĐ", 4), null, "wrong count");
  assert.equal(parseTrueFalse("B", 4), null);
  assert.equal(parseTrueFalse("", 4), null);
});
