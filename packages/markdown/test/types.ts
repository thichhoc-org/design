// Compiled by `pnpm build` (tsc --noEmit): fails if the public types drift from how callers use them.
import { renderMarkdown, renderMath, typeset, formatNumber, isSafeUrl, MarkdownError, NBSP } from "@thichhoc-org/markdown";

const html: string = renderMarkdown("**Câu 1.** Tính $x^2$.", { inline: true, strict: true });
const math: string = renderMath("\\frac{1}{2}", { display: true }) + renderMarkdown("$x$", { mathOutput: "mathml" });
const text: string = typeset("Hình 2") + NBSP + formatNumber(2.5, { fractionDigits: 2 });
const ok: boolean = isSafeUrl("https://thichhoc.com");
try {
  renderMarkdown("$\\frac{$", { strict: true });
} catch (e) {
  if (e instanceof MarkdownError) console.log(e.tex);
}
export { html, math, text, ok };
// @ts-expect-error not an option
renderMarkdown("x", { html: true });
