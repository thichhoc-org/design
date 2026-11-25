/* ============================================================
   validate.js — an exam document against schema/exam.schema.json,
   plus the rules a JSON Schema cannot say.

   Every problem is reported as { path, message } where `path` reads
   like the JSON it points at — `parts[0].questions[1].figures[0]` —
   followed by the question it belongs to ("Câu 2"), so an author
   finds it without counting array indices.

   Pure: no file system, no network. Missing figure files are found
   by the renderer, which knows where the exam lives.
   ============================================================ */
import Ajv2020 from "ajv/dist/2020.js";
import { renderMarkdown } from "@thichhoc-org/markdown";
import schema from "../schema/exam.schema.json" with { type: "json" };

export { schema };

/** Thrown when an exam is not valid; `problems` lists every one. */
export class ExamError extends Error {
  constructor(message, problems = []) {
    super(problems.length ? `${message}\n  ${problems.map(formatProblem).join("\n  ")}` : message);
    this.name = "ExamError";
    this.problems = problems;
  }
}

/** "parts[0].questions[1] (Câu 2): missing \"choices\" …" */
export function formatProblem({ path, message }) {
  return path ? `${path}: ${message}` : message;
}

let compiled;
function schemaValidator() {
  compiled ??= new Ajv2020({ allErrors: true, strict: false }).compile(schema);
  return compiled;
}

/* JSON pointer → parts[0].questions[1] (Câu 2).figures[0]; "exam" for the root. */
function readablePath(pointer, exam) {
  if (!pointer) return "exam";
  const segs = pointer.split("/").slice(1).map((s) => s.replace(/~1/g, "/").replace(/~0/g, "~"));
  let out = "";
  let node = exam;
  let parent = null;
  for (const seg of segs) {
    const index = /^\d+$/.test(seg) && Array.isArray(node);
    out += index ? `[${seg}]` : `${out ? "." : ""}${seg}`;
    parent = node;
    node = node?.[index ? Number(seg) : seg];
    if (index && parent === exam.parts?.[Number(out.match(/^parts\[(\d+)\]/)?.[1])]?.questions && Number.isInteger(node?.n)) {
      out += ` (Câu ${node.n})`;
    }
  }
  return out;
}

/* Why a required property matters, for the messages people hit most. */
const REQUIRED_HINTS = {
  choices: "an mcq question needs its choices A, B, C…",
  statements: "a true_false question needs its statements a), b), c)…",
  alt: "every figure needs alt text that says what it shows, for screen readers",
  src: "the figure's file (a path beside the exam, or an https URL)",
  stem: "the question text",
  questions: "a part needs at least one question",
  parts: "an exam has at least one part",
  label: "e.g. \"PHẦN I\"",
};

function schemaMessage(e) {
  const p = e.params ?? {};
  switch (e.keyword) {
    case "required": {
      const hint = REQUIRED_HINTS[p.missingProperty];
      return { extra: p.missingProperty, message: `missing "${p.missingProperty}"${hint ? ` — ${hint}` : ""}` };
    }
    case "additionalProperties":
      return { extra: p.additionalProperty, message: `unknown property "${p.additionalProperty}"` };
    case "enum":
      return { message: `must be one of ${p.allowedValues.map((v) => JSON.stringify(v)).join(", ")}` };
    case "const":
      return { message: `must be ${JSON.stringify(p.allowedValue)}` };
    case "type":
      return { message: `must be ${/^[aeiou]/.test(p.type) ? "an" : "a"} ${p.type}` };
    case "minItems":
      return { message: `needs at least ${p.limit} ${p.limit === 1 ? "item" : "items"}` };
    case "maxItems":
      return { message: `allows at most ${p.limit} items` };
    case "minLength":
      return { message: p.limit === 1 ? "must not be empty" : `needs at least ${p.limit} characters` };
    case "pattern":
      return { message: `does not match the expected form ${p.pattern}` };
    case "propertyNames":
      return { message: `has a key that is not allowed (${p.propertyName})` };
    default:
      return { message: e.message ?? e.keyword };
  }
}

/** Schema problems only, as { path, message }. */
function schemaProblems(exam) {
  const validate = schemaValidator();
  if (validate(exam)) return [];
  const seen = new Set();
  const out = [];
  for (const e of validate.errors ?? []) {
    // "must match "then" schema" restates the error inside the branch.
    if (e.keyword === "if") continue;
    if (e.keyword === "propertyNames") continue; // reported again, more precisely, as the enum on the name
    const { message } = schemaMessage(e);
    let path = readablePath(e.instancePath, exam);
    if (e.keyword === "enum" && e.propertyName) path = `${path}${path ? "." : ""}${e.propertyName} (key)`;
    const key = `${path}|${message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ path, message });
  }
  return out;
}

/* Properties a question may carry, per type: the schema's allOf branches do
   not forbid the others' keys, so a typo or a stray "choices" would pass. */
const COMMON = ["n", "type", "stem", "figures", "points", "solution"];
const ALLOWED = {
  mcq: [...COMMON, "choices", "answer"],
  true_false: [...COMMON, "statements", "answer"],
  short_answer: [...COMMON, "answer", "accept", "answerFormat"],
  essay: [...COMMON, "subparts", "answerLines"],
};

/* Markdown fields of the document, with their paths. */
function* markdownFields(exam) {
  if (typeof exam.instructions === "string") yield ["instructions", exam.instructions];
  for (const [pi, part] of (exam.parts ?? []).entries()) {
    if (typeof part?.note === "string") yield [`parts[${pi}].note`, part.note];
    for (const [qi, q] of (part?.questions ?? []).entries()) {
      if (!q || typeof q !== "object") continue;
      const at = `parts[${pi}].questions[${qi}] (Câu ${q.n})`;
      if (typeof q.stem === "string") yield [`${at}.stem`, q.stem];
      if (typeof q.solution === "string") yield [`${at}.solution`, q.solution];
      for (const list of ["choices", "statements", "subparts"]) {
        for (const [i, c] of (Array.isArray(q[list]) ? q[list] : []).entries()) {
          if (typeof c?.text === "string") yield [`${at}.${list}[${i}].text`, c.text];
        }
      }
    }
  }
}

/* The rules beyond the schema. Runs on a document that passed the schema. */
function semanticProblems(exam) {
  const out = [];
  const add = (path, message) => out.push({ path, message });

  for (const [pi, part] of exam.parts.entries()) {
    const numbers = new Set();
    let previous = 0;
    for (const [qi, q] of part.questions.entries()) {
      const at = `parts[${pi}].questions[${qi}] (Câu ${q.n})`;
      if (numbers.has(q.n)) add(at, `Câu ${q.n} appears twice in ${part.label}`);
      else if (q.n <= previous) add(at, `Câu ${q.n} comes after Câu ${previous}: numbers must increase within a part`);
      numbers.add(q.n);
      previous = Math.max(previous, q.n);

      for (const key of Object.keys(q)) {
        if (!ALLOWED[q.type].includes(key)) add(`${at}.${key}`, `"${key}" is not used by a ${q.type} question`);
      }

      const keyed = (list, name) => {
        const keys = (q[list] ?? []).map((c) => c.key);
        const dup = keys.find((k, i) => keys.indexOf(k) !== i);
        if (dup) add(`${at}.${list}`, `${name} ${dup} appears twice`);
        const expected = keys.map((_, i) => (list === "choices" ? "ABCDEF" : "abcdef")[i]);
        if (!dup && keys.join("") !== expected.join("")) {
          add(`${at}.${list}`, `${name}s must run ${expected.join(", ")} in order (got ${keys.join(", ")})`);
        }
        return keys;
      };
      if (q.type === "mcq") {
        const keys = keyed("choices", "choice");
        if (q.answer !== undefined && !keys.includes(q.answer)) add(`${at}.answer`, `"${q.answer}" is not one of the choices (${keys.join(", ")})`);
      }
      if (q.type === "true_false") {
        const keys = keyed("statements", "statement");
        for (const k of Object.keys(q.answer ?? {})) {
          if (!keys.includes(k)) add(`${at}.answer.${k}`, `there is no statement ${k})`);
        }
        const missing = keys.filter((k) => q.answer && !(k in q.answer));
        if (missing.length) add(`${at}.answer`, `no answer for statement ${missing.map((k) => `${k})`).join(", ")}`);
      }
      if (q.type === "short_answer") {
        const cells = q.answerFormat?.cells ?? 4;
        const charset = q.answerFormat?.charset ?? "number";
        for (const [field, value] of [["answer", q.answer], ...(q.accept ?? []).map((v, i) => [`accept[${i}]`, v])]) {
          if (value === undefined) continue;
          if ([...value].length > cells) add(`${at}.${field}`, `"${value}" is ${[...value].length} characters; the answer sheet has ${cells} cells`);
          if (charset === "number" && !/^[-,0-9]+$/.test(value)) add(`${at}.${field}`, `"${value}" uses characters a number answer cannot have (only digits, "-" and ",")`);
        }
      }
      if (q.type === "essay") {
        const keys = (q.subparts ?? []).map((s) => s.key);
        const dup = keys.find((k, i) => keys.indexOf(k) !== i);
        if (dup) add(`${at}.subparts`, `subpart ${dup}) appears twice`);
      }
      for (const [fi, f] of (q.figures ?? []).entries()) {
        if (f.placement === "right" && f.width !== undefined && f.width > 0.6) {
          add(`${at}.figures[${fi}].width`, `a figure beside the stem takes at most 0.6 of the text width (got ${f.width})`);
        }
        if (!f.alt.trim()) add(`${at}.figures[${fi}].alt`, "must say what the figure shows, not be blank");
        if (/^(?!https:)[a-z][a-z0-9+.-]*:/i.test(f.src) || f.src.startsWith("//")) {
          add(`${at}.figures[${fi}].src`, `"${f.src}" must be an https URL or a path relative to the exam file`);
        }
      }
    }
  }

  // Every formula must parse: a renderer would otherwise print TeX source.
  for (const [path, text] of markdownFields(exam)) {
    try {
      renderMarkdown(text, { strict: true });
    } catch (e) {
      add(path, `${e.message.replace(/^math: /, "formula does not parse: ")}${e.tex ? ` in $${e.tex}$` : ""}`);
    }
  }
  return out;
}

/**
 * Check an exam document. Returns { valid, problems }, problems as
 * { path, message } — path like "parts[0].questions[1] (Câu 2).figures[0]".
 */
export function validateExam(exam) {
  const problems = schemaProblems(exam);
  if (!problems.length) problems.push(...semanticProblems(exam));
  return { valid: problems.length === 0, problems };
}

/** validateExam, throwing ExamError when the exam is not valid. Returns the exam. */
export function assertExam(exam, what = "the exam") {
  const { valid, problems } = validateExam(exam);
  if (!valid) throw new ExamError(`${what} is not valid (${problems.length} ${problems.length === 1 ? "problem" : "problems"}):`, problems);
  return exam;
}
