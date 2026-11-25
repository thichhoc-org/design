# FloatButton

A round button floating over the content at the bottom-end corner, for the
one action a screen is about ("Tạo bài mới"), a small stack of them, or
"back to top". React `FloatButton`, `FloatButtonGroup`, `BackToTop`
(`packages/ui/src/float-button.tsx`) ↔ Flutter `ThFloatButton`,
`ThFloatButtonGroup`, `ThBackToTop`. Contract row:
[README](README.md#navigation-30). Static pages: `.th-fab`.

## Placement

At the bottom-end corner, one page gutter in from the edges, above the
safe-area inset — and **above the bottom nav** when there is one:
- Web: fixed to the viewport, raised by `--th-bottom-bar` — the shared inset
  toasts use too, set below `lg` while a fixed bottom bar is on the page
  (BottomNav marks itself `data-th-bottom-bar`; AppShell's bar is one). No
  prop needed. Inside a FloatButtonGroup a FloatButton is not fixed itself.
- Flutter: `ThAppShell(floatButton: …)` places it above the bottom nav and
  inside the safe area. Without the shell, put it in a `Stack` /
  `Scaffold.floatingActionButton`.

## Props

FloatButton:

| Prop | Type | Default | Notes |
|---|---|---|---|
| `icon` | node / `IconData` | — | `icon-lg`. |
| `label` | string | — | Required: the accessible name (and the text when `extended`). |
| `variant` | `primary` · `secondary` | `primary` | |
| `extended` | boolean | `false` | Shows `label` beside the icon in a pill. |
| `href` / `render` / `onClick` | web | — | Flutter `onPressed`. |

FloatButtonGroup: `children` — FloatButtons and BackToTop, stacked bottom-up
with 12 between. Give `icon` + `label` to make it collapsible: one trigger
button that shows the others above it (`open` / `defaultOpen` /
`onOpenChange`; Flutter `open` / `initiallyOpen` / `onOpenChanged`); its icon
becomes a cross while open, Esc closes it.

BackToTop: shows once the page has scrolled one viewport height; pressing it
scrolls to the top (instantly under reduced motion) and puts focus on the
page's `<main>` (web) — the button itself disappears. `label` defaults to
strings `backToTop` ("Lên đầu trang"); `variant` defaults to `secondary`.
Web `container` (`() => HTMLElement`) for an element that scrolls instead of
the window; Flutter `controller` (required; `ThAppShell(scrollController:)`
exposes the shell's).

## Look

`control-lg` circle (52; compact 44), `radius-pill`, `elev-2` (dark: a
`rule` border instead). Primary `accent` / `on-accent`, hover
`accent-strong`; secondary `paper-card` / `ink` with a `rule` border, hover
`paper-shade`. Extended: 20 side padding, `text-label`. Appears and leaves
with a fade and 90 % scale on `duration-fast`.

## Accessibility

A `button` (or a link with `href`) named by `label`. The group trigger has
`aria-expanded` and `aria-controls`; collapsed children are not in the tab
order. Focus ring outside the circle.

## Tokens used

`accent`, `accent-strong`, `on-accent`, `paper-card`, `paper-shade`, `ink`,
`rule`; `control-lg`, `icon-lg`, `bottom-nav-height`; `space.gutter`,
`space.gutter-wide`; `radius-pill`; `elev-2`; `duration-fast`, `ease-standard`;
focus tokens.
