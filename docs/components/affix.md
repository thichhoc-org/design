# Affix

Keeps content in view while the page scrolls past it: a toolbar under the
header, a save bar at the bottom of a long form. React `Affix`
(`packages/ui/src/affix.tsx`); web only.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `top` | number (px) | 0 | Stick this far below the top edge (under a fixed header). |
| `bottom` | number (px) | — | Stick to the bottom edge instead. |
| `onAffixChange` | `(affixed) => void` | — | Called when it starts and stops sticking. |

It is CSS `position: sticky` (z-index 10) inside its parent, so it never
leaves the section it belongs to. A 1 px sentinel and an
IntersectionObserver set `data-affixed` while it sticks: style the stuck
state with `data-affixed:shadow-2` rather than a scroll listener.

## Flutter: slivers

Flutter has no sticky positioning in a box layout; pin with slivers in a
`CustomScrollView`: `SliverAppBar(pinned: true)` for a bar, or
`SliverPersistentHeader(pinned: true, delegate: …)` /
`PinnedHeaderSliver` for any widget. A bottom save bar is the `Scaffold`'s
`bottomNavigationBar` or a `Column` with the bar outside the scroller.

## Accessibility

Sticking changes nothing for assistive technology; keep the stuck content
short so it does not cover the focused element (WCAG 2.4.11) — leave
`scroll-padding-top` on the scroller equal to its height.
