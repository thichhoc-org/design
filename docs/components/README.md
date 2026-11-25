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
| Built-in Vietnamese strings (close, loading…) | overridable props; defaults from `ThemeProvider locale` (`strings.ts`) | overridable parameters; defaults from the theme's `ThStrings` |
| Theme settings | `ThemeProvider` / `AppProvider` (root on `<html>`, nested on a wrapper) | `ThTheme.light/dark(density:, locale:, …)`, `ThThemeScope` for a subtree |
| Imperative dialogs and toasts | `useDialog()`, `toast()` / `useToast()` inside `AppProvider` | `ThDialog.confirm/alert(context)`, `ThToast.show(context)` — the Navigator and Overlay are the hosts |
| Inline text | `Text` (a `<span>`) | `ThTextRun` (`ThText` is the generated type scale), `.span(context)` inside `ThParagraph.rich` |
| Text tone "normal" | `tone="normal"` | `ThTextTone.normal` |
| Divider orientation | `orientation="vertical"` | `axis: Axis.vertical` |

Shared interaction values (also used by `@thichhoc/css`): disabled opacity
0.45; spinner/skeleton timings are multiples of `duration-slow`; plain toast
4 s, toast with an action 8 s.

**Focus ring** — the `focus` tokens, the same on all three surfaces
(`focusRing` / `focusRingWithin` / `focusRingInset` in `@thichhoc/ui`,
`:focus-visible` in `@thichhoc/css`, `FocusRing` in Flutter): a 2px `ink`
ring right against the control (`focus.inner`, offset 0), then a 3px `pollen`
halo outside it (`focus.halo`). Pollen alone is under 2:1 on light surfaces;
the ink ring is what meets WCAG 1.4.11's 3:1, and the token build fails if it
drops below 3:1 on `paper`, `paper-shade` or `paper-card` in either scheme.
Where an outer ring would be clipped (list rows, tabs in a scroller) it is
drawn inside the edge: ink on the edge, pollen inside it. **When it shows:**
buttons, links, cards, checkboxes, switches, radios, segments, tabs and the
Select trigger show it for keyboard focus only (web `:focus-visible`, Flutter
`FocusHighlightMode.traditional`) — a tap or click draws nothing. A
**TextField** shows it on any focus, tap included: it takes typing however it
was focused, so where the typing goes must show, and browsers already match
`:focus-visible` on a text input after a click — Flutter follows the web here.

## v0.1 core set

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **Button** | `variant`: primary · secondary · ghost · danger; `size`: sm · md · lg; `leading`, `trailing` icon; `expand` (full width); `href` (web: renders `<a>`) | hover, pressed, focus, disabled, loading | One primary per screen. sm keeps a 44 hit area. Loading keeps width and focus. |
| **IconButton** | `variant`: ghost · secondary · primary; `size`: sm · md | as Button | `label` is required (aria-label / Semantics / tooltip). |
| **TextLink** | `tone`: accent · ink; `external` | hover, focus, visited (web) | Underline on hover; external opens a new tab with an icon. |
| **TextField** | `label`, `hint`, `error`, `prefix`, `suffix`, `multiline`, `type` (text/email/password/number/tel) | focus, filled, error, disabled, read-only | Error replaces hint and is announced. Border `rule-strong`; focus turns it `accent` and shows the focus ring on any focus. |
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

## Foundations (#28)

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **ThemeProvider** | `scheme`: light · dark · auto; `density`: comfortable · compact; `locale`: vi · en; `reducedMotion`: system · reduce; `strings` overrides | — | Flutter: `ThTheme` + `ThThemeScope`. Density switches the `density` tokens; locale switches the built-in strings. Spec: [theme-provider.md](theme-provider.md). |
| **AppProvider** | everything ThemeProvider takes | — | Hosts `toast()` and `useDialog()` (`confirm`, `alert`). Flutter: `ThDialog.confirm/alert`, `ThToast.show`. [app-provider.md](app-provider.md) |
| **Icon** | `icon`, `svg` (brand), `size`: sm · md · lg; `tone`: inherit · soft · faint · accent · success · warning · danger; `label` | — | Lucide on both platforms. Decorative without `label`. [icon.md](icon.md) |
| **Heading** | `level` 1–6; `size`: display · h1 · h2 · h3 · title | — | Level and look are independent. [typography.md](typography.md) |
| **Text** | `size`, `tone`: normal · muted · accent · success · warning · danger; `strong`, `mark`, `code`, `kbd`, `ellipsis`, `copyable` | copied | Flutter `ThTextRun`. |
| **Paragraph** | `size`, `tone`, `strong`, `maxLines`, `expandable`, `copyable` | clamped, expanded, copied | Toggle only when the text is cut. |
| **Divider** | `orientation`: horizontal · vertical; `dashed`; label text, `labelAlign`: start · center · end | — | `role="separator"`. [divider.md](divider.md) |
| **Affix** | `top` · `bottom` offset, `onAffixChange` | affixed | Web only; Flutter uses a pinned sliver. [affix.md](affix.md) |
| **Watermark** | `text` (default "Bản xem thử"), `fixed` (web) | — | Ignores pointers; read once. [watermark.md](watermark.md) |
| **VisuallyHidden · Portal · FocusTrap · ClientOnly** | see spec | — | Web utilities. [utilities.md](utilities.md) |

## Not in this repo

Domain components (gradebook, roll call, attendance, checkout, lesson blocks)
stay in their app. A component moves here when a second app needs it — open an
issue first.
