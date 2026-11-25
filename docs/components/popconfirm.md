# Popconfirm

A small confirmation next to the control that asked for it — "Xoá thẻ này?"
— for a quick, reversible-enough step that does not deserve a full Dialog.
React `Popconfirm` (Base UI `Popover`) ↔ Flutter `ThPopconfirm`.

## Anatomy

```
         ┌─────────────────────────────┐
         │ (!) Xoá thẻ này?            │   paper-card, rule border, elev-2, radius lg
         │     Thẻ sẽ vào thùng rác.   │   at most 80 units (320) wide, padding 4 units
         │          [Huỷ]  [Xoá]       │   Button sm, end-aligned, confirm last
         └─────────────┬───────────────┘
                   [ trigger ]
```

Placed above the trigger (`side="top"`), or below; it flips when there is no
room. The icon is a help circle in `accent`, or a triangle in `danger` when
`danger`.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | string | — | The question. `label` type. Names the popup. |
| `body` | string | — | One sentence of consequence. `small` type. |
| `confirmLabel` / `cancelLabel` | string | locale "Đồng ý" / "Huỷ" | Prefer a verb ("Xoá"). |
| `danger` | boolean | `false` | Danger confirm button and icon; initial focus on **cancel**. |
| `onConfirm` | `() => unknown \| Promise` | — | A promise keeps the popup open with the confirm button loading; it closes when it resolves and stays open (buttons re-enabled) when it rejects. |
| `onCancel` | `() => void` | — | Cancel, Esc, outside press. |
| `side` | `top` · `bottom` | `top` | |
| `open` / `onOpenChange` | | — | Controlled use. |
| trigger | React: `children` (one element) · Flutter: `builder: (context, open) => …` | — | Flutter also has `ThPopconfirm.show(context, …) → Future<bool>` anchored to `context`. |

## Accessibility

- A non-modal dialog named by the title, described by the body; focus moves
  into it (cancel when `danger`, else confirm) and returns to the trigger.
- Esc and a press outside cancel.

## Tokens used

`paper-card`, `rule`, `ink`, `ink-soft`, `accent`, `danger`; `space-unit`,
`icon`; `text-label`, `text-small`; `radius-lg`; `elev-2`;
`duration-fast`, `ease-enter`, `ease-exit`.
