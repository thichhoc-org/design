# Form

Form layout, validation and dynamic rows. React `Form` · `FormField` ·
`FormList` · `FormActions` · `FormErrorSummary` + `useForm` · `useWatch` ·
`useFormState` (`packages/ui/src/form.tsx`, `form-list.tsx`, state in
`form-store.ts`) ↔ Flutter `ThForm` · `ThFormField` · `ThFormList` ·
`ThFormActions` · `ThFormErrorSummary` + `ThFormController` · `ThFormWatch`
(`lib/src/widgets/form/`). Static pages: `th-form` in `@thichhoc-org/css`.
Why the state is our own and not react-hook-form / Flutter's `Form`:
[architecture.md](../architecture.md#forms).

## Anatomy

```
┌ Còn 2 mục cần sửa ──────────────────┐   error summary (danger Banner) after a failed submit:
│ • Họ và tên không được để trống     │   one link per error → scrolls to the field, focuses it
│ • Email cần có dạng ten@vidu.com    │
└─────────────────────────────────────┘
Họ và tên *                             label row: label, required mark (or "(không bắt buộc)"), (i) tooltip
[                              ]        the input (any field)
Họ và tên không được để trống           hint — or the error in its place (shown by the input)
Đang kiểm tra…                          while an async rule runs
Ví dụ: lan@thichhoc.com                 extra: stays while there is an error
[Gửi] [Nhập lại]                        FormActions: lined up with the inputs
```

Gaps: `space-unit × 5` (20) between fields; 6 (web) / 8 (Flutter, as
ThTextField's own label) between label and input.

## Form

| Prop | Type | Default | Notes |
|---|---|---|---|
| `form` | `useForm()` | — | Flutter `controller: ThFormController()`. To read or set values from outside. |
| `initialValues` | object | — | Nested: FormList rows are arrays (`{ choices: [{ text: "" }] }`). |
| `onFinish(values)` | | — | Flutter `onSubmit`. After a submit with no errors: the values of the fields on the page (a field hidden by a dependency is left out). A promise marks the form submitting (`useFormState().submitting`, `controller.submitting`). |
| `onFinishFailed(errors)` | | — | Flutter `onSubmitFailed`. Errors in page order. |
| `onValuesChange(changed, all)` | | — | Flutter `onValuesChanged(name, value, all)`. |
| `validateOn` | `blur` · `change` · `submit` | `blur` | When fields check themselves (see Validation). |
| `layout` | `vertical` · `horizontal` · `inline` | `vertical` | |
| `labelSpan` | 1–11 | 4 | Horizontal: the label column's share of 12 from `sm` up (Grid). |
| `requiredMark` | `required` · `optional` · `hidden` | `required` | Asterisk on required fields / "(không bắt buộc)" on the others / nothing. |
| `disabled` | boolean | false | Flutter `enabled: false`. Every field. |
| `readOnly` | boolean | false | Every field: a filled form to look over. |
| `errorSummary` | boolean | true | The banner on top after a failed submit. |
| `errors` | `FormError[]` | — | The summary's errors when something else keeps the state. |
| `scrollToFirstError` | boolean | true | After a failed submit, scroll to the first failing field and focus its control. |

**State or no state.** A Form keeps state when given `form`, `initialValues`
or `onFinish` (Flutter: `controller`, `initialValues` or `onSubmit`).
Without them it only lays out, and its FormFields only draw — that is how
react-hook-form (story *WithReactHookForm*) or Flutter's `Form` / `FormField`
(gallery) drive the same visual parts: pass each FormField its `error`, and
the Form its `errors` for the summary.

Submitting: web — a `<button type="submit">` (and `type="reset"` resets);
the `<form>` is `noValidate`, so the browser's own bubbles never show.
Flutter — `ThForm.controllerOf(context)!.submit()` or your controller's
`submit()`.

## FormField

| Prop | Type | Notes |
|---|---|---|
| `name` | string | The value's path (`"email"`, `"students.0.name"`). Binds the input in a Form that keeps state. |
| `label` | string | Drawn by the FormField with the mark and tooltip; the input keeps it as its accessible name (`hideLabel`). Web default: the input's own `label` (`<FormField name="email"><TextField label="Email" /></FormField>`), except a Checkbox / Switch, whose label is the option. |
| `hint`, `extra`, `tooltip` | | `hint` is replaced by the error; `extra` stays; `tooltip` opens a Popover from an (i) after the label (hover, tap, Enter). |
| `required` | boolean | The mark and a `required` rule (a rule with `required` marks too). |
| `rules` | `Rule[]` | See Validation. |
| `validateOn` | | Overrides the Form's. |
| `dependencies` | string[] | Fields this one's rules read; when one changes, this one re-checks (once it shows an error). |
| `initialValue` | | When the Form's `initialValues` has none. |
| `error` | string | From outside (react-hook-form, the server); wins over the rules'. |
| `disabled`, `readOnly` | boolean | Default: the Form's. |
| `messages` | `control` · `field` | Who shows hint and error. `control`: the input (every thichhoc field takes `hint` / `error`). `field`: the FormField, under the input — the default for Checkbox, Switch, a render function and a plain DOM input. |
| `valueProp`, `trigger` (web) | string | The input's value prop and change callback: `value` / `onValueChange`, or `checked` / `onCheckedChange` for Checkbox and Switch. |

**Wiring any input (the value / onChange contract).** Web: the child is one
element and FormField injects the shared field props (`label`, `hideLabel`,
`hint`, `error`, `required`, `disabled`, `readOnly`, `name`) and, when
bound, `value` + `onValueChange` — so every field of Data entry I and II
plugs in with no change to Form. Any other input: a render function,
`{(field) => <MyInput {...field.controlProps} value={field.value}
onChange={field.onChange} />}` (`controlProps` = `id`, `name`,
`aria-describedby`, `aria-invalid`, `aria-required`; the label is then a real
`<label for>`), or a plain `<input>` / `<select>`, wired the same way.
Flutter: `builder: (context, field) => ThTextField(label: field.label,
hideLabel: field.hideLabel, controller: field.textController, onChanged:
field.onChanged, hint: field.hint, error: field.error, enabled:
field.enabled, readOnly: field.readOnly)` — `textController` stays in step
with the form's value (reset, `setValue`); value controls take `value:
field.value`. A `child:` instead of a `builder:` only lays out (Flutter's
`FormField`).

Blur is the focus leaving the FormField's subtree — web: a `focusout` whose
next target is outside it and outside any popup a control inside it owns
(`aria-controls`, an open Select list); Flutter: a `Focus` around the
control.

## Validation

A `Rule` (Flutter `ThRule`) runs these checks in order and stops at the
first failure: `required` (empty = nothing, `""`, `[]`, an unticked box;
`whitespace` makes "   " empty), then — only when there is a value — `type`
(`email` · `url` · `number` · `integer`), `min` / `max` (characters of text,
the value of a number, items of a list), `pattern`, then `validate`
(Flutter `validator`) `(value, values) => message | undefined`, sync or
async. `message` replaces the built-in text. Built-in messages come from the
strings table (`form*` keys) with `{label}`, `{min}`, `{max}` filled in:
"Họ tên không được để trống", "… cần ít nhất 3 ký tự", "… chưa đúng dạng
email" … A field without a label reads "Mục này".

When: `blur` (default) checks a field when it is left; `change` on every
change; `submit` only on submit. Whatever the mode, a field that shows an
error, was left once, or sits in a form submitted once re-checks on every
change — the error disappears as soon as it is fixed ("reward early,
punish late"). Async rules run on blur and submit only, never per
keystroke; while one runs the field shows "Đang kiểm tra…", a newer check
wins over a stale answer, and submit waits for it. `setError(name, msg)`
shows a server error until the value changes.

Submit: checks every field on the page; with errors, the summary appears
(and updates live as they are fixed), `onFinishFailed` runs and the first
failing field is scrolled to (centred; instant under reduced motion) and
focused.

## Dependencies

- Re-check: `dependencies={["password"]}` on "Nhập lại mật khẩu"; its rule
  reads `values.password`.
- Show / change with another field: web `useWatch("role", form)` (or
  `form.setValues` in `onValuesChange`); Flutter `ThFormWatch(name: 'role',
  builder: …)`. A field that leaves the page stops counting: its error goes
  and its value is left out of `onFinish`.

## FormList

| Prop | Type | Default | Notes |
|---|---|---|---|
| `name`, `label` | string | — | The array's path; the group's legend. Flutter `rowBuilder` takes `children`'s place. |
| `children(row)` | | — | One row's fields; `row.name("text")` → `"choices.1.text"`, `row.index`, `row.label`. |
| `min` / `max` | number | 0 / ∞ | Remove off at `min` rows, add off at `max`. |
| `rules` | `Rule[]` | — | On the whole array (`{ min: 2 }` → "Đáp án: chọn ít nhất 2"). |
| `newItem` | `() => value` | `{}` | A new row's value. |
| `addLabel` | string | "Thêm dòng" | |
| `reorderable` | boolean | true | Move up / down buttons. |
| `rowLabel(index)` | | "dòng {n}" | Names the row's buttons: "Xoá Đáp án 2". |
| `keys` + `onAdd` / `onRemove(i)` / `onMove(from, to)` | | — | Controlled rows (react-hook-form `useFieldArray`). |
| `hint`, `error`, `hideLabel`, `disabled`, `readOnly` | | | Read-only hides the buttons. |

Each row is a `paper-card` box (`rule` border, radius `lg`) with its fields
and, at the end (below them on phones), ↑ ↓ ✕ icon buttons (sm, 44 hit,
8 apart). Errors and touched marks move with their rows.

## States

Required / optional mark; error (on the input, from rules or outside);
validating; disabled; read-only; submitting (`aria-busy` on the form; the
submit button shows `loading`); summary shown / updated / gone.

## Accessibility

- The input keeps the label as its accessible name; the FormField's visible
  copy is `aria-hidden` (Flutter `ExcludeSemantics`) and a press on it
  focuses the input. For a render function or a plain input the label is a
  real `<label for>`.
- Required is `required` / `aria-required` on the control; the asterisk is
  hidden from screen readers. "(không bắt buộc)" is plain text.
- Errors are in live regions and describe the control; the summary is a
  danger Banner (`role="alert"`), each error a link to its field.
- The tooltip is a Popover (`trigger="hover"`: hover, tap or Enter opens
  it, so touch and screen-reader users reach it — unlike Tooltip) on a
  button named "Giải thích thêm về {label}".
- FormList is a `fieldset` / `legend` (Flutter: a group node named by the
  label). After add, focus goes to the new row's first field; after
  remove, to the next row's remove button (or the add button); after a
  move, it stays on the moved row (the other arrow when one runs out). Each
  change is announced ("Đã chuyển Đáp án 1 đến vị trí 2").

## Tokens used

`text-label`, `text-small`, `ink`, `ink-faint`, `danger` (mark, errors),
`paper-card` / `rule` / `radius-lg` (list rows), Popover's (the tooltip),
`control-md` (label alignment in horizontal and inline layouts), the grid
breakpoints, `space-unit`, `duration-slow` + `ease-standard` (Flutter's
scroll to an error), and Banner's danger tokens.
