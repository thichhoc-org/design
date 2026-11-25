// Compiled by `pnpm build` (tsc --noEmit): fails if the public types drift from how callers use them.
import { FORMATS, PrintError, openPrinter, pageCss, renderPdf, type Format, type PrintOptions } from "@thichhoc/print";

const options: PrintOptions = {
  format: "book",
  header: { left: "thichhoc.com", right: "Chương 1" },
  footer: { right: "Trang {page}/{pages}" },
  firstPage: { header: null },
  duplex: true,
  printReady: true,
  keywords: ["toán", "lớp 12"],
  date: new Date("2026-11-26"),
  prepare: () => document.body.classList.add("ready"),
};
const formats: Format[] = FORMATS;
const css: string = pageCss({ format: "a5", footer: null });
async function run() {
  const { pdf, pages }: { pdf: Uint8Array; pages: number } = await renderPdf({ markdown: "# Đề" }, options);
  const p = await openPrinter();
  try {
    await p.print("<h1>Đề</h1>", { format: "a4" });
  } catch (e) {
    if (e instanceof PrintError) console.log(e.problems.join("\n"));
  } finally {
    await p.close();
  }
  return [pdf, pages, formats, css];
}
export { run };
// @ts-expect-error not a format
renderPdf("x", { format: "letter" });
