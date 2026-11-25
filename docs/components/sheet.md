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
| `side` | `bottom` · `end` · `top` · `start` | `bottom` | `top`, `start` (#35). Logical sides: `end` is right in LTR. |
| `size` | `sm` · `md` · `lg` · `full` | `sm` | (#35) start/end: width `app-width` · `reader-width` · `page-width` · the screen. bottom/top: `sm` fits the content up to 90 %, `md` at least half the screen, `lg` 90 %, `full` the screen (square corners). |
| `actions` | node (Flutter `actions`) | — | (#35 on web) Footer pinned under the scrolling body; buttons share the width. |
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

## Four sides and nesting (#35)

- `top`: full width, bottom corners `radius-sheet`, slides down. No handle.
- `start`: the mirror of `end`.
- **Nested:** open a Sheet from inside a Sheet (or a Dialog over it). The
  parent steps back — start/end move 6 units toward the centre, top/bottom
  scale to 95 % — and returns when the child closes. Esc closes the top one
  only. Web: Base UI nested dialogs; Flutter: just call `ThSheet.show` again,
  the parent route follows the child's animation.
