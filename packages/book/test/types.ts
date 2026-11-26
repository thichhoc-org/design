// Compiled by `pnpm build` (tsc --noEmit): fails if the public types drift from how callers use them.
import { BookError, coverGeometry, ean13Svg, loadBook, parseIsbn, readerHtml, renderBook, spineWidth, type Book } from "@thichhoc-org/book";

async function run() {
  try {
    const book: Book = loadBook("examples/ham-so");
    const { interior, cover } = await renderBook(book, { printReady: true });
    const pages: number = interior.pages;
    const spine: number = cover.geometry.spine;
    const html: string = readerHtml(book);
    return [pages, spine, html, ean13Svg(parseIsbn("978-604-0-00000-2")), spineWidth(240), coverGeometry("book", 240).width];
  } catch (e) {
    if (e instanceof BookError) console.log(e.where);
    throw e;
  }
}
export { run };
// @ts-expect-error not a book format
coverGeometry("slide", 10);
