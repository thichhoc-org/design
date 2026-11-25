# Skeleton

A placeholder shaped like the content about to load. React `Skeleton` ↔ Flutter `ThSkeleton`. Stretch for v0.1.

## Anatomy

A `paper-shade` block with a slow `rule` shimmer sweeping across
(`duration-slow × 5`, `ease-standard`).

| Shape | Default size | Radius |
|---|---|---|
| line | 1 em tall, fills the width | `sm` |
| block | 24 units tall, fills the width | `lg` |
| circle | 40 (10 units) | `pill` |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `shape` | `line` · `block` · `circle` | `line` | |
| `className` | string | — | Size it (`w-3/5`, `h-32`, `size-14`); a `w-` / `h-` / `size-` class replaces the default on that axis. |

## States

Reduced motion: the shimmer stops (motion tokens are 0 ms) and the block is flat.

## Accessibility

Each skeleton is `aria-hidden`. Mark the loading region instead:
`<div role="status" aria-busy="true" aria-label="Đang tải danh sách">…</div>`.

## Tokens used

`paper-shade`, `rule`; `radius-sm`, `radius-lg`, `radius-pill`;
`duration-slow`, `ease-standard`.
