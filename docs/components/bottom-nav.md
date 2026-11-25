# BottomNav

The phone app's main destinations along the bottom of the screen: icons with
captions, a badge for news. React `BottomNav` (`packages/ui/src/bottom-nav.tsx`)
↔ Flutter `ThBottomNav`. Contract row: [README](README.md#navigation-30).
AppShell draws its phone bar with it.

## Anatomy

```
┌──────────────────────────────────────┐
│   (⌂)      ▣³      ◫       ⚙         │  icon on a pill (accent-soft when current)
│ Trang chủ  Lớp   Bài giảng Cài đặt    │  caption label
└──────────────────────────────────────┘  + safe-area inset under it
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ label, icon, href?, render?, onClick?, current?, badge?, dot? }[]` (Flutter `ThBottomNavItem`, `onPressed`) | — | 3–5. |
| `label` | string | strings `mainNavigation` ("Điều hướng chính") | Name of the `<nav>`. |
| `fixed` | boolean (web) | `true` | Fixed to the bottom of the viewport. `false`: in flow (a preview, a frame). Flutter is always in flow: put it last in a `Column` or in `Scaffold.bottomNavigationBar`. |
| `className` | string | — | Layout only, e.g. `lg:hidden` (AppShell). |

**Floating overlays clear it.** Web: a fixed BottomNav carries
`data-th-bottom-bar`, which sets `--th-bottom-bar` below `lg`; toasts and
FloatButton add it to their bottom offset. Flutter: `ThAppShell` with `nav` is
recognised on its own; a screen that puts a `ThBottomNav` at its foot without
the shell wraps its body in `ThBottomBarInset(height: ThSize.bottomNavHeight)`.

## Look

`bottom-nav-height` (64) plus the bottom safe-area inset; `paper-card` with a
`rule` line above. Items share the width equally. Icon (`icon`) on a 56 × 28
pill: `accent-soft` when current, `paper-shade` on hover. Caption
`text-caption`, truncated; current `accent`, rest `ink-soft`. Badge: a
`danger` bubble with `on-accent` digits (`99+` above 99) on the pill's top-end
corner; dot: 8 across, `danger`.

## Accessibility

`<nav aria-label><ul>`; the current item `aria-current="page"`; the badge is
read after the label (strings `badgeCount`, `badgeDot`). Focus ring drawn
inside the item. Flutter: a labelled container; items are buttons, `selected`
when current. Each item is at least 44 × 44.

## Tokens used

`paper-card`, `paper-shade`, `rule`, `ink`, `ink-soft`, `accent`,
`accent-soft`, `danger`, `on-accent`; `bottom-nav-height`, `icon`, `hit`;
`text-caption`; `radius-pill`; `duration-fast`, `ease-standard`; focus tokens.
