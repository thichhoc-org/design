# @thichhoc-org/print

Paged documents — exams, books, handouts, slides — to PDF. HTML or Markdown
in, a deterministic PDF out, laid out by Playwright's Chromium on the design
tokens: `@page` sizes and margins, running heads and footers with
`Trang x/y`, the brand fonts and KaTeX embedded, PDF metadata, and bleed +
crop marks for trimmed products. Full guide: [docs/print.md](../../docs/print.md).

```bash
pnpm --filter @thichhoc-org/print exec playwright install chromium   # once
pnpm --filter @thichhoc-org/print print examples/phieu-hoc-tap.md -o /tmp/phieu.pdf
```

## Worked example

```js
import { writeFile } from "node:fs/promises";
import { renderPdf } from "@thichhoc-org/print";

const markdown = `# Phiếu học tập — Hàm số bậc ba

**Câu 1.** Cho hàm số $y = x^3 - 3x + 2$. Hàm số đạt cực đại tại điểm nào?

**Câu 2.** Một bể nước dài 1,5 m, rộng 80 cm. Tính $\\int_0^1 (3x^2 + 0,5)\\,dx$.`;

const { pdf, pages } = await renderPdf(
  { markdown },
  {
    format: "a4",                                       // a4 | a5 | book | b5 | slide
    header: { left: "thichhoc.com", right: "Lớp 12" },
    firstPage: { header: null },
    // footer defaults to { right: "Trang {page}/{pages}" }
    keywords: ["toán", "lớp 12"],
  },
);
await writeFile("phieu.pdf", pdf); // same input → same bytes
```

A template passes `{ html }` (fragment or full document) plus its `css`, and
`baseDir` for figures. For a batch, `openPrinter()` keeps one Chromium open:
`const p = await openPrinter(); await p.print(source, options); await p.close()`.
Failures (a missing figure, a network URL, text falling back to a system font,
a formula that does not parse) reject with `PrintError` whose `problems` lists
each one.

## Tests

```bash
pnpm --filter @thichhoc-org/print test       # no browser
pnpm --filter @thichhoc-org/print test:pdf   # Chromium: real PDFs, determinism
```
