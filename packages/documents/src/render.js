/* ============================================================
   render.js — compose + print. Needs Playwright's Chromium (via
   @thichhoc-org/print).
   ============================================================ */
import { openPrinter } from "@thichhoc-org/print";
import { composeDocument } from "./compose.js";

/**
 * Open Chromium once for several documents:
 *   const p = await openDocumentPrinter();
 *   const { pdf } = await p.render(text, { where: "phieu.md", baseDir });
 *   await p.close();
 */
export async function openDocumentPrinter() {
  const printer = await openPrinter();
  return {
    async render(input, { where, baseDir, date } = {}) {
      const { html, options, template } = composeDocument(input, { where, baseDir });
      const result = await printer.print({ html }, { ...options, ...(date && { date }) });
      return { ...result, template };
    },
    close: () => printer.close(),
  };
}

/** One document → { pdf, pages, title, template }. */
export async function renderDocument(input, options = {}) {
  const p = await openDocumentPrinter();
  try {
    return await p.render(input, options);
  } finally {
    await p.close();
  }
}
