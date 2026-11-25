/* ============================================================
   exam-web.js — thichhoc-exam-web's rows → this exam format.

   exam-web (Supabase views exam_cards / exam_questions, filled by
   thichhoc-exam-worker) stores one row per exam and one per question:

     ExamCard  { exam_id, title, org_header, org, subject, grade,
                 exam_type, school_year, code, duration, parts… }
     Question  { n, label "Phần II · Câu 3", type, stem, parts: string[]
                 (true/false statements or essay sub-questions),
                 choices: { A: "…", B: "…" }, answer, figures: [{ file,
                 url }], status ok | needs_review | failed, solution }

   Read-only mapping; nothing here talks to exam-web. Questions the
   worker could not read (status failed, no stem) are left out, and
   every guess is reported in `warnings`.
   ============================================================ */
import { ExamError, assertExam } from "./validate.js";

/** Titles for exam-web's EXAM_TYPES, as a paper header says them. */
const TYPE_TITLES = {
  hsg: "Đề thi học sinh giỏi",
  tuyen_sinh_10: "Đề thi tuyển sinh lớp 10",
  thi_thu: "Đề thi thử",
  minh_hoa: "Đề minh họa",
  tot_nghiep_thpt: "Đề thi tốt nghiệp THPT",
  giua_ki: "Đề kiểm tra giữa kỳ",
  cuoi_ki: "Đề kiểm tra cuối kỳ",
  kscl: "Đề khảo sát chất lượng",
  on_tap: "Đề ôn tập",
  kiem_tra: "Đề kiểm tra",
  khac: "Đề thi",
};
const TYPE_PARTS = {
  mcq: "Câu trắc nghiệm nhiều phương án lựa chọn",
  true_false: "Câu trắc nghiệm đúng sai",
  short_answer: "Câu trắc nghiệm trả lời ngắn",
  essay: "Tự luận",
};
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/* exam-web's cleanRawTitle: drop ".pdf", a trailing "[…]"/"(…)" tag, a leading "12. ". */
function cleanTitle(s) {
  return (s ?? "")
    .replace(/\.pdf$/i, "")
    .replace(/\s*[[(][^\])]*[\])]\s*$/g, "")
    .replace(/^\s*\d+\s*[.)\-]\s*/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/* exam-web's Math.tsx normalisation: the v2 extractor writes \vec{AB}, a
   one-symbol accent; \overrightarrow spans the letters. */
const normalizeMath = (text) => String(text ?? "").replace(/\\vec(?![a-zA-Z])/g, "\\overrightarrow");

/* "Thời gian làm bài: 90 phút (không kể thời gian phát đề)" → 90, "không kể thời gian phát đề" */
function duration(text) {
  const minutes = /(\d{2,3})\s*ph/i.exec(text ?? "");
  const note = /\(([^)]+)\)/.exec(text ?? "");
  return { minutes: minutes ? Number(minutes[1]) : undefined, note: note ? note[1].trim() : undefined };
}

/* The printed Câu number: the label's trailing digits ("Phần II · Câu 3" → 3), else n. */
const numberOf = (q) => {
  const m = /(\d+)\s*$/.exec(q.label ?? "");
  return m ? Number(m[1]) : q.n;
};
/* "Phần II · Câu 3" → "Phần II"; null when the exam has one part. */
const partOf = (q) => /^(.*?)\s*·\s*/.exec(q.label ?? "")?.[1] ?? null;

/* A part heading the worker read off the paper: "PHẦN I. Câu trắc nghiệm …" → its parts. */
function splitHeading(title) {
  const m = /^\s*(?:PHẦN|Phần)\s+([IVX]{1,4}|\d{1,2}|[A-D])\b[\s.:\-–]*(.*)$/.exec(title ?? "");
  if (m) return { label: `PHẦN ${m[1]}`, heading: m[2].trim() || undefined };
  const s = /^\s*([IVX]{1,4}|[A-D])\s*[.:\-–]\s*(.+)$/.exec(title ?? "");
  if (s) return { label: `PHẦN ${s[1]}`, heading: s[2].trim() };
  return null;
}

/* Statement / sub-question texts: strings, or { label, text } from older worker replies. */
const partTexts = (parts) => (parts ?? []).map((p) => (typeof p === "string" ? p : (p?.text ?? ""))).filter((t) => t.trim());

/* A true/false key in any of the shapes the key tables use: "ĐSĐS", "Đ S Đ S",
   "a) Đ, b) S…", "a-Đúng; b-Sai", "TFTF". Returns { a: true, … } or null. */
export function parseTrueFalse(answer, count) {
  const text = String(answer ?? "").normalize("NFC").trim();
  if (!text) return null;
  const truth = (w) => /^(đ|d|đúng|dung|t|true)$/i.test(w);
  const falsity = (w) => /^(s|sai|f|false)$/i.test(w);
  const keyed = [...text.matchAll(/([a-f])(?:\s*[).:\-–]\s*|\s+)(đúng|đ|dung|d|sai|s|true|false|t|f)(?![a-zà-ỹ])/giu)];
  const out = {};
  if (keyed.length) {
    for (const [, k, w] of keyed) out[k.toLowerCase()] = truth(w);
  } else {
    const words = text.replace(/[\s,;|/-]+/g, " ").trim();
    const seq = /\s/.test(words) ? words.split(" ") : [...words];
    if (!seq.every((w) => truth(w) || falsity(w))) return null;
    seq.forEach((w, i) => (out["abcdef"[i]] = truth(w)));
  }
  const keys = Object.keys(out);
  if (keys.length !== count || keys.some((k) => !"abcdef".slice(0, count).includes(k))) return null;
  return out;
}

/**
 * exam-web's ExamCard + Question rows → an exam document (validated).
 *
 * Options:
 *   title, subject, issuer   override what the card says (subject is required
 *                            by the format; pass it when the card has none)
 *   figureSrc(figure, q)     where a figure is loaded from (default: its url,
 *                            else its file name)
 *   figureAlt(figure, q, i)  the figure's alt text (exam-web has none; the
 *                            default "Hình vẽ của câu n" is a placeholder)
 *   includeReview            keep needs_review questions (default true)
 *
 * Returns { exam, warnings }.
 */
export function fromExamWeb(card, questions, options = {}) {
  const warnings = [];
  const warn = (msg) => warnings.push(msg);
  if (!card || typeof card !== "object") throw new ExamError("fromExamWeb: the exam card is missing");

  const subject = options.subject ?? card.subject;
  if (!subject) throw new ExamError(`fromExamWeb: exam ${card.exam_id} has no subject; pass options.subject`);
  const v2 = String(card.exam_id ?? "").startsWith("wd-");
  const title =
    options.title ?? (v2 ? undefined : cleanTitle(card.title ?? card.source_title)) ?? undefined;
  const { minutes, note } = duration(card.duration);

  const exam = {
    version: 1,
    ...(card.exam_id && { id: String(card.exam_id) }),
    ...((options.issuer ?? card.org_header ?? card.org) && { issuer: String(options.issuer ?? card.org_header ?? card.org).trim() }),
    title: title || TYPE_TITLES[card.exam_type] || "Đề thi",
    subject,
    ...(Number.isInteger(card.grade) && card.grade >= 1 && card.grade <= 12 && { grade: card.grade }),
    ...(card.exam_type in TYPE_TITLES && { examType: card.exam_type }),
    ...(/^\d{4}-\d{4}$/.test(card.school_year ?? "") && { schoolYear: card.school_year }),
    ...(minutes && { durationMinutes: minutes }),
    ...(minutes && note && { durationNote: note }),
    ...(/^[0-9A-Za-z-]{1,8}$/.test(card.code ?? "") && { code: card.code }),
    parts: [],
  };
  if (card.code && !exam.code) warn(`code "${card.code}" is not a Mã đề (1–8 letters, digits or "-"); left out`);

  // Group by the label's part prefix, in order — exam-web's sections().
  const groups = [];
  for (const q of [...(questions ?? [])].sort((a, b) => a.n - b.n)) {
    const key = partOf(q);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.rows.push(q);
    else groups.push({ key, rows: [q] });
  }
  const cardParts = Array.isArray(card.parts) ? card.parts : [];
  let placeholderAlt = 0;

  groups.forEach((group, gi) => {
    const converted = [];
    const seen = new Set();
    for (const q of group.rows) {
      const n = numberOf(q);
      const at = `Câu ${n}${group.key ? ` (${group.key})` : ""}`;
      if (seen.has(n) || n <= Math.max(0, ...seen)) {
        warn(`${at}: left out — the number repeats or goes back within its part (row n = ${q.n})`);
        continue;
      }
      if (q.status === "failed" || !q.stem?.trim()) {
        warn(`${at}: left out — the worker could not read it${q.problems?.length ? ` (${q.problems.join("; ")})` : ""}`);
        continue;
      }
      if (q.status === "needs_review") {
        if (options.includeReview === false) {
          warn(`${at}: left out — needs review`);
          continue;
        }
        warn(`${at}: needs review in exam-web${q.problems?.length ? ` (${q.problems.join("; ")})` : ""}`);
      }
      const choices = Object.entries(q.choices ?? {})
        .filter(([k, t]) => /^[A-F]$/.test(k.trim().toUpperCase()) && String(t ?? "").trim())
        .map(([k, t]) => ({ key: k.trim().toUpperCase(), text: normalizeMath(t) }))
        .sort((a, b) => a.key.localeCompare(b.key));
      const parts = partTexts(q.parts).map(normalizeMath);
      let type = q.type;
      if (!type) {
        type = choices.length >= 2 ? "mcq" : parts.length ? "essay" : "short_answer";
        warn(`${at}: no type in exam-web; treated as ${type}`);
      }
      if (type === "mcq" && choices.length < 2) {
        type = parts.length ? "essay" : "short_answer";
        warn(`${at}: an mcq without choices; treated as ${type}`);
      }
      if (type === "true_false" && (parts.length < 2 || parts.length > 6)) {
        type = "essay";
        warn(`${at}: a true_false question needs 2–6 statements (has ${parts.length}); treated as essay`);
      }
      if (type === "short_answer" && parts.length) {
        type = "essay";
        warn(`${at}: a short-answer question with sub-questions; treated as essay`);
      }

      const out = { n, type, stem: normalizeMath(q.stem) };
      const figures = (q.figures ?? []).map((f, i) => {
        const src = options.figureSrc?.(f, q) ?? f.url ?? f.file;
        const alt = options.figureAlt?.(f, q, i);
        if (!alt) placeholderAlt++;
        return { src, alt: alt || `Hình vẽ của câu ${n}` };
      });
      if (figures.length) out.figures = figures;
      const answer = typeof q.answer === "string" ? q.answer.trim() : "";

      if (type === "mcq") {
        // Keys must run A, B, C…: renumber a gap (A, B, D) and remap the answer.
        const keys = choices.map((c) => c.key);
        out.choices = choices.map((c, i) => ({ key: "ABCDEF"[i], text: c.text }));
        if (keys.join("") !== "ABCDEF".slice(0, keys.length)) warn(`${at}: choices ${keys.join(", ")} relettered ${out.choices.map((c) => c.key).join(", ")}`);
        const letter = answer.toUpperCase().replace(/[^A-F]/g, "");
        if (answer && keys.includes(letter)) out.answer = "ABCDEF"[keys.indexOf(letter)];
        else if (answer) warn(`${at}: answer "${answer}" is not one of the choices; left out`);
      } else if (type === "true_false") {
        out.statements = parts.map((text, i) => ({ key: "abcdef"[i], text }));
        if (answer) {
          const key = parseTrueFalse(answer, parts.length);
          if (key) out.answer = key;
          else warn(`${at}: could not read the đúng/sai key "${answer}"; left out`);
        }
      } else if (type === "short_answer") {
        // Vietnamese decimal comma: 2.5 → 2,5.
        const value = answer.replace(/^(-?\d+)\.(\d+)$/, "$1,$2");
        if (value) {
          out.answer = value;
          const len = [...value].length;
          const charset = /^[-,0-9]+$/.test(value) ? "number" : "text";
          if (len > 4 || charset === "text") out.answerFormat = { cells: Math.min(Math.max(len, 4), 10), charset };
          if (len > 10) {
            delete out.answer;
            delete out.answerFormat;
            warn(`${at}: answer "${value}" is longer than 10 characters; left out`);
          }
        }
      } else {
        if (parts.length) out.subparts = parts.map((text, i) => ({ key: "abcdefghij"[i] ?? String(i + 1), text }));
      }

      const solution = [q.solution, type === "essay" && answer ? `**Đáp án:** ${answer}` : ""].filter((s) => s && String(s).trim()).map(normalizeMath).join("\n\n");
      if (solution) out.solution = solution;
      seen.add(n);
      converted.push(out);
    }
    if (!converted.length) return;

    // The part's label and heading: the worker's printed heading, else the prefix, else by number.
    const printed = splitHeading(cardParts[gi]?.title);
    const label = printed?.label ?? (group.key ? group.key.toUpperCase() : `PHẦN ${ROMAN[exam.parts.length] ?? exam.parts.length + 1}`);
    const types = new Set(converted.map((q) => q.type));
    const heading = printed?.heading ?? (types.size === 1 ? TYPE_PARTS[[...types][0]] : undefined);
    exam.parts.push({ label, ...(heading && { heading }), questions: converted });
  });

  if (!exam.parts.length) throw new ExamError(`fromExamWeb: exam ${card.exam_id} has no question that could be read`);
  if (placeholderAlt) warn(`${placeholderAlt} figure(s) have placeholder alt text ("Hình vẽ của câu n"); pass options.figureAlt to describe them`);
  return { exam: assertExam(exam, `exam ${card.exam_id} converted from exam-web`), warnings };
}
