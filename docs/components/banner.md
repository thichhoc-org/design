# Banner

An inline message in the page flow. React `Banner` ↔ Flutter `ThBanner`. Not floating — for a transient message use [Toast](toast.md).

## Anatomy

```
┌───────────────────────────────────────────────┐
│ (i)  Title                                  × │   radius lg, padding 4 units
│      Body                                     │
│      [Action]                                 │
└───────────────────────────────────────────────┘
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `tone` | `info` · `success` · `warning` · `danger` | `info` | |
| `title` | node | — | `label` type, `ink`. |
| `body` | node | — | `small` type, `ink-soft`. |
| `action` | node | — | One way out: a `Button size="sm"` or a `TextLink`. |
| `onDismiss` | `() => void` | — | Shows a close IconButton. |
| `dismissLabel` | string | "Đóng" | Accessible name of the close button. |
| `className` | string | — | Layout only. |

## Tones

| Tone | Background | Icon |
|---|---|---|
| info | `accent-soft` | info, `accent` |
| success | `success-soft` | check-circle, `success` |
| warning | `warning-soft` | triangle, `warning` |
| danger | `danger-soft` | alert-circle, `danger` |

Title and body stay `ink` / `ink-soft`; those pairs on every soft background
were added to `contrast.pairs` with this component.

## Accessibility

- `warning` and `danger` render `role="alert"` (announced at once); `info` and
  `success` render `role="status"` (polite). Render a banner when the
  condition arises, not on every page load, or it is re-announced.
- The icon is decorative; the title says the message.

## Tokens used

`accent-soft`, `success-soft`, `warning-soft`, `danger-soft`, `accent`,
`success`, `warning`, `danger`, `ink`, `ink-soft`; `icon`; `text-label`,
`text-small`; `radius-lg`; `space-unit`.
