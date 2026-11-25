# EmptyState

Says why a list or screen is empty and what to do next — and, with `tone="danger"`, that it failed to load. React `EmptyState` ↔ Flutter `ThEmptyState`.

## Anatomy

```
        ┌────┐
        │ ▢  │        icon tile, 14 units, radius lg
        └────┘
   Chưa có lớp nào     title type, ink
Tạo lớp đầu tiên…      small type, ink-soft, max app-width
      [Tạo lớp]        one or two Buttons
```

Centred, 10 units of vertical padding.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | node | — | Why it is empty, short. |
| `body` | node | — | What to do next, one sentence. |
| `icon` | node | inbox / alert | |
| `action` | node | — | `Button size="sm"`; "Thử lại" for errors. |
| `tone` | `neutral` · `danger` | `neutral` | |
| `headingLevel` | `2` · `3` · `4` | `2` | Fit the page outline. |
| `className` | string | — | Layout only. |

## Tones

neutral: tile `paper-shade`, icon `ink-soft` · danger: tile `danger-soft`,
icon `danger`.

## Accessibility

- The title is a real heading.
- `tone="danger"` renders `role="alert"`, so a load error is announced.

## Tokens used

`paper-shade`, `danger-soft`, `danger`, `ink`, `ink-soft`; `icon`,
`app-width`; `text-title`, `text-small`; `radius-lg`; `space-unit`.
