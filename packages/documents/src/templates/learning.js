/* ============================================================
   learning.js — learning materials on A4: the worksheet (phiếu học
   tập), the lesson handout (tóm tắt lý thuyết) and the formula
   sheet. Built for a black-and-white school photocopier: text in
   ink, the accent only on rules, outlines instead of fills.
   ============================================================ */
import { renderBody, splitSections } from "../body.js";
import { inline, text } from "../text.js";
import { lockup, qrBlock } from "./shared.js";

const META_FIELDS = {
  /** "Lớp 6". */
  grade: "string",
  /** "Bài 12", "Chương 3". */
  lesson: "string",
  /** "20 phút". */
  duration: "string",
  /** Line under the lockup: who issues the material. Default "Tài liệu học tập". */
  issuer: "string",
  /** The online version: printed as a QR code. */
  url: "string",
  /** Caption under the QR code. */
  urlLabel: "string",
};

const metaLine = (spec) =>
  [spec.subject, spec.grade, spec.lesson, spec.duration && `Thời gian: ${spec.duration}`].filter(Boolean).map(text).join(" · ");

/** The header every learning material shares: lockup, kind, title, meta, QR. */
function learningHeader(spec, kind, defaultUrlLabel) {
  const qr = spec.url ? qrBlock(spec.url, spec.urlLabel ?? defaultUrlLabel) : "";
  const meta = metaLine(spec);
  return (
    `<header class="th-dochead${qr ? " th-dochead--qr" : ""}">` +
    `<div class="th-dochead-main">` +
    `<div class="th-dochead-brand">${lockup()}<span class="th-dochead-issuer">${text(spec.issuer ?? "Tài liệu học tập")}</span></div>` +
    `<p class="th-dochead-kind">${text(kind)}</p>` +
    `<h1 class="th-dochead-title">${inline(spec.title)}</h1>` +
    (meta ? `<p class="th-dochead-meta">${meta}</p>` : "") +
    `</div>` +
    qr +
    `</header>`
  );
}

const footerLeft = (spec) => `thichhoc.com · ${spec.title}`;

/* ---------- worksheet ---------- */

export const worksheet = {
  name: "worksheet",
  label: "Phiếu học tập",
  family: "learning",
  fields: {
    ...META_FIELDS,
    /** Lines the student fills in, default ["Họ và tên", "Lớp", "Ngày"]. */
    student: "array",
    /** Markdown, in a box above the first task. */
    instructions: "string",
    /** Word before each task number. Default "Bài". */
    taskLabel: "string",
  },
  required: ["title"],
  compose(spec, { where }) {
    const student = spec.student ?? ["Họ và tên", "Lớp", "Ngày"];
    const studentLine =
      `<div class="th-student">` +
      student.map((f, i) => `<span class="th-student-field${i === 0 ? " th-student-field--wide" : ""}"><b>${text(f)}:</b><i></i></span>`).join("") +
      `</div>`;
    const { intro, sections } = splitSections(spec.body, 2);
    if (!sections.length) throw new Error(`${where}: a worksheet needs at least one task — start each with "## "`);
    const label = spec.taskLabel ?? "Bài";
    const tasks = sections
      .map(
        (s, i) =>
          `<section class="th-task th-keep">` +
          `<h2 class="th-task-head"><span class="th-task-no">${text(label)} ${i + 1}.</span> ${inline(s.heading)}</h2>` +
          renderBody(s.body, { where: `${where}, ${label} ${i + 1}` }) +
          `</section>`,
      )
      .join("\n");
    const html =
      `<article class="th-doc th-doc--worksheet">` +
      learningHeader(spec, "Phiếu học tập", "Làm bài trực tuyến") +
      studentLine +
      (spec.instructions ? `<aside class="th-note"><p><b>Hướng dẫn.</b> ${inline(spec.instructions)}</p></aside>` : "") +
      (intro ? renderBody(intro, { where }) : "") +
      tasks +
      `</article>`;
    return {
      html,
      options: { footer: { left: footerLeft(spec), right: "Trang {page}/{pages}" } },
    };
  },
};

/* ---------- handout ---------- */

export const handout = {
  name: "handout",
  label: "Tóm tắt lý thuyết",
  family: "learning",
  fields: {
    ...META_FIELDS,
    /** The kind line above the title. Default "Tóm tắt lý thuyết". */
    kind: "string",
  },
  required: ["title"],
  compose(spec, { where }) {
    const html =
      `<article class="th-doc th-doc--handout">` +
      learningHeader(spec, spec.kind ?? "Tóm tắt lý thuyết", "Học bài này trực tuyến") +
      `<div class="th-prose">${renderBody(spec.body, { where })}</div>` +
      `</article>`;
    return {
      html,
      options: {
        header: { left: "thichhoc.com", right: spec.title },
        firstPage: { header: null },
        footer: { right: "Trang {page}/{pages}" },
      },
    };
  },
};

/* ---------- formula sheet ---------- */

export const formulaSheet = {
  name: "formula-sheet",
  label: "Bảng công thức",
  family: "learning",
  fields: {
    ...META_FIELDS,
    kind: "string",
    /** 2 (default) or 3 columns. */
    columns: "number",
  },
  required: ["title"],
  compose(spec, { where }) {
    const columns = spec.columns ?? 2;
    if (![2, 3].includes(columns)) throw new Error(`${where}: "columns" is 2 or 3`);
    const { intro, sections } = splitSections(spec.body, 2);
    const meta = metaLine(spec);
    const head =
      `<header class="th-fshead">` +
      lockup() +
      `<div class="th-fshead-text"><p class="th-dochead-kind">${text(spec.kind ?? "Bảng công thức")}</p>` +
      `<h1 class="th-fshead-title">${inline(spec.title)}</h1>` +
      (meta ? `<p class="th-dochead-meta">${meta}</p>` : "") +
      `</div>` +
      (spec.url ? qrBlock(spec.url, spec.urlLabel ?? "Bản trực tuyến", "th-qr th-qr--small") : "") +
      `</header>`;
    const body =
      (intro ? `<div class="th-fs-intro">${renderBody(intro, { where })}</div>` : "") +
      `<div class="th-fs-cols" style="--cols: ${columns}">` +
      sections
        .map((s) => `<section class="th-fs-section"><h2>${inline(s.heading)}</h2>${renderBody(s.body, { where: `${where}, "${s.heading}"` })}</section>`)
        .join("\n") +
      `</div>`;
    return {
      html: `<article class="th-doc th-doc--formula-sheet">${head}${body}</article>`,
      options: { footer: { left: footerLeft(spec), right: "Trang {page}/{pages}" } },
    };
  },
};
