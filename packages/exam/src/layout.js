/* ============================================================
   layout.js — the 4 / 2 / 1 column choice layout (docs/exam.md §5).

   Picked from RENDERED widths, never from character counts: maths,
   wide letters and figures count at the width they actually take.
   Each list of choices gets 4 columns if its widest choice fits a
   quarter of the line, else 2 if it fits half, else 1 — so a choice
   never wraps inside a 4- or 2-column cell.

   `layoutChoices` runs inside the page: in Chromium before printing
   (the print engine's `prepare` pass) and as the static web paper's
   only script (on load and on resize). It is serialised with
   Function.prototype.toString, so it must not close over anything.
   ============================================================ */

/** Set data-cols on every .ex-choices list from the measured widths. */
export function layoutChoices() {
  const lists = document.querySelectorAll(".ex-choices");
  for (const list of lists) {
    // Measure every choice at its natural one-line width.
    list.classList.add("ex-choices--measure");
    let widest = 0;
    for (const item of list.children) widest = Math.max(widest, item.getBoundingClientRect().width);
    list.classList.remove("ex-choices--measure");
    list.dataset.cols = "1";
    const style = getComputedStyle(list);
    const gap = parseFloat(style.columnGap) || 0;
    const width = list.getBoundingClientRect().width;
    // Half a pixel of slack: print layout may round differently from this pass.
    const fits = (n) => widest + 0.5 <= (width - gap * (n - 1)) / n;
    list.dataset.cols = fits(4) ? "4" : fits(2) ? "2" : "1";
  }
  return lists.length;
}

/** The script the static web paper carries: lay out now, when fonts arrive, and on resize. */
export function layoutScript() {
  return [
    "(() => {",
    `  const layout = ${layoutChoices.toString()};`,
    "  const run = () => { try { layout(); } catch (e) {} };",
    "  run();",
    "  if (document.fonts) document.fonts.ready.then(run);",
    "  let frame = 0;",
    "  addEventListener('resize', () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(run); });",
    "})();",
  ].join("\n");
}
