// Compiled by `pnpm build` (tsc --noEmit): fails if the public types drift from how callers use them.
import { FORMATS, PrintError, openPrinter, pageCss, printSettled, renderPdf, renderPng, type Format, type Location, type PrintOptions } from "@thichhoc-org/print";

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
  const { png, width }: { png: Uint8Array; width: number } = await renderPng("<h1>Bìa</h1>", {
    format: "slide",
    margin: [0, 0, 0, 0],
    inspect: () => [...document.querySelectorAll("h1")].filter((h) => !h.textContent).map(() => "empty heading"),
  });
  return [pdf, pages, formats, css, png, width];
}
async function settled() {
  const p = await openPrinter();
  const { locations, passes } = await printSettled(p, (found: Record<string, Location> | null) => ({
    source: `<h1 id="t">Sách</h1><p>Trang ${found?.t?.page ?? "00"}</p>`,
    options: { format: { width: 352, height: 240 }, pageText: { head: ["", "Chương 1"] }, header: { right: "{head}" }, foldMarks: [170, 182] },
  }));
  const page: number = locations.t.page;
  await p.close();
  return [page, passes];
}
export { run, settled };
// @ts-expect-error not a format
renderPdf("x", { format: "letter" });
