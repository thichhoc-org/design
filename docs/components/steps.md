# Steps

The stages of a task and where the user is in it: sign-up, a course
onboarding, a multi-page form. React `Steps` (`packages/ui/src/steps.tsx`) ↔
Flutter `ThSteps`. Contract row: [README](README.md#navigation-30). Static
pages: `.th-steps`.

## Anatomy

```
horizontal  (✓)── Tài khoản ─────── (2) Hồ sơ ─────── (3) Thanh toán
                  Email, mật khẩu       Đang điền
vertical    (✓) Tài khoản
             │  Email, mật khẩu
            (2) Hồ sơ
             │
            (3) Thanh toán
dot         ●───────●───────○
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ title, description?, status?, icon?, disabled? }[]` (Flutter `ThStepItem`) | — | `status` overrides the derived one; `icon` replaces the number. |
| `current` | number | 0 | Index of the current step. Earlier steps are `finish`, later ones `wait`. |
| `status` | `wait` · `process` · `finish` · `error` | `process` | Status of the current step. |
| `orientation` (Flutter `axis`) | `horizontal` · `vertical` | `horizontal` | Horizontal becomes vertical below `sm` (web: viewport; Flutter: own width). |
| `variant` | `number` · `dot` | `number` | `dot`: progress dots instead of numbered circles. |
| `onChange(index)` | callback | — | Flutter `onChanged`. Given → every step that is not `disabled` is a button. |
| `label` | string | — | Accessible name of the list. |

## Look

Marker: a 32 circle (`space.unit` × 8), `text-label`.
- `wait`: `rule-strong` ring, `ink-soft` number;
- `process`: `accent` fill, `on-accent` number;
- `finish`: `accent-soft` fill, `accent` check;
- `error`: `danger-soft` fill, `danger` cross.

`dot`: an 8 dot (`ink-faint` wait, `accent` otherwise, `danger` error); the
current dot gets a 4 `accent-soft` halo. Connector: 1 `rule` line, 2 `accent`
after a finished step. Title `text-label` (`ink`; `ink-soft` when waiting;
`danger` on error); description `text-small` `ink-soft`. Clickable steps:
hover `paper-shade` behind the title, `radius-md`, 44 tall.

## Accessibility

`<ol>`; the current step `aria-current="step"`; each step ends with its status
for screen readers (strings `stepWait` "Chưa bắt đầu", `stepProcess` "Đang
thực hiện", `stepFinish` "Đã xong", `stepError` "Có lỗi"). Clickable steps are
buttons. Flutter: one semantics node per step with the same label; `selected`
when current; a button when clickable.

## `@thichhoc-org/css`

`<ol class="th-steps">` with `<li class="th-step">` items holding
`.th-step__marker` and `.th-step__title` / `.th-step__desc`; states
`th-step--finish`, `th-step--process`, `th-step--error` (wait is the default);
`th-steps--vertical`.

## Tokens used

`accent`, `accent-soft`, `on-accent`, `danger`, `danger-soft`, `rule`,
`rule-strong`, `ink`, `ink-soft`, `ink-faint`, `paper-shade`; `text-label`,
`text-small`; `space.unit`, `hit`, `icon-sm`; `radius-md`, `radius-pill`;
`breakpoint.sm`; focus tokens.
