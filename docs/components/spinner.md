# Spinner

An indeterminate loading ring. React `Spinner` ↔ Flutter `ThSpinner`.

## Anatomy

A ring with a 2-wide border in `currentColor`, two quarters transparent,
turning once every `duration-slow × 2.5` (the same timing as `@thichhoc/css`).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `size` | `sm` · `md` | `md` | `icon-sm` / `icon`. |
| `label` | string \| null | "Đang tải" | Screen-reader text. `null` inside a control that already announces busy (a loading Button). |
| `className` | string | — | Layout and colour (`text-accent`). |

## States

Under `prefers-reduced-motion` the motion tokens are 0 ms, so the ring rests
as a still arc.

## Accessibility

`role="status"` with `aria-label` = `label`; the ring is `aria-hidden`. With
`label={null}` it is decorative only.

## Tokens used

`icon`, `icon-sm`; `radius-pill`; `duration-slow`.
