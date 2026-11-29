# Exams — the design guide

An exam is the same document on paper and on screen: a printed paper or PDF
for a student to sit at a desk, and an interactive page in the web app or
the Flutter app. Both use the thichhoc look (the brand guide's palette and
faces, the daisy lockup) rather than the Ministry's Times New Roman style,
while keeping the structure Vietnamese students already know: **Phần I/II/III,
Câu 1, 2, 3…, A B C D, a) b) c) d)**, so a thichhoc paper never surprises
someone who has sat the real exam.

The data is one JSON document, `packages/exam/schema/exam.schema.json`. Every
renderer — print/PDF, static HTML, React, Flutter — reads that format and
nothing else. `packages/exam/examples/` holds reference exams that every
renderer must draw correctly.

## 1. Anatomy

```
┌──────────────────────────────────────────────────────────────┐
│ [daisy] thichhoc.com                        TRƯỜNG THCS ABC  │  header: top row
│                                         Năm học 2026 – 2027  │
│ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ │  hairline
│                    MÔN TOÁN · LỚP 12                         │  header: title block
│                 ĐỀ LUYỆN TẬP GIỮA KỲ I                       │  (centred)
│      Thời gian làm bài: 90 phút · Mã đề [101]                │
│━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━│  heavy rule
│ Họ và tên: …………………………………………   Số báo danh: ……………………      │  candidate line (print only)
│ ┌ Lưu ý ─────────────────────────────────────────────────┐   │  instructions (optional)
│ └────────────────────────────────────────────────────────┘   │
│ PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn             │  part heading
│ Mỗi câu trả lời đúng được 0,25 điểm.                         │  part note
│ Câu 1. Stem with $math$ …                                    │  question
│   A. …        B. …        C. …        D. …                   │  choices
│ …                                                            │
│                         — HẾT —                              │  end mark
│ thichhoc.com · Mã đề 101                      Trang 1/4      │  running footer (print)
└──────────────────────────────────────────────────────────────┘
```

| Element | Content | Print | Screen |
|---|---|---|---|
| Header | two rows, see "The header" below | first page only, heavy rule below | static page: the same two rows; in an app (React, Flutter) the title block only, see below |
| Candidate line | Họ và tên, Số báo danh | always on page 1 | never (the account knows who you are) |
| Instructions | `instructions` (Markdown) | bordered box | same box, collapsible after the first view |
| Part heading | `PHẦN I.` + heading, then the note | display face, keeps with the first question | section heading + sticky label in the navigator |
| Question | `Câu n.` + stem, figures, then the answer area for its type | never split across pages when it fits on one | one card per question in exam mode, or the continuous paper |
| End mark | `— HẾT —` | after the last question | not shown; the submit bar takes its place |
| Running footer | `thichhoc.com · Mã đề 101` · `Trang x/y` | every page | — |

### The header

Two rows, so the page is balanced and a long title never wraps beside the logo.

1. **Top row**: the lockup on the left, who set the paper on the right
   (`issuer` in capitals, 600 weight, then `Năm học 2026 – 2027` from
   `schoolYear`). Both are centred on the same line; a hairline (`rule`)
   closes the row.
2. **Title block**, centred on the page:
   - a small line in capitals: the document's kind on the derived documents
     (`ĐÁP ÁN`, `LỜI GIẢI`, the exam title on the answer sheet), then
     `MÔN TOÁN · LỚP 12`;
   - the title, `paper-title` (display face, capitals), balanced over two
     lines when it is long;
   - `Thời gian làm bài: 90 phút (…) · Mã đề [101]`, the code in its box.
3. The one heavy rule (`print.rule-heavy`, `accent`) under it all.

Rules:
- The lockup never shares a row with the title, and nothing sits between
  the lockup and the right-hand block.
- On paper every header line is `ink`; the rules are the only colour.
- The answer sheet, the key and the solutions use the same header.
- In an app (`@thichhoc-org/exam-react`, `thichhoc_exam`) the app bar
  already carries the logo, so the paper starts at the title block: the
  issuer joins the small line (`ĐỀ LUYỆN TẬP · MÔN TOÁN · LỚP 12`, in
  `accent`) and the school year joins the last one
  (`Năm học 2026 – 2027 · Thời gian: 90 phút · Mã đề 101`).

## 2. Typography

The brand faces, tuned for reading dense mathematics at a desk.

| Role | Face | Print (pt) | Screen | Notes |
|---|---|---|---|---|
| Exam title | Bricolage Grotesque 600, uppercase, tracking 0.02em | 14 | `h3` | |
| Part heading | Bricolage Grotesque 600 | 11.5, uppercase label `PHẦN I.` | `title` | |
| `Câu n.` | Bricolage Grotesque 600 | 11 | `label` size, display face | number in `ink`, never a colour only |
| Stem, choices | Be Vietnam Pro 400 | 11, line-height 1.5 | `body` (16), line-height 1.6 | |
| Math | KaTeX (Computer Modern) | 1.05 em of the text | 1.05 em | display math centred, own line |
| Notes, footer | Be Vietnam Pro 400 italic / 400 | 9.5 | `small` | |
| Choice keys `A.` `a)` | Be Vietnam Pro 600 | 11 | `label` | |

Rules:
- Numbers in stems use Vietnamese notation: decimal comma (`2,5`), thin
  space for thousands in prose (`10 000`). Math mode keeps `{,}` for the
  comma so KaTeX does not add a space after it.
- Never set text smaller than 9.5 pt on paper or `caption` (12 px) on
  screen.
- Bold is 600. Italic is for notes and variables outside math mode only.

## 3. Colour

**Paper must survive a black-and-white laser printer and a photocopy.**

- Text is `ink` only. No meaning is carried by colour alone: correct /
  incorrect is a ✓ / ✗ mark and a word, the selected choice is a filled
  shape.
- `accent` (teal) is allowed for rules, the part label bar and the lockup.
  It prints as a mid grey and is never needed to read the paper.
- No backgrounds behind questions on paper (toner, and photocopies turn them
  into grey mud). The instructions box and answer-sheet cells are
  outlines (`rule-strong`), not fills.
- On screen the normal UI palette applies, light and dark: `paper-card`
  question cards, `accent` for selection and focus, `success` / `danger`
  (+ their `-soft` backgrounds) only in review mode.

## 4. Page (print)

| | Value |
|---|---|
| Size | A4, 210 × 297 mm, portrait |
| Margins | 18 mm top, 15 mm sides, 18 mm bottom (footer sits in the bottom margin) |
| Columns | one; choices may use 2 or 4 inner columns |
| Space between questions | `print.question-gap` (4 mm, about one blank line of the stem); a part heading adds its own space above |
| Breaks | a question is kept whole when it fits on a page; a part heading keeps with its first question; a figure keeps with its stem; never a lone choice line at the top of a page |
| Figures | vector (SVG) or ≥ 300 dpi; at most 60 % of the text width beside the stem (`placement: "right"`) or up to the full width below it; grey lines, no colour coding |
| Page count | even number of pages when the paper is printed double-sided (`print.duplex`), padding with a blank "Trang này để trống." page |

## 5. Question types

The four types of the Vietnamese 2025 format. Each has a print form, a screen
form and a review form.

### `mcq` — multiple choice (Phần I)

- Choices `A B C D` (up to `F`). Layout is picked from the rendered width of
  the longest choice: **4 columns** if every choice fits a quarter of the
  line, else **2 columns** if it fits half, else **1 column**. Math and
  figures count at their rendered width. A renderer may never wrap a choice
  inside a 4- or 2-column cell; it drops to fewer columns instead.
- Print: `A.` key in 600 weight, then the text. No bubbles on the paper —
  bubbles live on the answer sheet.
- Screen: each choice is a full-width hit target (≥ 44 px), key in a
  circle; selected = filled `accent` circle + `accent-soft` row. Keyboard:
  arrow keys move, `A`–`D` select.
- Review: the correct choice gets ✓ and `success`, a wrong pick gets ✗ and
  `danger`; the student's pick is always marked "Bạn chọn".

### `true_false` — đúng/sai (Phần II)

- Four statements `a) b) c) d)` under the stem.
- Print: a table, statement in the first column, then `Đúng` and `Sai`
  columns of empty boxes.
- Screen: each statement has a two-option segmented control `Đúng | Sai`;
  unanswered is visibly empty, not defaulted.
- Review: per statement ✓/✗; the question shows the points earned for its
  number of correct statements.

### `short_answer` — trả lời ngắn (Phần III)

- The answer is a number or a short string; `answerFormat` says how many
  characters (the 2025 sheet has 4 cells: digits, `-`, `,`).
- Print: on the paper, the note "Học sinh ghi kết quả vào phiếu trả lời";
  cells only on the answer sheet. Without a sheet, a row of cells after the
  stem.
- Screen: one text field with the numeric keyboard on phones, validated
  against `answerFormat` (e.g. at most 4 characters) with the hint
  "Ví dụ: -2,5".
- Review: the student's answer next to the key; accepted alternatives
  listed.

### `essay` — tự luận

- Print: optional ruled lines after the stem (`answerLines`) for papers
  written on directly; otherwise nothing (students write on separate
  sheets).
- Screen: a multi-line text field, plus photo upload of handwritten work
  where the app supports it. Points per sub-part shown when given.
- Review: the model solution; marking is out of scope for the renderer.

## 6. Answer sheet (phiếu trả lời) — print

A separate page (or document) modelled on the 2025 sheet, in brand style:

- Header: lockup, exam title, `Mã đề` boxes, candidate name / number lines.
- Phần I: rows of `n  Ⓐ Ⓑ Ⓒ Ⓓ` bubbles, 10 rows per column.
- Phần II: per question, a grid of statements a–d × `Đúng / Sai` bubbles.
- Phần III: per question, `answerFormat` character cells, each with a
  bubble column for `-`, `,`, `0–9`.
- Bubbles are 4.5 mm outlined circles in `rule-strong`, 1.5 mm apart, with
  the letter inside in 7 pt. Everything is outline-only so a pencil mark is
  the darkest thing on the page.

## 7. Answer key and solutions

- **Đáp án** (key): a compact table per part — MCQ number → letter;
  true/false number → `a Đ b S c Đ d S`; short answer number → value.
- **Lời giải** (solutions): the paper again with, after each question, a
  "Lời giải" block (left rule in `accent`, no fill) holding `solution`.
- On screen these are the review mode after submitting, or the "Xem lời
  giải" toggle in practice mode.

## 8. Screen modes

| Mode | Timer | Feedback | Navigation |
|---|---|---|---|
| **Luyện tập** (practice) | optional, counts up | after each question ("Kiểm tra"), solution available | free |
| **Thi thử** (exam) | counts down from `durationMinutes`; warns at 10 and 1 minutes | none until submit | free, with flags |
| **Xem lại** (review) | — | full: marks, key, solutions, score per part | free, filter "Câu sai" |

Common chrome:
- **Navigator**: a grid of question numbers grouped by part; states
  unanswered (outline), answered (filled `accent-soft`), flagged (pollen
  corner mark + icon, not colour only), current (ring). A sheet on phones, a
  side column from `lg` up.
- **Top bar**: compact title, timer (monospace digits, `danger` + text
  "Còn 1 phút" in the last minute), answered count `12/40`, submit button.
- **Submit**: a Dialog listing unanswered and flagged counts; submitting with
  time left asks once more.
- Answers save on every change (the app's job); the UI shows "Đã lưu".
- Layout: the paper column uses `reader-width`; on phones one question per
  screen with previous/next in exam mode, the continuous paper in practice.

## 9. Accessibility

- Every interactive control meets the 44 px target and has a label that
  includes the question number ("Câu 3, phương án B").
- Math is rendered with KaTeX's MathML output (web) / semantics labels
  (Flutter) so screen readers read it.
- The timer announces at the warning thresholds only, not every second.
- Figures need `alt`; a figure without `alt` fails validation.

## 10. Renderers

| Surface | Where | Status |
|---|---|---|
| Print/PDF: paper, answer sheet, key, solutions; static web paper | `@thichhoc-org/exam` (`thichhoc-exam` CLI) on `@thichhoc-org/print` | [packages/exam/README.md](../packages/exam/README.md) |
| React exam UI (practice, exam, review) | `@thichhoc-org/ui` | #20 |
| Flutter exam UI | `thichhoc_ui` | #21 |

Rendered outputs of the reference exams are committed in
`packages/exam/examples/out/`; re-render them after changing a renderer and
look at every page.

## 11. Scoring (screen renderers)

The rules the React (`@thichhoc-org/exam-react/logic`) and Flutter renderers
both implement, word for word, for practice feedback and review. They follow
the 2025 format (Quyết định 764/QĐ-BGDĐT). The shared test cases are
`packages/exam-react/src/logic/logic.test.ts`.

**Answer keys.** An answer is stored under `"<part number>-<n>"` (`"1-3"` =
Phần I, Câu 3), because a part may restart its numbering at 1. Answers:
MCQ → the choice key (`"B"`); true/false → an object of the statements
answered so far (`{ "a": true, "c": false }`, a missing key is unanswered);
short answer and essay → the text as typed.

**Answered.** MCQ: a key that is one of the choices. True/false: every
statement answered (some = *partial*, which counts as not answered in the
"12/40" count and the submit dialog). Text: anything but whitespace.

**Points.** A question's `points`, else the default for its type:

| Type | Default | Earned |
|---|---|---|
| `mcq` | 0.25 | all if the pick equals `answer`, else 0 |
| `true_false` | 1 | with 4 statements, by the number answered the same as the key: 1 → 0.1, 2 → 0.25, 3 → 0.5, 4 → 1 (× `points` / 1 when `points` is set). Any other statement count (not an official format): `correct / total` of the points. An unanswered statement is not correct. |
| `short_answer` | 0.5 when `subject` is "Toán", else 0.25 | all if it matches `answer` or an `accept` entry, else 0 |
| `essay` | sum of the subparts' `points` (else 0) | never marked automatically |

A question without a complete key (no `answer`, or a true/false key missing
a statement) is *ungraded*, like an essay: it counts in neither the score
nor the maximum; the review lists ungraded points separately ("1 điểm tự
luận chấm sau"). Part and total scores are sums rounded to 3 decimals (no
binary noise: 0.1 + 0.25 = 0.35) and shown with a decimal comma.

**Status** of a graded question: *correct* (all points), *partial* (some —
true/false only), *wrong* (answered, no points), *unanswered*. The "Câu sai"
filter keeps wrong, partial and unanswered.

**Short-answer matching.** Both the typed text and each key are normalised,
then compared as strings — not as numbers, so `4` and `4,0` match only when
the key lists `4,0` in `accept`:

- every charset: Unicode NFC, trimmed (Flutter: no NFC step yet — Dart's core
  libraries have none; it only matters for `text` answers typed in decomposed
  form, and phone keyboards produce precomposed Vietnamese);
- `number`: all whitespace removed; `−` (U+2212), `–` (U+2013) and `‐`
  (U+2010) become `-`; `.` becomes `,` (a decimal point typed on an English
  keyboard is a decimal comma); a leading `+` is dropped;
- `text`: runs of whitespace become one space; lower-cased (Vietnamese rules).

**Short-answer validation** (shown under the field, never blocks typing):
after normalising, a `number` answer may hold only digits, `-` and `,`
("Chỉ dùng chữ số, dấu trừ (-) và dấu phẩy (,)."), must read as a number —
`-` only first, at most one `,`, at least one digit ("Chưa đúng dạng số") —
and every charset has at most `cells` characters (default 4, "Tối đa 4 ký
tự."). An invalid answer is still saved and is simply wrong if submitted.

## 12. Screen state

**Navigator.** One group per part, one button per question, labelled with the
number and the state in words: "Câu 3, đã trả lời, đã đánh dấu". States:
unanswered (outline), partial (dashed outline), answered (`accent-soft`
fill), flagged (pollen corner + flag icon), current (inset `ink` ring +
`aria-current`). In review each button shows its mark instead (✓ `success`,
– `warning` for partial, ✗ `danger`) and the filter hides the others.

**Clock.** The app persists `startedAt` (epoch ms); a reload resumes from it.
Exam mode counts down `durationMinutes`; practice counts up from `startedAt`
when given. Phases by time left: normal (> 10 min), warning (≤ 10 min: the digits turn
`warning`), final (≤ 1 min: `danger` + the words "Còn 1 phút"), over (0:
"Hết giờ"). The face is `m:ss`, `h:mm:ss`
from an hour; a countdown rounds up (never `0:00` with time left), a count-up
rounds down. A warning is announced (polite live region) and reported once,
when a reading crosses 10 or 1 minutes left; when one gap crosses both (a
sleeping tab), only the 1-minute warning fires; the first reading after a
load never warns. At 0 the answers lock and the attempt is submitted with the
reason `timeout` (the app may take over that step).

**Submit.** "Nộp bài" opens the dialog: unanswered count (partial counts as
unanswered) or "Bạn đã trả lời tất cả các câu.", flagged count, and with
time left "Vẫn còn 12:30. Nộp rồi thì không sửa được nữa." Time running out
submits without asking.

**Short-answer field.** Phones get the decimal keypad (`inputmode="decimal"`);
many of those have no minus key, so the field carries a "Đổi dấu" button that
adds or removes the leading `-`.

**Practice.** "Kiểm tra" reveals that question's marks and key and locks it;
"Xem lời giải" toggles the solution at any time. Essays have no "Kiểm tra".

**Phone layout (below `lg`).** Exam mode shows one question per screen with
"Câu trước / Câu sau" and its position (`5/7`); practice and review show the
continuous paper. The navigator is a bottom sheet behind the grid button in
the top bar. From `lg` the paper column (`reader-width`) sits beside the
navigator column (`nav-width`), which stays in view.

## 13. What is not here

Building an exam (authoring UI), marking essays, proctoring, and the content
pipeline (OCR/extraction, thichhoc-exam-worker) belong to their own apps.
This repo owns the format, the look and the renderers.
