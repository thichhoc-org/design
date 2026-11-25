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
| `fullWidth` | boolean | `false` | Page banner (#35): edge to edge at the top of a page, square corners, a `rule` line under it, content on the page frame (`page-width`, page gutter). |
| `dismissKey` | string | — | Closable **with memory** (#35): shows the close button; once closed, a banner with this key does not render again. Web: `localStorage` (`th:banner:<key>`, `bannerDismissals.has/add/delete`); Flutter: `ThBanner.dismissals` (`ThDismissals`: `contains/add/remove`; in-memory by default — plug in persistent storage at start-up). `onDismiss` still runs. |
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

## Page banner (#35)

```
┌─────────────────────────────────────────────────────────────────┐
│ (i)  Lớp học sẽ bảo trì 22:00–23:00 tối nay.  [Chi tiết]      × │  tone soft fill, full width
└─────────────────────────────────────────────────────────────────┘  rule line under it
```

Put it first in the page, above the header or right under it. A server
render shows the banner; a dismissed one disappears on hydration (read the
key server-side if even that flash matters).
