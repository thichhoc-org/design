# @thichhoc-org/documents

thichhoc's everyday documents as Markdown + front matter → A4 PDF, on
`@thichhoc-org/print`: worksheet (phiếu học tập, with answer space and a QR code to
the online version), lesson handout, formula sheet, letter on letterhead,
official letter in the format of Nghị định 30/2020, quotation / payment
request, report and certificate. Plus Word templates generated from the
tokens (`office/`). Full guide: [docs/publications/documents.md](../../docs/publications/documents.md).

```bash
pnpm --filter @thichhoc-org/print exec playwright install chromium   # once
pnpm --filter @thichhoc-org/documents render examples/phieu-hoc-tap.md -o /tmp/phieu.pdf
pnpm --filter @thichhoc-org/documents render -- --templates           # templates and their fields
```

```js
import { renderDocument, composeDocument, buildOfficeTemplates } from "@thichhoc-org/documents";

const { pdf, pages } = await renderDocument(markdownWithFrontMatter, { where: "phieu.md", baseDir: dir });
const { html, options } = composeDocument(markdownWithFrontMatter); // no browser
```

| Script | |
|---|---|
| `examples` | render `examples/*.md` → PDF + PNG per page (needs Chromium and poppler's `pdftoppm`), write `stamp.json` |
| `office` | rebuild `office/*.docx` (deterministic) |
| `check` | no browser: samples match their sources (stamp), .docx files match a fresh build byte for byte |
| `test` | unit tests (no browser) |
| `test:pdf` | Chromium: real PDFs, fonts embedded, determinism |

Fonts: the brand faces come from `@thichhoc-org/brand`; `fonts/` holds Tinos
(SIL OFL 1.1, metric-compatible with Times New Roman) for the official letter
only.
