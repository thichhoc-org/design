/* @thichhoc-org/slides — Markdown decks → an HTML deck, PDF, PNG; a PPTX template.
   Node only (reads the stylesheets and fonts from disk). See docs/publications/slides.md. */
export { LAYOUTS, THEMES, LAYOUT_THEME, DeckError, parseDeck, blocksOf } from "./parse.js";
export { deckDocument, slideHtml, slidesHtml, deckCss, linkedFiles } from "./html.js";
export { PROJECTION, MIN_TEXT_PX, geometry, themeCss, themeColours, contrast } from "./theme.js";
export { loadDeck, openExporter, renderDeckPdf, renderSlidePngs, buildDeck, screenHead, inspectSlides } from "./export.js";
export { buildPptx } from "./pptx.js";
