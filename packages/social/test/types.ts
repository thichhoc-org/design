// Compiled by `pnpm build` (tsc --noEmit): fails if the public types drift from how callers use them.
import { buildHtml, expandSpec, openRenderer, validateSpec, FORMATS, type Spec, type Slide } from "@thichhoc-org/social";

const spec: Spec = {
  format: "post-portrait",
  layout: "list",
  title: "3 cách nhớ từ mới",
  $comment: "allowed",
  slides: [{ layout: "title" }, { items: ["Một"], start: 1 }],
};
const slides: Slide[] = expandSpec(spec);
const html: string = buildHtml(validateSpec({ format: "og", layout: "tip", title: "a" }), { safeOverlay: true });
const formats: string[] = FORMATS;
async function run() {
  const r = await openRenderer();
  const { png, fit }: { png: Uint8Array; fit: number } = await r.render(slides[0]);
  await r.close();
  return [png, fit, html, formats];
}
// @ts-expect-error not a format
const bad: Spec = { format: "tiktok", layout: "tip" };
void run;
void bad;
