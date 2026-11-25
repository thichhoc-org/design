// Compiled by `pnpm build` (tsc --noEmit): fails if the public types drift from how callers use them.
import {
  ExamError,
  KINDS,
  examHtml,
  fromExamWeb,
  renderExamPdf,
  validateExam,
  type Exam,
  type ExamWebQuestion,
  type Kind,
} from "@thichhoc-org/exam";

const exam: Exam = {
  version: 1,
  title: "Đề luyện tập",
  subject: "Toán",
  print: { answerSheet: true, duplex: true },
  parts: [{ label: "PHẦN I", questions: [{ n: 1, type: "mcq", stem: "$1 + 1$?", choices: [{ key: "A", text: "2" }, { key: "B", text: "3" }], answer: "A" }] }],
};
const kinds: Kind[] = KINDS;
const rows: ExamWebQuestion[] = [{ n: 1, label: "Câu 1", type: "mcq", stem: "x", choices: { A: "1", B: "2" }, answer: "A", status: "ok" }];
async function run() {
  const { valid, problems } = validateExam(exam);
  if (!valid) console.log(problems.map((p) => `${p.path}: ${p.message}`));
  const html: string = examHtml(exam, { assetBase: "../", theme: "dark" });
  const { pdf, pages, warnings } = await renderExamPdf(exam, "paper", { baseDir: ".", date: new Date("2026-11-26") });
  const converted = fromExamWeb({ exam_id: "x", subject: "Toán" }, rows, { figureAlt: () => "Hình" });
  try {
    validateExam({});
  } catch (e) {
    if (e instanceof ExamError) console.log(e.problems.length);
  }
  return [html, pdf, pages, warnings, kinds, converted.exam.title];
}
export { run };
// @ts-expect-error not a document kind
renderExamPdf(exam, "poster");
