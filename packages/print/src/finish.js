/* ============================================================
   finish.js — what Chromium's PDF is missing, added with pdf-lib.

     · metadata: title, author (thichhoc.com), subject, keywords,
       language, creator/producer;
     · determinism: Chromium stamps the time into CreationDate and
       ModDate. They are removed (or set to `date` when one is given),
       so the same input gives the same bytes;
     · print-ready: every page grows a slug around its bleed with
       crop marks at the trim corners, and gets BleedBox/TrimBox.

   The page content streams are not touched except to be translated
   for print-ready, so the tagged structure Chromium wrote survives.
   ============================================================ */
import { PDFDocument, PDFName, cmyk } from "pdf-lib";
import { tokens } from "@thichhoc/tokens";

export const PT_PER_MM = 72 / 25.4;
const toPt = (v, unit) => (unit === "pt" ? v : v * PT_PER_MM);

/**
 * @param {Uint8Array} bytes  Chromium's PDF
 * @param {object} o
 * @param {string} o.title
 * @param {string} [o.author]
 * @param {string} [o.subject]
 * @param {string[]} [o.keywords]
 * @param {string} o.lang
 * @param {Date} [o.date]
 * @param {string} o.producer
 * @param {{ trim: {width:number,height:number}, bleed:number } | null} o.printReady  geometry in mm
 * @returns {Promise<{ pdf: Uint8Array, pages: number }>}
 */
export async function finishPdf(bytes, o) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });

  doc.setTitle(o.title, { showInWindowTitleBar: true });
  doc.setAuthor(o.author ?? "thichhoc.com");
  if (o.subject) doc.setSubject(o.subject);
  if (o.keywords?.length) doc.setKeywords(o.keywords);
  doc.setCreator("thichhoc.com");
  doc.setProducer(o.producer);
  doc.setLanguage(o.lang);
  const info = doc.getInfoDict();
  if (o.date) {
    doc.setCreationDate(o.date);
    doc.setModificationDate(o.date);
  } else {
    info.delete(PDFName.of("CreationDate"));
    info.delete(PDFName.of("ModDate"));
  }

  if (o.printReady) addCropMarks(doc, o.printReady);

  // No object streams: plain objects are what prepress tools read best, and
  // tests can find fonts and boxes in the bytes.
  const pdf = await doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false });
  return { pdf, pages: doc.getPageCount() };
}

/* Each page (trim + bleed) is moved onto a larger page with a slug for the
   marks. All boxes in pt, origin bottom-left as PDF has it. */
function addCropMarks(doc, { trim, bleed }) {
  const b = bleed * PT_PER_MM;
  const off = toPt(tokens.print["crop-mark-offset"].value, tokens.print["crop-mark-offset"].unit);
  const len = toPt(tokens.print["crop-mark-length"].value, tokens.print["crop-mark-length"].unit);
  const weight = toPt(tokens.print["crop-mark-weight"].value, tokens.print["crop-mark-weight"].unit);
  const slug = Math.max(off + len, b);
  const W = trim.width * PT_PER_MM;
  const H = trim.height * PT_PER_MM;
  // Registration colour: marks show on every separation.
  const color = cmyk(1, 1, 1, 1);

  for (const page of doc.getPages()) {
    const { height: h } = page.getSize();
    // Chromium's page is trim + 2 × bleed (± rounding); pin its TOP-LEFT to
    // the bleed corner so the text block lands exactly where it was laid out.
    const tx = slug - b;
    const ty = slug + H + b - h;
    page.translateContent(tx, ty);
    page.setMediaBox(0, 0, W + 2 * slug, H + 2 * slug);
    page.setCropBox(0, 0, W + 2 * slug, H + 2 * slug);
    page.setBleedBox(slug - b, slug - b, W + 2 * b, H + 2 * b);
    page.setTrimBox(slug, slug, W, H);

    const x = [slug, slug + W];
    const y = [slug, slug + H];
    // translateContent() also wraps the stream pdf-lib draws into, so the
    // marks are drawn in page coordinates minus that translation.
    const at = ({ x: px, y: py }) => ({ x: px - tx, y: py - ty });
    const line = (start, end) => page.drawLine({ start: at(start), end: at(end), thickness: weight, color });
    for (const cx of x) {
      for (const cy of y) {
        const dx = cx === x[0] ? -1 : 1;
        const dy = cy === y[0] ? -1 : 1;
        // Horizontal mark on the trim line, outside the bleed.
        line({ x: cx + dx * off, y: cy }, { x: cx + dx * (off + len), y: cy });
        // Vertical mark.
        line({ x: cx, y: cy + dy * off }, { x: cx, y: cy + dy * (off + len) });
      }
    }
  }
}
