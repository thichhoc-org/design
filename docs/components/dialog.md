# Dialog

A modal for a short task or a confirmation. React `Dialog` (Base UI `Dialog`) ↔ Flutter `ThDialog`.

## Anatomy

```
scrim (scrim at 45 %)
   ┌──────────────────────────────────┐
   │ Title                          × │   radius sheet, paper-card, elev-3
   │ Body                             │   max width app-width
   │ [children: a form, a list]       │
   ├──────────────────────────────────┤
   │                  [Huỷ]  [Xoá lớp]│   actions, end-aligned, primary last
   └──────────────────────────────────┘
```

The body scrolls when the dialog would exceed the viewport (minus a gutter).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | node | — | Names the dialog. `title` type. |
| `body` | node | — | The message; the dialog's description. |
| `children` | node | — | Extra content under the body. |
| `actions` | node | — | One or two Buttons. Wrap one in `DialogClose` to close on press. |
| `open` / `defaultOpen` / `onOpenChange` | | — | Controlled / uncontrolled. |
| `trigger` | element | — | The element that opens it (uncontrolled use). |
| `dismissible` | boolean | `true` | `false`: no close button, Esc and scrim do nothing. |
| `closeLabel` | string | "Đóng" | |

`DialogClose` (`render={<Button …/>}`) closes the dialog from an action.

## States

open: fades and scales in from 95 % (`duration-slow`, `ease-enter`) · close:
reverse with `ease-exit` · reduced motion: instant.

## Accessibility

- `role="dialog"`, `aria-modal`, named by the title, described by the body.
- Focus moves into the dialog and is trapped there; page scroll is locked;
  Esc closes (when dismissible); focus returns to the trigger on close.
- Destructive confirmations name the action on the button ("Xoá lớp"), not
  "OK".

## Tokens used

`scrim`, `paper-card`, `rule`, `ink`, `ink-soft`; `app-width`,
`space-gutter`, `control-sm`; `text-title`, `text-body`; `radius-sheet`;
`elev-3`; `duration-base`, `duration-slow`, `ease-standard`, `ease-enter`,
`ease-exit`.
