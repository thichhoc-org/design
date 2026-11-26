// Compiled by `pnpm build` (tsc --noEmit): fails if the public types drift from how callers use them.
import {
  COMPANY,
  OFFICE_FILES,
  SpecError,
  TEMPLATES,
  amountInWords,
  buildOfficeTemplates,
  composeDocument,
  openDocumentPrinter,
  qrSvg,
  renderDocument,
  type DocumentSpec,
  type TemplateName,
} from "@thichhoc-org/documents";

const spec: DocumentSpec = { template: "worksheet", title: "Phân số", body: "## Tính\n\n{{lines 3}}" };
const names: TemplateName[] = Object.keys(TEMPLATES) as TemplateName[];
const { html, options } = composeDocument(spec, { where: "phieu.md" });
const words: string = amountInWords(1250000);
const svg: string = qrSvg("https://thichhoc.com", { ecc: "M" });
const tax: string = COMPANY.taxId;
async function run() {
  const { pdf, pages, template } = await renderDocument("---\ntemplate: handout\ntitle: x\n---\n", { baseDir: "." });
  const p = await openDocumentPrinter();
  try {
    await p.render(spec);
  } catch (e) {
    if (e instanceof SpecError) console.log(e.message);
  } finally {
    await p.close();
  }
  const files: Record<string, Uint8Array> = await buildOfficeTemplates();
  return [pdf, pages, template, files, OFFICE_FILES, html, options.format, names, words, svg, tax];
}
export { run };
// @ts-expect-error not a template
const bad: DocumentSpec = { template: "poster" };
