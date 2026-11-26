# AppShell

The frame of an app or site: header, collapsible side nav, content, footer,
and on phones a bottom navigation bar. React `AppShell`
(`packages/ui/src/app-shell.tsx`) ↔ Flutter `ThAppShell`. Contract row:
[README](README.md#layout-25). Static pages: `.th-header` (+ `.th-page`
inside), `.th-page`/`.th-reader`, `.th-footer`.

## Anatomy

```
phones (< lg)                         lg and up
┌──────────────────────────┐          ┌──────────────────────────────────────┐
│ brand            actions │ header   │ brand                        actions │
├──────────────────────────┤          ├─────────┬────────────────────────────┤
│ content (page frame)     │          │ ⌂ Trang │ content (page frame)       │
│                          │          │ ▣ Lớp   │                            │
│ footer                   │          │         │ footer                     │
├──────────────────────────┤          │ [⇤]     │                            │
│  ⌂     ▣     ◫     ⚙    │ bottom   └─────────┴────────────────────────────┘
└──────────────────────────┘ bar       side nav: nav-width, collapses to icons
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` / `body` | node / Widget | — | Framed: centred, capped at `width`, page gutter, 32 above and below. |
| `brand` | node / Widget | — | Logo or wordmark at the header's start. |
| `actions` | node / `List<Widget>` | — | Header end: links, avatar, one action. |
| `nav` | items | none | `label`, `icon`, `current`, and web `href` / `render` / `onClick`, Flutter `onPressed`. 3–5 items (the bottom bar). Omit for a site. |
| `navLabel` | string | "Điều hướng chính" | |
| `navCollapsed`, `defaultNavCollapsed` / `initialNavCollapsed`, `onNavCollapsedChange(d)` | boolean | `false` | Side nav icons only. |
| `width` | `page` · `reader` · `app` | `page` | `page-width` 1160 · `reader-width` 740 · `app-width` 480 (gutters included). |
| `footer` | node / Widget | — | Page-width frame on `paper-shade`, a `rule` above. |
| `toggleLabels` | [collapse, expand] | "Thu gọn thanh bên", "Mở rộng thanh bên" | |
| `skipLabel` | string | "Bỏ qua đến nội dung" | Web only: the skip link. |
| `scrollable` | bool | `true` | Flutter only: off when the body scrolls itself. |

## Layout rules (from thichhoc.com)

1. **One gutter.** The header bar, the content frame and the footer use one page
   gutter — `gutter` (16) below `sm`, `gutter-wide` (24) from `sm` (React
   `pageGutter`, Flutter `thPageGutter`). Without a nav the header is the
   page frame, so the content edge (and PageHeader's title) is the logo's edge.
   With a side nav the header spans the window and the nav's icons sit on the
   same gutter as the logo (nav padding 12 + item padding 12 = 24).
2. **No sideways scroll at 320.** Every frame and row is `min-width: 0`; labels
   truncate; the bottom bar shares its width between items.
3. `reader` and `app` centre a narrower column. A page-width page that wants a
   text measure puts `max-w-reader` on an inner, left-aligned column instead.

## Responsive

- Below `lg` (1024): bottom bar, fixed, `bottom-nav-height` (64) plus the
  safe-area inset; the content gets matching bottom padding. Icon on a pill
  (`accent-soft` when current), caption label.
- From `lg`: side nav, sticky under the header, `nav-width` (256) or icons only
  (44 + 2 × 12); the toggle sits at its foot. Width animates on `duration-base`.
- Web switches with CSS (`lg:`), so it renders on the server; Flutter with a
  `LayoutBuilder` on the shell's width.

## Accessibility

- Web: skip link first; `<header>`, `<nav aria-label>` (the side nav and the
  bottom bar are the same list — only one is displayed), `<main>`, `<footer>`.
  The current item has `aria-current="page"`; collapsed labels stay as
  screen-reader text. The toggle has `aria-expanded` / `aria-controls`.
- Flutter: the nav is a labelled semantics container; items are buttons,
  `selected` when current, named by their label even when collapsed.
- Every item is at least 44 × 44.

## Tokens used

`paper`, `paper-card`, `paper-shade`, `rule`, `ink`, `ink-soft`, `accent`,
`accent-soft`; `header-height`, `bottom-nav-height`, `nav-width`, `hit`,
`control-md`, `icon`, `page-width`, `reader-width`, `app-width`;
`space.gutter`, `space.gutter-wide`; `breakpoint.sm`, `breakpoint.lg`;
`text-label`, `text-caption`; `radius-md`, `radius-pill`; `duration-fast`,
`duration-base`, `ease-standard`; focus tokens.
