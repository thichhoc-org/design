# Anchor

An in-page table of contents that follows the reader: the section on screen is
highlighted as the page scrolls (scroll spy), and a click scrolls to it.
For docs and long lessons. React `Anchor` (`packages/ui/src/anchor.tsx`) ↔
Flutter `ThAnchor`. Contract row: [README](README.md#navigation-30). Static
pages: `.th-toc` (no spy).

## Anatomy

```
┃ Giới thiệu
┃ Định luật       ← current: accent bar on the rail, accent text
│   Công thức
│ Bài tập
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | web `{ href: "#id", label, children? }[]`; Flutter `ThAnchorItem(label, target: GlobalKey, children)` | — | One nested level. |
| `offset` | number | web `header-height`; Flutter 0 | Room left above a section when scrolling to it and when deciding which one is current (a sticky header). |
| `container` | web `() => HTMLElement` | the window | The element that scrolls. |
| `controller` | Flutter `ScrollController` | — | Required: the scrollable holding the targets. |
| `onChange(href)` | callback | — | Flutter `onChanged(item)`. The current section changed. |
| `label` | string | strings `toc` ("Mục lục") | |

**Which section is current:** the last one whose top has scrolled to within
`offset` of the top of the viewport; at the very end of the page, the last
one; above the first, none.

**Click:** scrolls so the section's top sits `offset` below the top
(animated on `duration-slow`, instantly under reduced motion), updates the
URL hash (web) and moves focus to the section.

## Look

A 2 wide `rule` rail on the start side; items `text-small` `ink-soft`, at
least 44 tall, 12 from the rail (nested: 24); hover `ink`; current `accent`
with a 2 wide `accent` bar over the rail.

## Accessibility

`<nav aria-label="Mục lục">` with a list of links; the current one has
`aria-current="location"`. Flutter: a labelled container of `link` nodes, the
current one `selected`.

## Tokens used

`rule`, `ink`, `ink-soft`, `accent`; `text-small`; `hit`; `header-height`;
`duration-slow`, `ease-standard`; focus tokens.
