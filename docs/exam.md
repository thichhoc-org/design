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
│ [daisy] thichhoc.com            ĐỀ LUYỆN TẬP GIỮA KỲ I       │  header
│ Đề luyện tập                    Môn Toán · Lớp 12            │
│                                 Thời gian: 90 phút           │
│                                 Mã đề 101                    │
│──────────────────────────────────────────────────────────────│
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
| Header | lockup + issuer line (left); title, subject · grade, duration, exam code (right) | first page only, rule below | top of the paper view; collapses to a compact bar while scrolling |
| Candidate line | Họ và tên, Số báo danh | always on page 1 | never (the account knows who you are) |
| Instructions | `instructions` (Markdown) | bordered box | same box, collapsible after the first view |
| Part heading | `PHẦN I.` + heading, then the note | display face, keeps with the first question | section heading + sticky label in the navigator |
| Question | `Câu n.` + stem, figures, then the answer area for its type | never split across pages when it fits on one | one card per question in exam mode, or the continuous paper |
| End mark | `— HẾT —` | after the last question | not shown; the submit bar takes its place |
| Running footer | `thichhoc.com · Mã đề 101` · `Trang x/y` | every page | — |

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
| Print/PDF: paper, answer sheet, key, solutions; static web paper | `@thichhoc/exam` (`thichhoc-exam` CLI) on `@thichhoc/print` | [packages/exam/README.md](../packages/exam/README.md) |
| React exam UI (practice, exam, review) | `@thichhoc/ui` | #20 |
| Flutter exam UI | `thichhoc_ui` | #21 |

Rendered outputs of the reference exams are committed in
`packages/exam/examples/out/`; re-render them after changing a renderer and
look at every page.

## 11. What is not here

Building an exam (authoring UI), marking essays, proctoring, and the content
pipeline (OCR/extraction, thichhoc-exam-worker) belong to their own apps.
This repo owns the format, the look and the renderers.
