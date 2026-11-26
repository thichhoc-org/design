# Icon

One glyph at a token size. React `Icon` (`packages/ui/src/icon.tsx`) ↔
Flutter `ThIcon`. Contract row: [README](README.md#foundations-28).

## The icon set: Lucide, on both platforms

Confirmed: the components already draw Lucide — `lucide-react` (ISC) in
`packages/ui/src/icons.tsx` and `lucide_icons_flutter` (MIT, a port that
tracks Lucide releases) in `flutter/thichhoc_ui/lib/src/icons.dart`. Apps
use the same set: `lucide-react` → `<Icon icon={BookOpen} />`,
`lucide_icons_flutter` → `ThIcon(LucideIcons.bookOpen)`. Names match
(kebab-case on lucide.dev, PascalCase in React, camelCase in Dart).
Lucide draws on a 24 grid with a 2 stroke; do not mix in another set.

The glyphs the components draw themselves (close, chevrons, status, copy…)
live in `icons.tsx` / `ThIcons`, so a swap is one file per platform.

## Brand icons

Brand marks come from `@thichhoc-org/brand`, never redrawn:

- Web: `<Icon svg={monochromeSvg(24, { fraction: 1 })} label="thichhoc.com" />`
  inlines the generated SVG; the monochrome daisy follows `currentColor`.
  `svg` takes trusted, generated markup only.
- Flutter: `ThIcon.custom(child: …)` lays any widget out in the icon square;
  bundle the brand's generated asset (`assets/png/…` or the SVG through the
  app's own SVG renderer). The package itself ships no SVG renderer.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `icon` | Lucide component or element (Flutter: `IconData`) | — | |
| `svg` | string | — | Web: a brand SVG (above). Flutter: `ThIcon.custom(child:)`. |
| `size` | `sm` · `md` · `lg` | `md` | `icon-sm` 16 · `icon` 20 · `icon-lg` 24. |
| `tone` | `inherit` · `soft` · `faint` · `accent` · `success` · `warning` · `danger` | `inherit` | `inherit` = currentColor / the ambient `IconTheme`. |
| `label` | string | — | Accessible name; without it the icon is decorative. |

## Accessibility

Decorative by default (`aria-hidden`, excluded from semantics): next to
visible text the text is the name. With `label`: `role="img"` +
`aria-label` / an image semantics node. An icon-only control is an
`IconButton`, which requires its own label — not an `Icon` with one.

## Tokens used

`icon-sm`, `icon`, `icon-lg`; `ink-soft`, `ink-faint`, `accent`, `success`,
`warning`, `danger`.
