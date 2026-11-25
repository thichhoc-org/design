# Tag

A keyword, category or filter chip: "Toán", "Lớp 6", "Đã lọc: Miễn phí". It
can be removed (closable) or toggled (checkable). React `Tag` ↔ Flutter
`ThTag`.

**Tag or Badge?** A [Badge](badge.md) states a status ("Đã nộp") — small,
square-ish (radius `sm`), `caption` type, never interactive. A Tag names a
thing — a pill with a border, `small` type, and may be closed or checked.

## Anatomy

```
 ╭──────────────────╮
 │ [icon] Toán   ✕  │   pill, 7 units tall (28), 3 units side padding
 ╰──────────────────╯
```

`small` type, weight 500, one line (truncates). Icon `icon-sm` (16), gap 1.5
units. The close button is an `icon-sm` ✕ in a 6-unit (24) circle, padded to
a 44 hit area.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` (Flutter `label`) | node / String | — | One to three words. |
| `tone` | `neutral` · `accent` · `success` · `warning` · `danger` (Flutter `ThTagTone` = `ThBadgeTone`) | `neutral` | Ignored when checkable. |
| `icon` | node / IconData | — | Before the text. |
| `onClose` | () → void | — | Shows the close button. |
| `closeLabel` | string | strings `removeTag` ("Bỏ {label}") | Required on the web when `children` is not plain text. |
| `checked` | boolean | — | Makes the tag checkable (a toggle button). Web also `defaultChecked`. |
| `onCheckedChange` (Flutter `onChanged`) | (boolean) → void | — | |
| `disabled` (Flutter `enabled: false`) | boolean | `false` | 45 %. |

## Colours

| Look | Background | Border | Text |
|---|---|---|---|
| neutral | `paper-shade` | `rule` | `ink-soft` |
| accent · success · warning · danger | the `*-soft` tone | transparent | the tone |
| checkable, off | transparent | `rule-strong` | `ink-soft`; hover `paper-shade` |
| checkable, on | `accent` | `accent` | `on-accent`, with a leading check icon |

A checked tag shows a check glyph, so the state never rests on colour alone.

## States

hover (checkable, close button), focus (the shared ring: around the whole
tag when checkable, around the close button when closable), checked,
disabled.

## Accessibility

- Static tag: a `<span>`; nothing to announce beyond the text.
- Checkable: a `<button aria-pressed>` (Flutter: a toggle with `checked`),
  whose name is the text; Space / Enter toggle it. 44-tall hit area.
- Closable: the ✕ is its own button named "Bỏ {label}"; the tag itself is not
  focusable. A tag cannot be both checkable and closable.

## Tokens used

`paper-shade`, `rule`, `rule-strong`, `ink-soft`, `accent`, `accent-soft`,
`on-accent`, `success(-soft)`, `warning(-soft)`, `danger(-soft)`, `focus`;
`icon-sm`, `hit`; `text-small`; `radius-pill`; `space-unit`;
`duration-fast`, `ease-standard`.

## Static pages

```html
<span class="th-tag">Toán</span>
<span class="th-tag th-tag--accent">Lớp 6</span>
<button class="th-tag" aria-pressed="true">Miễn phí</button>
<span class="th-tag">Hình học <button class="th-tag__close" aria-label="Bỏ Hình học">✕</button></span>
```
