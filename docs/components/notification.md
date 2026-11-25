# Notification

Stacked cards about something that happened elsewhere (a new submission, a
finished export): title, body, up to two actions. React `notification()` /
`useNotification()` inside `AppProvider` (Base UI `Toast`, its own manager) ↔
Flutter `ThNotification.show(context, …)`. For a one-line confirmation of the
user's own action use [Toast](toast.md); for something that must be read, a
[Banner](banner.md) or a [Dialog](dialog.md).

## Anatomy

```
┌──────────────────────────────────────┐
│ (i)  Title                         × │   paper-card, rule border, elev-3, radius lg
│      Body, a sentence or two         │   width 90 units (360), at most the screen minus gutters
│      [Action] [Action]               │   Button sm: secondary, then primary
└──────────────────────────────────────┘
```

- From `sm` up: stacked in the **top-end corner**, newest on top, one
  `gutter` from the edges.
- Below `sm` (phones): at the **top**, full width minus the gutters, below the
  safe area (status bar, notch).
- At most `limit` (3) on screen; a fourth pushes out the oldest.

## API

```tsx
const id = notification({ title: "Bài nộp mới", body: "Lan Anh vừa nộp bài Hình học.", tone: "info",
  actions: [{ label: "Xem bài", onClick: open }] });
notification.close(id); // or notification.close() for all
```

```dart
final n = ThNotification.show(context, title: 'Bài nộp mới', body: '…', tone: ThNotificationTone.info,
  actions: [ThNotificationAction(label: 'Xem bài', onPressed: open)]);
n.close();
```

| Option | Type | Default | Notes |
|---|---|---|---|
| `title` | string | — | `label` type, `ink`. |
| `body` | string | — | `small` type, `ink-soft`. |
| `tone` | `neutral` · `info` · `success` · `warning` · `danger` | `neutral` | Icon in the tone colour; neutral has none. |
| `actions` | `{ label, onClick }[]` (Flutter `ThNotificationAction(label, onPressed)`) | — | Up to two. Pressing one runs it and closes the card. |
| `duration` | ms (Flutter `Duration`) | 8000; **0 (stays) with actions** | `NOTIFICATION_DURATION` / `ThNotification.defaultDuration`. 0 = until closed. |

Host (React `NotificationProvider`, mounted by `AppProvider`): `limit` (3),
`label` (region name, the locale's "Bảng thông báo"), `closeLabel` ("Đóng").
Flutter: `ThNotification.maxVisible` (3), `ThNotification.hide()` closes all.

## States

enter: slides in from its edge and fades (`duration-base`, `ease-enter`) ·
exit: fades (`ease-exit`) · the timer pauses while hovered or focused ·
reduced motion: no movement.

## Accessibility

- The stack is a `region` named "Bảng thông báo"; cards are announced
  politely, `warning` and `danger` assertively.
- A card with actions stays until closed (WCAG 2.2.1), so it can be reached
  by keyboard.
- The close button and each action are 44 targets.

## Tokens used

`paper-card`, `rule`, `ink`, `ink-soft`, `accent`, `success`, `warning`,
`danger`; `space-gutter`, `space-unit`, `icon`, `hit`, `control-sm`;
`text-label`, `text-small`; `radius-lg`; `elev-3`; `duration-base`,
`ease-enter`, `ease-exit`; breakpoint `sm`.
