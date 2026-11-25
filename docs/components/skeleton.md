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
| `preset` | `avatar` · `card` · `table` | — | (#35) A whole loading layout; `shape` is ignored. Flutter: `ThSkeleton.preset(ThSkeletonPreset.avatar)`. |
| `lines` | number | avatar 2, card 3 | Text lines of `avatar` / `card`; the last is 60 % wide. |
| `rows` · `columns` | number | 5 · 4 | `table`: a header row and `rows` rows of `columns` cells, `rule` lines between. |
| `label` | string | locale "Đang tải" | Preset only: the region is `role="status" aria-busy` named by it. |
| `className` | string | — | Size it (`w-3/5`, `h-32`, `size-14`); a `w-` / `h-` / `size-` class replaces the default on that axis. |

## States

Reduced motion: the shimmer stops (motion tokens are 0 ms) and the block is flat.

## Accessibility

Each skeleton is `aria-hidden`. Mark the loading region instead:
`<div role="status" aria-busy="true" aria-label="Đang tải danh sách">…</div>`.

## Tokens used

`paper-shade`, `rule`; `radius-sm`, `radius-lg`, `radius-pill`;
`duration-slow`, `ease-standard`.

## Presets (#35)

```
avatar   (●)  ▬▬▬▬▬▬▬▬▬▬            card  ┌──────────────┐   table  ▬▬▬  ▬▬▬  ▬▬▬  ▬▬▬
              ▬▬▬▬▬▬                      │    block      │          ───────────────────
                                          └──────────────┘          ▬▬   ▬▬▬▬  ▬▬   ▬▬▬
                                          ▬▬▬▬▬▬▬▬▬▬▬               ───────────────────
                                          ▬▬▬▬▬▬                     …
```

Unlike a single Skeleton, a preset *is* the loading region, so it carries
the status role and label itself.
