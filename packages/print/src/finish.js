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
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, cmyk } from "pdf-lib";
import { tokens } from "@thichhoc-org/tokens";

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
 * @param {{ trim: {width:number,height:number}, bleed:number, folds?: number[] } | null} o.printReady  geometry in mm;
 *        folds: x of fold marks in mm from the left trim edge
 * @param {boolean} [o.locate]  the result has `locations` (see readLocations)
 * @returns {Promise<{ pdf: Uint8Array, pages: number }>}
 */
export async function finishPdf(bytes, o) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  // Before anything moves: where Chromium put each named destination.
  const locations = o.locate ? readLocations(doc) : undefined;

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
  return { pdf, pages: doc.getPageCount(), locations };
}

/* PDF names escape bytes as #xx; ids are UTF-8. */
function decodeName(name) {
  const raw = name.asString().slice(1);
  const bytes = [];
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === "#" && /^[0-9a-f]{2}$/i.test(raw.slice(i + 1, i + 3))) {
      bytes.push(parseInt(raw.slice(i + 1, i + 3), 16));
      i += 2;
    } else bytes.push(raw.charCodeAt(i));
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

/**
 * The named destinations Chromium wrote (one per element a link points at):
 * { [id]: { page, x, y } } — page counted from 1, x and y in mm from the
 * top-left corner of the page area (the box inside the page margins, which
 * is where Chromium puts the origin of its destinations), so they do not
 * change with print-ready.
 */
export function readLocations(doc) {
  const out = {};
  const dests = doc.catalog.lookupMaybe(PDFName.of("Dests"), PDFDict);
  if (!dests) return out;
  const pages = new Map(doc.getPages().map((p, i) => [p.ref.toString(), { index: i + 1, height: p.getHeight() }]));
  for (const [key, value] of dests.entries()) {
    const dest = doc.context.lookup(value);
    const arr = dest instanceof PDFArray ? dest : dest instanceof PDFDict ? dest.lookupMaybe(PDFName.of("D"), PDFArray) : null;
    if (!arr) continue;
    const page = pages.get(arr.get(0)?.toString());
    if (!page) continue;
    const num = (i) => {
      const v = arr.lookup(i);
      return v instanceof PDFNumber ? v.asNumber() : 0;
    };
    const mmOf = (pt) => +(pt / PT_PER_MM).toFixed(2);
    out[decodeName(key)] = { page: page.index, x: mmOf(num(2)), y: mmOf(page.height - num(3)) };
  }
  return out;
}

/* Each page (trim + bleed) is moved onto a larger page with a slug for the
   marks. All boxes in pt, origin bottom-left as PDF has it. */
function addCropMarks(doc, { trim, bleed, folds = [] }) {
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
    // Fold marks (a cover's spine edges): vertical, above and below the trim.
    for (const f of folds) {
      const fx = slug + f * PT_PER_MM;
      line({ x: fx, y: y[0] - off }, { x: fx, y: y[0] - off - len });
      line({ x: fx, y: y[1] + off }, { x: fx, y: y[1] + off + len });
    }
  }
}
