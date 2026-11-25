# Components — the shared contract

React (`packages/ui`) and Flutter (`flutter/thichhoc_ui`) implement the same
components with the same names, variants, sizes and states. This table is the
contract both sides build against; each component also gets its own
`<name>.md` (anatomy, states, accessibility, tokens used) written alongside the
first implementation.

Naming: React `Button` ↔ Flutter `ThButton`. Props/parameters use the same
names in camelCase on both sides (`variant`, `size`, `loading`, `leading`…).
Enums use the same values (`ButtonVariant.primary` ↔ `"primary"`).

## Platform idioms (allowed differences)

Visuals, variants, sizes, states and enum values are identical. Where a
platform has a strong convention, each side follows its own:

| Concern | React | Flutter |
|---|---|---|
| Press callback | `onClick` | `onPressed` |
| Value callbacks | `onValueChange`, `onCheckedChange` | `onChanged` |
| Button label | `children` | `label` (String) |
| Navigation | `href` / `render={<Link/>}` | the caller's `onPressed` |
| Built-in Vietnamese strings (close, loading…) | overridable props | overridable parameters |

Shared interaction values (also used by `@thichhoc/css`): disabled opacity
0.45; focus ring = pollen, 3px wide, 2px offset (being revised in #11);
spinner/skeleton timings are multiples of `duration-slow`; plain toast 4 s,
toast with an action 8 s.

## v0.1 core set

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **Button** | `variant`: primary · secondary · ghost · danger; `size`: sm · md · lg; `leading`, `trailing` icon; `expand` (full width); `href` (web: renders `<a>`) | hover, pressed, focus, disabled, loading | One primary per screen. sm keeps a 44 hit area. Loading keeps width and focus. |
| **IconButton** | `variant`: ghost · secondary · primary; `size`: sm · md | as Button | `label` is required (aria-label / Semantics / tooltip). |
| **TextLink** | `tone`: accent · ink; `external` | hover, focus, visited (web) | Underline on hover; external opens a new tab with an icon. |
| **TextField** | `label`, `hint`, `error`, `prefix`, `suffix`, `multiline`, `type` (text/email/password/number/tel) | focus, filled, error, disabled, read-only | Error replaces hint and is announced. Border `rule-strong`, focus ring `accent`. |
| **Select** | `label`, `options`, `placeholder`, `error` | as TextField | Web: Base UI Select; Flutter: menu anchored to the field. |
| **Checkbox** | `label`, `description`, `indeterminate` | checked, unchecked, indeterminate, disabled, focus | Whole row is the hit target. |
| **Switch** | `label`, `description` | on, off, disabled, focus | For settings that apply immediately. |
| **RadioGroup** | `options` (`label`, `description`, `value`), `layout`: list · cards | selected, disabled, focus | `cards` = bordered tiles (class `RadioCard`). |
| **SegmentedControl** | `options`, `size`: sm · md | selected, disabled | 2–5 options; switches a view, not a setting. |
| **Tabs** | `items`, `variant`: underline · pill | selected, focus | Stretch for v0.1. |
| **Badge** | `tone`: neutral · accent · success · warning · danger; `emphasis`: soft · solid | — | Caption type, radius sm. |
| **Avatar** | `src`, `name` (→ initials), `size`: sm 32 · md 40 · lg 56 | image error → initials | Initials background derived from the name, picked from accent-soft / paper-shade. |
| **Card** | `padding`: md · lg; `interactive` (whole card pressable); `tone`: card · shade | hover/pressed when interactive | paper-card + rule border (+ elev-1 in light). |
| **ListRow** | `leading`, `title`, `subtitle`, `trailing`, `onPress`, `chevron` | pressed, disabled | Min height 56. |
| **Banner** | `tone`: info · success · warning · danger; `title`, `body`, `action`, `onDismiss` | — | Inline, not floating. `info` uses accent-soft. |
| **Toast** | `tone`: neutral · success · danger; `message`, `action` | enter/exit | Floating, auto-dismiss 4 s, `aria-live=polite`. Web: provider + `toast()`; Flutter: `ThToast.show(context, …)`. |
| **Dialog** | `title`, `body`, `actions`, `dismissible` | open/close | Focus trap, Esc closes, scrim. Radius `sheet`. |
| **Sheet** | `side`: bottom (default) · end | open/close | Bottom sheet on phones; web `end` = side drawer. Stretch for v0.1. |
| **Spinner** | `size`: sm · md | — | Uses currentColor; respects reduced motion. |
| **Skeleton** | `shape`: line · block · circle | — | Stretch for v0.1. |
| **EmptyState** | `icon`, `title`, `body`, `action` | — | Also used for error states with `tone: danger`. |

## Not in this repo

Domain components (gradebook, roll call, attendance, checkout, lesson blocks)
stay in their app. A component moves here when a second app needs it — open an
issue first.
