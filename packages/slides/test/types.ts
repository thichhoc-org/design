// Compiled by `pnpm build` (tsc --noEmit): fails if the public types drift from how callers use them.
import { DeckError, LAYOUTS, buildDeck, buildPptx, deckDocument, loadDeck, openExporter, parseDeck, type Deck, type Layout } from "@thichhoc-org/slides";

const deck: Deck = parseDeck("---\ntitle: Thử\n---\n# Bìa");
const layouts: Layout[] = LAYOUTS;
const html: string = deckDocument(deck, { mode: "screen" });
async function run() {
  const { deck: d, baseDir } = loadDeck("deck.md");
  const files: string[] = buildDeck(d, { outDir: "out", baseDir });
  const ex = await openExporter();
  try {
    const { pdf, pages }: { pdf: Uint8Array; pages: number } = await ex.pdf(d, { baseDir, answers: false });
    const png: Uint8Array = await ex.png(d, 1, { baseDir, step: 0 });
    const pptx: Uint8Array = await buildPptx();
    return [pdf, pages, png, pptx, files, layouts, html];
  } catch (e) {
    if (e instanceof DeckError) console.log(e.problems.join("\n"));
  } finally {
    await ex.close();
  }
}
export { run };
// @ts-expect-error not a layout
const bad: Layout = "poster";
export { bad };
