/* ============================================================
   pages.js — after a print pass: which page is which.

   From the located regions (html.js) this works out, for every page:
     · head  — the running head: the chapter on a verso (left, even),
               the section current on that page on a recto (right,
               odd) — the first section starting on the page, else the
               one carried over; none on openers, blank pages and the
               title pages;
     · folio — the page number, on pages that show one.
   Numbering is continuous from the half title (Vietnamese practice,
   and the printed number is the PDF viewer's page number).
   ============================================================ */

/** pageText for @thichhoc-org/print: { head: [...], folio: [...] }, one entry per page. */
export function pageTexts(regionList, locations, pages) {
  const head = Array(pages).fill("");
  const folio = Array(pages).fill("");
  for (const r of regionList) {
    const start = locations[r.id]?.page;
    const stop = locations[`${r.id}-end`]?.page;
    if (!start || !stop) continue;
    for (let p = start; p <= stop; p++) {
      if (r.folio) folio[p - 1] = String(p);
      if (r.opener && p === start) continue;
      const verso = p % 2 === 0;
      if (verso) head[p - 1] = plain(r.verso ?? "");
      else if (r.recto === "sections") head[p - 1] = currentSection(r, locations, p);
      else head[p - 1] = r.recto ?? "";
    }
  }
  return { head, folio };
}

/* Running heads are plain text: drop Markdown emphasis and TeX delimiters. */
const plain = (s) => String(s).replace(/[*_`$\\]/g, "");

function currentSection(region, locations, page) {
  let current = null;
  for (const s of region.sections ?? []) {
    const at = locations[s.id]?.page;
    if (!at || at > page) break;
    if (at === page) return `${s.number} ${plain(s.title)}`;
    current = s;
  }
  return current ? `${current.number} ${plain(current.title)}` : plain(region.fallback ?? "");
}

/** Pages no region covers: the blanks a recto break left. */
export function blankPages(regionList, locations, pages) {
  const covered = new Set();
  for (const r of regionList) {
    const start = locations[r.id]?.page;
    const stop = locations[`${r.id}-end`]?.page;
    for (let p = start; start && p <= stop; p++) covered.add(p);
  }
  return Array.from({ length: pages }, (_, i) => i + 1).filter((p) => !covered.has(p));
}

/**
 * Which regions need a blank page before them so that each starts on its
 * `side`. `located` is a pass's locations and `used` the blanks that pass
 * had: every region starts a page, so taking those blanks away gives where
 * each would start with none, and one walk through the book puts them back
 * where they are needed — a single pass settles it.
 */
export function blanksNeeded(regionList, located, used = new Set()) {
  const need = new Set();
  let removed = 0;
  let added = 0;
  for (const r of regionList) {
    const at = located[r.id]?.page;
    if (!at) continue;
    if (used.has(r.id)) removed += 1;
    const page = at - removed + added;
    const odd = page % 2 === 1;
    if ((r.side === "recto" && !odd) || (r.side === "verso" && odd)) {
      need.add(r.id);
      added += 1;
    }
  }
  return need;
}
