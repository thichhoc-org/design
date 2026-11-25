# Popover

A small floating card anchored to its trigger, for rich content a person may
need to read or act on: a definition, a member's card, a short form. Opens on
click (the default) or on hover; unlike a [Tooltip](tooltip.md) it works with
touch and screen readers. React `Popover` (Base UI `Popover`) ↔ Flutter
`ThPopover`. [Popconfirm](popconfirm.md) is a Popover with a question and two
buttons; both share the same surface and placement (web `popupSurfaceClass`,
Flutter `foundation/popup.dart`).

## Anatomy

```
       [ trigger ]
  ┌──────────┴──────────────────┐
  │ Title                     × │   paper-card, rule border, elev-2, radius lg
  │ Content: text, links, a     │   at most 80 units (320) wide, padding 4 units
  │ small form…                 │   title `label`, content `small` in ink-soft
  └─────────────────────────────┘
```

The close button shows when the popover has a `title`; without one, Esc and a
press outside still close it.

## API

```tsx
<Popover title="Điểm chuyên cần" content={<p>Tính trên số buổi có mặt…</p>}>
  <Button variant="ghost" size="sm">Cách tính</Button>
</Popover>
```

```dart
ThPopover(
  title: 'Điểm chuyên cần',
  content: const Text('Tính trên số buổi có mặt…'),
  builder: (context, open) => ThButton(label: 'Cách tính', variant: ThButtonVariant.ghost, onPressed: open),
)
```

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | string | — | Names the popup (`label` type). With it, a close button shows. |
| `content` | ReactNode · Widget | — | Rich content. |
| `label` | string | — | Accessible name when there is no `title`. |
| `trigger` | `click` · `hover` | `click` | `hover` opens after `TOOLTIP_DELAY` (500 ms) and stays while the pointer is over the trigger or the popup; a click/tap and keyboard (Enter/Space) still open it, so touch and keyboard users reach it. |
| `side` | `top` · `bottom` · `start` · `end` | `bottom` | Flips when there is no room. |
| `closeLabel` | string | locale "Đóng" | The close button's name. |
| `open` / `onOpenChange` | | — | Controlled use (Flutter: `ThPopover.show(context, …)` returns a Future that completes on close). |
| trigger element | React: `children` (one element) · Flutter: `builder: (context, open) => …` | — | |

## States

closed · open: fades and scales from 95 % (`duration-fast`, `ease-enter`);
reduced motion: no movement.

## Accessibility

- A non-modal dialog named by its title (or `label`); focus moves into it on
  open and returns to the trigger on close. Esc and a press outside close it.
- The trigger is `aria-expanded` / `aria-haspopup="dialog"` (Base UI);
  Flutter marks the popup as a named route scope.

## Tokens used

`paper-card`, `rule`, `ink`, `ink-soft`; `space-unit`, `space-gutter`; `text-label`, `text-small`;
`radius-lg`; `elev-2`; `duration-fast`, `ease-enter`, `ease-exit`.
