# Toast

A short floating message that dismisses itself. React `ToastProvider` + `toast()` (Base UI `Toast`) ↔ Flutter `ThToast.show(context, …)`.

## Anatomy

```
┌────────────────────────────────────────────┐
│ (✓)  Message                [Hoàn tác]  ×  │   paper-card, rule border, elev-3, radius lg
└────────────────────────────────────────────┘
```

Stacked at the bottom centre, at most `app-width` wide, newest at the bottom,
up to three at a time.

## API

```tsx
// app/layout.tsx — once
<ToastProvider>{children}</ToastProvider>

// anywhere, even outside React
toast("Đã sao chép liên kết");
toast({ message: "Đã lưu bài làm", tone: "success" });
toast({ message: "Đã xoá bài nộp", action: { label: "Hoàn tác", onClick: undo } });
toast.dismiss(id); // or toast.dismiss() for all
```

| Option | Type | Default | Notes |
|---|---|---|---|
| `message` | string | — | |
| `tone` | `neutral` · `success` · `danger` | `neutral` | success / danger add an icon in their colour. |
| `action` | `{ label, onClick }` | — | Pressing it runs `onClick` and closes the toast. |
| `timeout` | ms | 4000 (8000 with an action) | `TOAST_TIMEOUT` exports both. |

`ToastProvider` props: `label` (region name, "Thông báo"), `closeLabel` ("Đóng").
`useToast()` returns the same `toast` function.

## States

enter: slides up and fades in (`duration-base`, `ease-enter`) · exit: fades
(`ease-exit`) · paused while hovered or focused (Base UI). Reduced motion: no
movement.

## Accessibility

- The viewport is a `region` named "Thông báo" with `aria-live="polite"`; F6
  moves focus into it.
- Never put the only copy of important information in a toast: it disappears.
  An error the user must act on is a Banner or an inline field error.
- The contract's 4 s applies to a plain toast; one with an action stays 8 s so
  it can be reached by keyboard.

## Tokens used

`paper-card`, `paper-shade`, `rule`, `ink`, `ink-soft`, `accent`,
`accent-soft`, `success`, `danger`, `pollen`; `hit`, `control-sm`, `icon`,
`icon-sm`, `app-width`; `text-small`, `text-label`; `radius-lg`,
`radius-md`, `radius-pill`; `elev-3`; `duration-base`, `ease-enter`,
`ease-exit`.
