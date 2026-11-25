# @thichhoc-org/slides

Slide decks in the thichhoc look. A Markdown file — one `---` per slide —
becomes an HTML deck (keyboard navigation, presenter view with notes and a
timer), a PDF through `@thichhoc-org/print`, 1920 × 1080 PNGs of single slides;
`templates/thichhoc-slides.pptx` is the PowerPoint / Google Slides template
generated from the tokens. Full guide: [docs/publications/slides.md](../../docs/publications/slides.md).

```bash
pnpm --filter @thichhoc-org/print exec playwright install chromium   # once per machine
pnpm --filter @thichhoc-org/slides slides build examples/bai-giang-luc-hap-dan/deck.md -o /tmp/deck
pnpm --filter @thichhoc-org/slides slides pdf   examples/bai-giang-luc-hap-dan/deck.md -o /tmp/deck.pdf
pnpm --filter @thichhoc-org/slides slides png   examples/bai-giang-luc-hap-dan/deck.md --slide 9 -o /tmp/so-lieu.png
pnpm --filter @thichhoc-org/slides slides pptx  -o /tmp/thichhoc-slides.pptx
```

```markdown
---
title: Lực hấp dẫn
footer: Lực hấp dẫn · Vật lí 10
---

# Lực hấp dẫn
Vì sao Mặt Trăng không rơi xuống Trái Đất?

---

## Công thức của Newton

$$F = G\,\frac{m_1 m_2}{r^2}$$

Note: speaker notes, shown in the presenter view.
```

| Path | |
|---|---|
| `src/parse.js` | the deck format: front matter, `---`, directives, `Note:`, `\|\|\|`, `???`, layout inference |
| `src/html.js`, `src/slides.css`, `src/theme.js` | the 14 layouts on the slide page, token variables only |
| `src/runtime/` | the deck runtime (no framework), inlined into `index.html` |
| `src/export.js` | HTML deck folder, PDF and PNG through `@thichhoc-org/print`, the slide checks |
| `src/pptx.js` | the PPTX template (`pptxgenjs`, MIT), deterministic bytes |
| `examples/` | a lesson and a company deck, with their PDF and every slide as PNG |

```bash
pnpm --filter @thichhoc-org/slides test          # no browser
pnpm --filter @thichhoc-org/slides test:render   # Chromium
pnpm --filter @thichhoc-org/slides examples      # re-render samples, backgrounds, PPTX
```
