# @thichhoc-org/markdown

Authored text — exam stems, choices, solutions, handouts — from Markdown with
TeX to sanitised HTML. One renderer for the React exam UI (browser) and the
exam renderer / print engine (Node): pure JavaScript, no DOM, no Node
built-ins.

- **Markdown**: CommonMark + GitHub tables and strikethrough.
- **Math**: `$…$` inline, `$$…$$` display (own lines or inline), `\ce{}` for
  chemistry. KaTeX output is HTML (for the eye) + MathML (for screen readers):
  no client JavaScript.
- **Sanitised**: raw HTML is escaped; links and images keep only relative,
  http(s), mailto, tel and raster `data:` URLs; KaTeX never trusts a formula
  (`\href`, `\url`, `\includegraphics`, `\html…` are refused).
- **Vietnamese**: no-break space after `Câu`/`Hình`/`Bảng`/`Bài`… before a
  number and between a number and its unit; punctuation stays with the formula
  before it; `2,5` in TeX is a decimal comma; never any soft hyphen.

```js
import { renderMarkdown, renderMath, formatNumber } from "@thichhoc-org/markdown";
import "@thichhoc-org/markdown/markdown.css"; // KaTeX CSS + fonts, math and Vietnamese rules

renderMarkdown("**Câu 3.** Cho $x = 2,5$. Tính diện tích hình vuông cạnh 5 cm.");
// <p><strong>Câu 3.</strong> Cho <span class="katex">…2,5…</span>. Tính … cạnh 5 cm.</p>
//                 ^ no-break space                                  ^ no-break space
renderMarkdown("*A.* $x = -1$", { inline: true });   // no <p>, for a choice or a cell
renderMarkdown("$\\frac{$", { strict: true });       // throws MarkdownError
formatNumber(12345.5);                                // "12 345,5"
```

The stylesheet imports `katex/dist/katex.min.css` by package name; bundlers
(Next.js, Vite) resolve it and copy KaTeX's fonts. `@thichhoc-org/print` inlines it
itself.

```bash
pnpm --filter @thichhoc-org/markdown test
```
