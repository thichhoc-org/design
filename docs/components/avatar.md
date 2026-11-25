# Avatar

A round photo of a person, falling back to initials. React `Avatar` (Base UI `Avatar`) ↔ Flutter `ThAvatar`.

## Anatomy

A circle (`radius-pill`): the photo cropped to cover, or the initials centred
in semibold.

| Size | Box | Initials type |
|---|---|---|
| sm | 32 (8 units) | `caption` |
| md | 40 (10 units) | `label` |
| lg | 56 (14 units) | `title` |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `name` | string | — | Accessible name and source of the initials. |
| `src` | string \| null | — | Missing or failing to load → initials. |
| `size` | `sm` · `md` · `lg` | `md` | |
| `decorative` | boolean | `false` | The name is shown beside it: hide the avatar from screen readers. |
| `className` | string | — | Layout only. |

`initials(name)` and `avatarTone(name)` are exported so other surfaces derive
the same result.

## Initials and colour

- Initials: first letters of the **last two** words of a Vietnamese name, kept
  with diacritics and uppercased in `vi` ("Nguyễn Lan Anh" → "LA",
  "Đức Trí" → "ĐT"); one word → one letter. Input is NFC-normalised first.
- Background: a stable hash of the name picks `accent-soft` (text `accent`) or
  `paper-shade` (text `ink-soft`). Flutter must use the same hash: 32-bit
  `h = h * 31 + codePoint` over the NFC code points, even → accent, odd → shade.

## States

image loaded · loading or error → initials.

## Accessibility

`role="img"` with `aria-label={name}`; the photo itself has `alt=""` and the
initials are `aria-hidden`, so the name is read once. `decorative` removes it
from the tree.

## Tokens used

`accent-soft`, `accent`, `paper-shade`, `ink-soft`; `text-caption`,
`text-label`, `text-title`; `radius-pill`; `space-unit`.
