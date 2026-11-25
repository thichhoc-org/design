# Sheet

A panel that slides in from the bottom or the end edge, modal like a Dialog. React `Sheet` (Base UI `Dialog`) ↔ Flutter `ThSheet`. Stretch for v0.1.

## Anatomy

- `bottom`: full width up to `app-width`, top corners `radius-sheet`, a grab
  handle, at most 90 % of the viewport height.
- `end`: full height on the inline-end edge (right in LTR), up to `app-width`
  wide — the web side drawer.

Header: title + close IconButton. Body scrolls.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | node | — | Names the sheet. |
| `children` | node | — | |
| `side` | `bottom` · `end` | `bottom` | |
| `open` / `defaultOpen` / `onOpenChange` / `trigger` | | — | As Dialog. |
| `dismissible` | boolean | `true` | |
| `closeLabel` | string | "Đóng" | |

## States

open: slides in (`duration-slow`, `ease-enter`), scrim fades in · close:
slides out (`ease-exit`) · reduced motion: instant. The web sheet has no
swipe-to-dismiss yet.

## Accessibility

As [Dialog](dialog.md): `role="dialog"`, focus trap, Esc closes, focus
returns to the trigger.

## Tokens used

`scrim`, `paper-card`, `rule`, `rule-strong` (handle), `ink`; `app-width`;
`text-title`; `radius-sheet`, `radius-pill`; `elev-3`; `duration-slow`,
`ease-standard`, `ease-enter`, `ease-exit`.
