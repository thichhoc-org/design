/* @thichhoc-org/documents — everyday documents (worksheets, handouts, formula
   sheets, letters, quotations, reports, certificates) from Markdown + front
   matter to PDF, and the Word templates. See docs/publications/documents.md. */
export { COMPANY, companyOf } from "./company.js";
export { composeDocument } from "./compose.js";
export { renderBody, splitSections } from "./body.js";
export { SpecError, parseDocument } from "./spec.js";
export { TEMPLATES } from "./templates/index.js";
export { ND30 } from "./templates/official-letter.js";
export { qrSvg, qrModules } from "./qr.js";
export { amountInWords, longDate, shortDate } from "./text.js";
export { openDocumentPrinter, renderDocument } from "./render.js";
export { buildOfficeTemplates, OFFICE_FILES } from "./office.js";
