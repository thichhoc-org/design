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
| `tone` | `neutral` · `success` · `danger` · `loading` | `neutral` | success / danger add an icon in their colour; `loading` (#35) a spinner, and the toast stays until updated or closed. |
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
`accent-soft`, `success`, `danger`, `focus`; `hit`, `control-sm`, `icon`,
`icon-sm`, `app-width`; `text-small`, `text-label`; `radius-lg`,
`radius-md`, `radius-pill`; `elev-3`; `duration-base`, `ease-enter`,
`ease-exit`.

## Loading → result (#35)

```tsx
const id = toast({ message: "Đang lưu…", tone: "loading" });
toast.update(id, { message: "Đã lưu", tone: "success" }); // same toast, timer restarts

await toast.promise(save(), {
  loading: "Đang lưu…",
  success: "Đã lưu",                       // or (value) => `Đã lưu ${value.name}`
  error: (e) => "Không lưu được, thử lại",  // string or function
}); // resolves / rejects like the promise
```

```dart
final t = ThToast.show(context, message: 'Đang lưu…', tone: ThToastTone.loading);
t.update(message: 'Đã lưu', tone: ThToastTone.success);
await ThToast.promise(context, save(),
    loading: 'Đang lưu…', success: (_) => 'Đã lưu', error: (_) => 'Không lưu được');
```

`ThToast.show` returns a `ThToastController` (`update`, `close`); it used to
return nothing, so existing calls are unaffected. The update is announced
(the toast is a live region).

## Phones: bottom bar and safe areas (#35)

The stack sits one `gutter` above the bottom safe area, and above the
bottom navigation bar (`bottom-nav-height`) while one is on screen: web —
below `lg`, any fixed bottom `nav` or `[data-th-bottom-bar]` element sets
`--th-bottom-bar`; Flutter — `show` called from inside a `ThAppShell` with
`nav` below `lg`, or a `ThBottomBarInset` above the caller.
