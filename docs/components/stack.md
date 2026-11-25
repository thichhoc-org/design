# Stack · Cluster

The two everyday layout primitives. React `Stack` / `Cluster`
(`packages/ui/src/stack.tsx`) ↔ Flutter `ThStack` / `ThCluster`.
Contract row: [README](README.md#layout-25). Static pages: `.th-stack`,
`.th-cluster` (+ `--xs` … `--xl`, `.th-cluster--between`) in `@thichhoc-org/css`.

## The gap scale

Every layout component (Stack, Cluster, Space, Masonry) takes `gap` from one
scale on the space unit (4): `none` 0 · `xs` 8 · `sm` 12 · `md` 16 · `lg` 24 ·
`xl` 40. React `Gap` + `gapClass`; Flutter `ThGap` (`.value`). The CSS classes
use the same steps.

## Stack

Vertical flow.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | node / `List<Widget>` | — | |
| `gap` | Gap | `md` | |
| `align` | `start` · `center` · `end` · `stretch` | `stretch` | Cross axis. `stretch` gives each child the full width. |
| `render` | element | — | Web only: `render={<ul />}`, `<section />`… |

## Cluster

A row that wraps: buttons, badges, tags, a title with its actions.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `gap` | Gap | `md` | Between items and between wrapped lines. |
| `align` | `start` · `center` · `end` · `baseline` · `stretch` | `center` | Flutter's `Wrap` aligns `baseline` / `stretch` as `start` while wrapping. |
| `justify` | `start` · `center` · `end` · `between` | `start` | `between` pushes the ends apart. |
| `wrap` | boolean | `true` | Off: one line; children shrink (`min-w-0` on the web, wrap them in `Flexible` on Flutter). |
| `render` | element | — | Web only. |

## Accessibility

Neither adds semantics: they are boxes. Use `render` (web) for list or section
semantics when the content is one.

## Tokens used

`space.unit` (gap scale).
