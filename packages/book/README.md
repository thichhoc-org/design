# @thichhoc-org/book

thichhoc books: a directory of Markdown chapters plus a `book.yaml` → a
print-ready interior PDF (half title, title and copyright pages, contents,
preface, parts and chapters with lesson blocks, chapter notes, answers, index,
colophon — every page number computed) and its cover spread (back, spine sized
from the page count and paper, front; EAN-13 of the ISBN drawn in code; bleed,
crop and fold marks). The same source gives a web reader edition. Built on
`@thichhoc-org/print` and `@thichhoc-org/markdown`. Full guide:
[docs/publications/book.md](../../docs/publications/book.md).

```bash
pnpm --filter @thichhoc-org/print exec playwright install chromium   # once
pnpm --filter @thichhoc-org/book book examples/ham-so -o /tmp/ham-so --web
#   noi-dung.pdf  interior, print-ready (--screen: no bleed or marks)
#   bia.pdf       cover spread (--cover-pages n: size the spine for n pages)
#   web/          the web edition with its fonts
```

```js
import { loadBook, renderBook, renderInterior, renderCover, readerHtml, spineWidth, ean13Svg } from "@thichhoc-org/book";

const book = loadBook("examples/ham-so");                 // throws BookError with file:line
const { interior, cover } = await renderBook(book);       // { pdf, pages, passes }, { pdf, geometry }
const article = readerHtml(book);                         // + "@thichhoc-org/book/reader.css"
spineWidth(320, { caliper: 0.1 });                        // 16.5 (mm)
```

| Script | |
|---|---|
| `book` | the CLI, `thichhoc-book <dir\|book.yaml>` |
| `sample` | render `examples/ham-so` → `dist/` (PDFs, a PNG per spread, cover, web light/dark; needs Chromium and poppler's `pdftoppm`), write `stamp.json` |
| `check` | no browser: the committed sample matches its sources (stamp) |
| `test` | unit tests (no browser): ISBN and EAN-13 (decoded independently), spine, gutter, parsing, notes, answers, index, page texts, blank pages, web edition |
| `test:pdf` | Chromium: recto starts, running heads and folios, colophon on the last verso, cover trim, bleed and spine |
