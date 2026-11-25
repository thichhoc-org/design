/* ============================================================
   official-letter.js — công văn in the administrative format of
   Nghị định 30/2020/NĐ-CP, Phụ lục I (thể thức và kỹ thuật trình
   bày văn bản hành chính).

   The decree fixes the typeface (Times New Roman, black), the
   margins, every element's size, case and weight, and where each
   sits on the page (the numbered "ô" of Mục IV). A company is not a
   state body, but letters to one are expected in this format, so
   the template follows it to the letter and the brand stays out:
   no lockup, no brand faces, no accent colour. The only brand
   element is the website in ô 13 (address, phone, email, website),
   which the format itself provides for.

   Times New Roman is a Monotype font nobody may commit; the PDF
   uses Tinos (SIL OFL 1.1, committed in fonts/), which is metric-
   compatible: every glyph has Times New Roman's advance width, so
   lines break exactly where they would in Word. The .docx template
   (office/cong-van.docx) names Times New Roman itself.

   The numbers below are the decree's, not design tokens: changing
   them breaks the format, so they live here with their source.
   ============================================================ */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderBody } from "../body.js";
import { companyOf, formatPhone } from "../company.js";
import { longDate, text } from "../text.js";

const FONT_DIR = fileURLToPath(new URL("../../fonts/", import.meta.url));

/** The decree's values, Phụ lục I. Sizes in pt, margins in mm. */
export const ND30 = Object.freeze({
  /** I.3: top and bottom 20–25, left 30–35, right 15–20 → the smallest of each. [top, right, bottom, left] */
  margin: [20, 15, 20, 30],
  /** II.1: Quốc hiệu 12–13 bold caps; Tiêu ngữ 13–14 bold. Footnote 1: sizes rise together (12 → 13 → 13). */
  nation: 12,
  motto: 13,
  /** II.2: issuing body 12–13 bold caps; parent body same size, regular. */
  org: 12,
  /** II.3: "Số" 13. */
  number: 13,
  /** II.4: place and date 13–14 italic, matched to the motto. */
  date: 13,
  /** II.5: công văn trích yếu (V/v) 12–13, 6 pt below the number. */
  about: 12,
  /** II.6 + V.6: body 13–14, justified, first line indented 1–1.27 cm, ≥ 6 pt between paragraphs, single to 1.5 line spacing. */
  body: 14,
  indent: 12.7,
  paragraphGap: 6,
  leading: 1.3,
  /** II.7: authority and title 13–14 bold caps; name 13–14 bold. */
  signer: 14,
  /** II.9: "Kính gửi" 13–14; "Nơi nhận:" 12 bold italic; its list 11. */
  recipients: 11,
  recipientsLabel: 12,
  /** III.3: drafter's initials and copies, 11. III.4: address and contacts 11–12 under a full-width rule. */
  drafter: 11,
  contact: 11,
  /** I.7: page numbers 13–14, centred in the top margin, none on page 1. */
  folio: 13,
  /** Room left for the handwritten signature and the seal. */
  signatureSpace: 30,
});

/** Tinos, from fonts/fonts.json: the four faces the letter uses. */
const MANIFEST = JSON.parse(readFileSync(`${FONT_DIR}fonts.json`, "utf8"));
export const TIMES_METRIC_FONTS = Object.values(MANIFEST.files).map((f) => ({
  family: f.family,
  file: `${FONT_DIR}${f.file}`,
  weight: f.weight,
  style: f.style,
}));

/* "- Bộ Nội vụ;" … "- Bộ Tài chính." — a dash at the start, ";" after each, "." after the last. */
const punctuate = (items) => items.map((s, i) => `- ${String(s).trim().replace(/[;.,]+$/, "")}${i === items.length - 1 ? "." : ";"}`);

/** Số, ký hiệu: "05/THICHHOC-KD" — a number below 10 takes a leading zero (II.3). */
function checkNumber(n, where) {
  const m = /^(\d+)\/([A-ZĐ0-9]+(?:-[A-ZĐ0-9]+)*)$/u.exec(String(n));
  if (!m) throw new Error(`${where}: "number" is <số>/<KÝ HIỆU> in capitals joined by "-" with no spaces, e.g. 05/THICHHOC-KD`);
  if (+m[1] < 10 && m[1].length < 2) throw new Error(`${where}: a number below 10 takes a leading zero — ${m[1].padStart(2, "0")}/${m[2]}`);
}

export const officialLetter = {
  name: "official-letter",
  label: "Công văn (Nghị định 30/2020)",
  family: "official",
  fields: {
    /** Cơ quan chủ quản trực tiếp, if any (above the company name). */
    parent: "string",
    /** Số, ký hiệu without "Số:": 15/THICHHOC-KD. */
    number: "string",
    /** Địa danh. Default the company's city. */
    place: "string",
    /** YYYY-MM-DD. */
    date: "string",
    /** Trích yếu, after "V/v". */
    about: "string",
    /** Kính gửi: one recipient, or a list. */
    to: "string|array",
    /** { onBehalf: "TM. CÔNG TY" | "KT. GIÁM ĐỐC", title: "GIÁM ĐỐC", name }. Default the legal representative. */
    signer: "object",
    /** Nơi nhận, before the archive line. Default ["Như trên"]. */
    recipients: "array",
    /** The archive line after "Lưu:": "VT, KD". */
    archive: "string",
    /** Ô 12, drafter's initials and number of copies: "KD(02)". */
    drafter: "string",
    /** Ô 13: address, phone, email and website at the foot of page 1. Default true. */
    contact: "boolean",
  },
  required: ["number", "date", "about", "to"],
  compose(spec, { where }) {
    const c = companyOf(spec);
    checkNumber(spec.number, where);
    const to = Array.isArray(spec.to) ? spec.to : [spec.to];
    const signer = {
      onBehalf: spec.signer?.onBehalf,
      title: spec.signer?.title ?? c.representative.title,
      name: spec.signer?.name ?? c.representative.name,
    };
    const recipients = punctuate([...(spec.recipients ?? ["Như trên"]), `Lưu: ${spec.archive ?? "VT"}`]);
    const up = (s) => text(String(s).toLocaleUpperCase("vi"));

    const head =
      `<table class="nd30-head" role="presentation">` +
      `<tr><td class="nd30-org">${spec.parent ? `<p class="nd30-parent">${up(spec.parent)}</p>` : ""}<p class="nd30-org-name"><span>${up(c.name)}</span></p></td>` +
      `<td class="nd30-nation"><p class="nd30-qh">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p><p class="nd30-tn"><span>Độc lập - Tự do - Hạnh phúc</span></p></td></tr>` +
      `<tr><td><p class="nd30-number">Số: ${text(spec.number)}</p></td>` +
      `<td><p class="nd30-date">${text(spec.place ?? c.city)}, ${longDate(spec.date)}</p></td></tr>` +
      `<tr><td><p class="nd30-about">V/v ${text(spec.about)}</p></td><td></td></tr>` +
      `</table>`;
    const kinhGui =
      to.length === 1
        ? `<div class="nd30-to"><p>Kính gửi: ${text(to[0])}</p></div>`
        : `<div class="nd30-to nd30-to--many"><span>Kính gửi:</span><div>${punctuate(to).map((t) => `<p>${text(t)}</p>`).join("")}</div></div>`;
    const sign =
      `<table class="nd30-foot" role="presentation"><tr>` +
      `<td class="nd30-recipients"><p class="nd30-recipients-label">Nơi nhận:</p>${recipients.map((r) => `<p>${text(r)}</p>`).join("")}` +
      (spec.drafter ? `<p class="nd30-drafter">${text(spec.drafter)}</p>` : "") +
      `</td>` +
      `<td class="nd30-signer">${signer.onBehalf ? `<p class="nd30-role">${up(signer.onBehalf)}</p>` : ""}<p class="nd30-role">${up(signer.title)}</p>` +
      `<div class="nd30-sign-space" aria-hidden="true"></div><p class="nd30-name">${text(signer.name)}</p></td>` +
      `</tr></table>`;
    const html =
      `<article class="th-doc th-doc--nd30">${head}${kinhGui}<div class="nd30-body">${renderBody(spec.body, { where })}</div>${sign}</article>`;

    // Ô 13 sits in the bottom margin: two lines at most, so the country is left out of the address.
    const contact = [
      `Địa chỉ: ${c.address.replace(/,\s*Việt Nam$/, "")}`,
      [c.phone && `ĐT: ${formatPhone(c.phone)}`, c.email && `Email: ${c.email}`, c.website && `Website: ${c.website}`].filter(Boolean).join(" · "),
    ].join("\n");
    const [top, right, bottom, left] = ND30.margin;
    return {
      html,
      options: {
        title: spec.title ?? `Công văn số ${spec.number} — V/v ${spec.about}`,
        author: c.name,
        // [top, outside, bottom, inside]; single-sided: outside = right.
        margin: [top, right, bottom, left],
        header: { center: "{page}" },
        footer: null,
        firstPage: { header: null, footer: spec.contact === false ? null : { left: contact } },
        fonts: TIMES_METRIC_FONTS,
      },
    };
  },
};

/**
 * The letter's stylesheet, written from ND30. Black is the decree's ("màu
 * đen", I.4), not a brand colour: this is the one template that does not use
 * the ink token.
 */
export function officialLetterCss() {
  const n = ND30;
  const face = `"Tinos", "Times New Roman", serif`;
  return `
.th-doc--nd30, .th-doc--nd30 :is(h1, h2, h3, h4, p, li, td, th, span, div, b, strong, em) {
  font-family: ${face};
  color: black;
  letter-spacing: 0;
}
.th-doc--nd30 { font-size: ${n.body}pt; line-height: ${n.leading}; }
.th-doc--nd30 p { margin: 0; orphans: 2; widows: 2; }
.th-doc--nd30 b, .th-doc--nd30 strong, .th-doc--nd30 th { font-weight: 700; }

/* Ô 1–5b: two columns, three rows, so "Số" and the date share a line (II.4). */
.nd30-head { width: 100%; border-collapse: collapse; margin: 0 0 ${n.paragraphGap * 3}pt; font-size: inherit; line-height: 1.15; }
.nd30-head td { border: 0; padding: 0; vertical-align: top; text-align: center; }
.nd30-head td:first-child { width: 38%; }
.nd30-parent { font-size: ${n.org}pt; }
.nd30-org-name, .nd30-tn { display: flex; justify-content: center; }
.nd30-org-name span { font-size: ${n.org}pt; font-weight: 700; display: inline-flex; flex-direction: column; align-items: center; }
/* II.2: a rule under the issuing body, 1/3–1/2 of the line, centred. */
.nd30-org-name span::after { content: ""; width: 40%; border-bottom: 0.5pt solid black; margin-top: 2pt; }
.nd30-qh { font-size: ${n.nation}pt; font-weight: 700; white-space: nowrap; }
/* II.1: the motto underlined by a rule as long as the line. */
.nd30-tn span { font-size: ${n.motto}pt; font-weight: 700; padding-bottom: 1pt; border-bottom: 0.5pt solid black; }
.nd30-head tr:nth-child(2) td { padding-top: ${n.paragraphGap}pt; }
.nd30-number { font-size: ${n.number}pt; }
.nd30-date { font-size: ${n.date}pt; font-style: italic; }
.nd30-about { font-size: ${n.about}pt; margin-top: ${n.paragraphGap}pt; }

/* Ô 9a: "Kính gửi:" — several recipients line up under the colon. */
.nd30-to { display: flex; justify-content: center; gap: 0.3em; margin: 0 0 ${n.paragraphGap * 2}pt; }
.nd30-to--many > div { text-align: left; }

/* Ô 6: justified, first line indented, ≥ 6 pt between paragraphs. */
.nd30-body p, .nd30-body li { text-align: justify; margin: 0 0 ${n.paragraphGap}pt; }
.nd30-body > p { text-indent: ${n.indent}mm; }
.nd30-body ul, .nd30-body ol { margin: 0 0 ${n.paragraphGap}pt; padding-left: ${n.indent * 2}mm; }
.nd30-body h2, .nd30-body h3 { font-size: ${n.body}pt; font-weight: 700; margin: ${n.paragraphGap}pt 0; text-indent: ${n.indent}mm; }
.nd30-body table { font-size: ${n.recipientsLabel}pt; width: 100%; }
.nd30-body th, .nd30-body td { border: 0.5pt solid black; }

/* Ô 7 and 9b: "Nơi nhận" level with the signer's title, flush left. */
.nd30-foot { width: 100%; border-collapse: collapse; margin-top: ${n.paragraphGap * 2}pt; break-inside: avoid; font-size: inherit; }
.nd30-foot td { border: 0; padding: 0; vertical-align: top; }
.nd30-recipients { width: 50%; font-size: ${n.recipients}pt; line-height: 1.2; }
.nd30-recipients-label { font-size: ${n.recipientsLabel}pt; font-weight: 700; font-style: italic; }
.nd30-drafter { font-size: ${n.drafter}pt; margin-top: ${n.paragraphGap * 2}pt !important; }
.nd30-signer { text-align: center; font-size: ${n.signer}pt; line-height: 1.2; }
.nd30-role { font-weight: 700; }
.nd30-sign-space { height: ${n.signatureSpace}mm; }
.nd30-name { font-weight: 700; }

/* I.7: page number centred in the top margin, none on page 1. III.4: ô 13 under a full-width rule. */
@page {
  @top-center { font-family: ${face}; font-size: ${n.folio}pt; font-weight: 400; letter-spacing: 0; color: black; }
}
@page :first {
  @bottom-left {
    font-family: ${face}; font-size: ${n.contact}pt; font-weight: 400; letter-spacing: 0; color: black;
    white-space: pre-wrap; text-align: left; vertical-align: top;
    border-top: 0.5pt solid black; padding-top: 2pt; width: 100%;
  }
}
`;
}
