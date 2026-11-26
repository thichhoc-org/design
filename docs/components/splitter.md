# Splitter

Two resizable panes (editor + preview). React `Splitter`
(`packages/ui/src/splitter.tsx`) ↔ Flutter `ThSplitter`. Contract row:
[README](README.md#layout-25). No static-page class (it needs script).

## Anatomy

```
┌───────────┐ ┃ ┌─────────────────┐
│  start    │ ▯ │  end            │   bar: 12 across, a 1 px rule + a grip
└───────────┘ ┃ └─────────────────┘
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `start`, `end` | node / Widget | — | The panes; each scrolls (web) or clips (Flutter) its own content. |
| `orientation` | `horizontal` · `vertical` | `horizontal` | Horizontal: side by side. |
| `size` | number (%) | — | Start pane size, controlled. |
| `defaultSize` / `initialSize` | number (%) | 50 | Uncontrolled start. |
| `onSizeChange` / `onSizeChanged` | (size) → void | — | While dragging and on every key press. |
| `min`, `max` | number (%) | 10, 90 | |
| `step` | number (%) | 5 | Per arrow key. |
| `label` | string | "Đổi kích thước khung" | Accessible name of the bar. |

Give the splitter a size along its axis (a height when vertical; Flutter needs
bounded constraints on both axes).

## States

- **hover**: rule `rule` → `rule-strong`.
- **dragging**: rule and grip border `accent`; text selection is suspended.
- **focus**: the shared focus ring around the grip / bar (keyboard only).

## Accessibility

- Web: the bar is the WAI-ARIA window splitter — `role="separator"`,
  `tabIndex=0`, `aria-orientation` (vertical for side-by-side panes),
  `aria-valuenow/min/max` in %, `aria-controls` = the start pane.
- Flutter: an adjustable (`slider` semantics) with value "50%", increase /
  decrease actions.
- Keys: ←/→ (↑/↓ when vertical) move by `step` (mirrored in right-to-left),
  Home → `min`, End → `max`.
- Hit area: 44 across the bar on touch (web `pointer: coarse`, Flutter
  Android/iOS), 20 with a mouse so a pane's scrollbar beside the bar stays
  reachable.

## Tokens used

`rule`, `rule-strong`, `accent`, `paper-card`, focus tokens; `hit`; `radius-pill`,
`radius-sm`; `duration-fast`.
