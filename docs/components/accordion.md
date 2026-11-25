# Accordion

Sections that open and close under their headings: FAQs, course outlines,
settings groups. React `Accordion` (Base UI `Accordion`) ↔ Flutter
`ThAccordion`. Ant's "Collapse".

## Anatomy

```
┌───────────────────────────────────┐
│ Học phí gồm những gì?          ⌄  │   trigger: min height row (56), inset padding
├───────────────────────────────────┤
│ Chương trình học…              ⌃  │
│   Panel text, body ink-soft.      │   panel: inset sides, 4 units bottom
├───────────────────────────────────┤
│ Hoàn tiền thế nào?             ⌄  │
└───────────────────────────────────┘
```

Trigger: `body` type semibold `ink`, a `chevron-down` (`icon`, `ink-faint`)
at the end that turns 180° when open. Panel content in `body` `ink-soft`.
Opening animates the panel height over `duration-base` (`ease-standard`;
none with reduced motion).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ value, title, content, disabled? }[]` (Flutter `ThAccordionItem(value:, title:, child:, enabled:)`) | — | `value` is a string on both platforms. |
| `multiple` | boolean | `false` | Several sections open at once; otherwise opening one closes the other. |
| `value` | string[] (Flutter `Set<String>?`) | — | Controlled open sections. |
| `defaultValue` (Flutter `initialValue`) | string[] / `Set<String>` | none open | Uncontrolled start. |
| `onValueChange` (Flutter `onChanged`) | (string[]) → void | — | |
| `variant` | `bordered` · `borderless` | `bordered` | bordered: a `paper-card` box, radius `lg`, `rule` border; borderless: only `rule` lines between sections, no side padding. |
| `headingLevel` | 2–6 | 3 | Web only: each trigger sits in an `h{n}`. |

**Nested**: put another Accordion (usually `borderless`) in a section's
content.

## States

closed, open, hover (trigger `paper-shade`), focus (shared ring, drawn inside
the trigger), disabled (45 %, not focusable).

## Accessibility

Each trigger is a button inside a heading with `aria-expanded` and
`aria-controls`; the panel is a region named by its trigger. Enter / Space
toggle. Flutter: a button with `expanded` state, header semantics.

## Tokens used

`paper-card`, `paper-shade`, `rule`, `ink`, `ink-soft`, `ink-faint`, `focus`;
`row`, `inset`, `icon`; `text-body`; `radius-lg`; `duration-base`,
`ease-standard`.

## Static pages

`<details>` elements in a `th-accordion` — no script:

```html
<div class="th-accordion">
  <details open><summary>Học phí gồm những gì?</summary><p>…</p></details>
  <details><summary>Hoàn tiền thế nào?</summary><p>…</p></details>
</div>
```

`th-accordion--borderless` drops the box. Give the `<details>` a shared
`name` to open one at a time.
