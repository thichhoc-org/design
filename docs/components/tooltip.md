# Tooltip

A short hint next to a control, shown on hover (after a delay) and at once on
keyboard focus: "Sao chép liên kết" over a copy icon. React `Tooltip` (Base UI
`Tooltip`) ↔ Flutter `ThTooltip` (`RawTooltip` plus a focus listener).

**A tooltip is never the only place information lives.** Touch screens have no
hover and screen readers skip it, so the trigger must already say the same
thing: its visible text, or the `label` of an IconButton. Anything a person
needs to read — a rule, a definition, a price detail — belongs in the page or in
a [Popover](popover.md), which opens on tap and is read by screen readers.

## Anatomy

```
        ┌──────────────────┐
        │ Sao chép liên kết │   ink ground, paper text, `small` type, radius sm
        └────────┬─────────┘   padding 1.5 × 2 units, at most 60 units (240) wide
             [ ⧉ ]             gap 2 units (8) to the trigger
```

## API

```tsx
<Tooltip content="Sao chép liên kết">
  <IconButton icon={<CopyIcon />} label="Sao chép liên kết" onClick={copy} />
</Tooltip>
```

```dart
ThTooltip(
  message: 'Sao chép liên kết',
  child: ThIconButton(icon: LucideIcons.copy, label: 'Sao chép liên kết', tooltip: false, onPressed: copy),
)
```

| Prop | Type | Default | Notes |
|---|---|---|---|
| `content` (Flutter `message`) | ReactNode · String | — | A few words. Flutter: plain text. |
| `side` | `top` · `bottom` · `start` · `end` | `top` | Flips when there is no room. |
| `delay` | ms (Flutter `Duration`) | 500 (`TOOLTIP_DELAY` / `ThTooltip.defaultDelay`) | Hover only; keyboard focus shows it at once. |
| `disabled` | boolean | `false` | Never opens. |
| trigger | React: `children` (one element that takes a ref) · Flutter: `child` | — | |

Flutter's `ThIconButton(tooltip: true)` (the default) draws its `label` with a
`ThTooltip`.

## States

hidden · open: fades in (`duration-fast`, `ease-enter`); hover after `delay`,
keyboard focus at once (web `:focus-visible`, Flutter traditional highlight
mode); Esc, blur, pointer leave and a press close it. Flutter also shows it on
long press, for a moment (the platform's idiom). Reduced motion: no fade.

## Accessibility

- Web: the popup is `role="tooltip"`; the trigger keeps its own accessible
  name (Base UI does not wire the tooltip as a description). Flutter: the
  child's semantics get the message as their `tooltip`.
- Esc closes it without moving focus (WCAG 1.4.13: dismissible, hoverable,
  persistent while hovered).

## Tokens used

`ink`, `paper`; `space-unit`; `text-small`; `radius-sm`; `duration-fast`,
`ease-enter`, `ease-exit`.
