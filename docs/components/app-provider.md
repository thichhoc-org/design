# AppProvider

The root of a React app: `ThemeProvider` plus the hosts the imperative APIs
draw into. React `AppProvider` (`packages/ui/src/app-provider.tsx`). Flutter
needs no provider: the app's `Navigator` and `Overlay` are the hosts.
Contract row: [README](README.md#foundations-28).

## What it hosts

| API | React | Flutter |
|---|---|---|
| Toast | `toast({ message, tone, action })`, `useToast()` | `ThToast.show(context, …)` |
| Confirm | `const ok = await useDialog().confirm({ title, body, confirmLabel, cancelLabel, danger })` | `final ok = await ThDialog.confirm(context, title:, body:, confirmLabel:, cancelLabel:, danger:)` |
| Alert | `await useDialog().alert({ title, body, confirmLabel })` | `await ThDialog.alert(context, title:, body:, confirmLabel:)` |
| Status dialogs (#35) | `useDialog().info / success / warning / error({ title, body, confirmLabel, onConfirm })` | `ThDialog.info / success / warning / error(context, …)` |
| Async confirm (#35) | `confirm({ …, onConfirm: () => save() })` — OK button loads until it settles | `ThDialog.confirm(context, …, onConfirm: () => save())` |
| Toast update (#35) | `toast.update(id, …)`, `toast.promise(p, { loading, success, error })` | `ThToast.show(…).update(…)`, `ThToast.promise(context, f, …)` |
| Notification (#35) | `notification({ title, body, tone, actions })`, `useNotification()` | `ThNotification.show(context, …)` |

`confirm` resolves `true` on the confirming button and `false` on cancel,
Esc, a scrim click or system back. Buttons: secondary cancel, then primary
(or `danger`) confirm, end-aligned — the Dialog spec's action order. Labels
default to the locale's "Đồng ý" / "Huỷ"; prefer a verb ("Xoá lớp").

Requests made while a dialog is open wait their turn (one dialog at a time).
`useDialog()` outside an `AppProvider` throws with a message naming it.

## Props

Everything `ThemeProvider` takes (theme-provider.md), and `children`.

## Accessibility

The dialogs are `Dialog`s: focus trapped, Esc closes, focus returns to the
element that opened them. Toasts are announced politely.
