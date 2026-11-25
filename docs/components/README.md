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

Shared interaction values (also used by `@thichhoc-org/css`): disabled opacity
0.45; spinner/skeleton timings are multiples of `duration-slow`; plain toast
4 s, toast with an action 8 s.

**Focus ring** — the `focus` tokens, the same on all three surfaces
(`focusRing` / `focusRingWithin` / `focusRingInset` in `@thichhoc-org/ui`,
`:focus-visible` in `@thichhoc-org/css`, `FocusRing` in Flutter): a 2px `ink`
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

## Layout (#25)

Flutter names are `Th` + the React name, except `Space` ↔ `ThSpaceGroup`
(`ThSpace` is the spacing token class). Shared rule: **one page gutter**
(`gutter` 16 below `sm`, `gutter-wide` 24 from `sm`) frames the shell header,
the content and the footer, so every page's content edge lines up with the
header logo; nothing scrolls sideways at 320 px.

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **[Stack](stack.md)** | `gap`: none · xs 8 · sm 12 · md 16 · lg 24 · xl 40; `align`: start · center · end · stretch | — | Vertical flow. Same gap scale as `.th-stack--*`. |
| **[Cluster](stack.md)** | `gap`; `align`: start · center · end · baseline · stretch; `justify`: start · center · end · between; `wrap` | — | A row that wraps (buttons, badges, tags). |
| **[Space](space.md)** | `direction`: horizontal · vertical; `gap`; `align`; `wrap`; `compact`; `label` | hover/focus raise the joined control | Inline control spacing. `compact` joins Button / TextField (shared borders, outer corners only) as a named group. |
| **[Grid](grid.md)** · GridItem | `gutter`: page · gutter · none; item `span` 1–12, per breakpoint (`base` · `sm` · `md` · `lg` · `xl`) | — | 12 columns, breakpoints from tokens against the window width. Row items share the row height. |
| **[Masonry](masonry.md)** | `minColumnWidth` (240), `maxColumns`, `gap` | — | Card wall: balanced columns, flowing down then across (CSS multi-column); order = children's order. |
| **[Splitter](splitter.md)** | `start`, `end`; `orientation`: horizontal · vertical; `size` / `defaultSize` (%), `min`, `max`, `step`, `label` | hover, dragging, focus | Arrow keys, Home, End. Web: ARIA `separator`; Flutter: adjustable. 44 hit area on touch. |
| **[PageHeader](page-header.md)** | `title`, `description`, `breadcrumb` (slot), `back`, `actions` | — | The page's h1. No side padding of its own; back chevron sits on the content edge. |
| **[AppShell](app-shell.md)** | `brand`, `actions`, `nav` (items: `label`, `icon`, `current`), `navCollapsed`, `width`: page · reader · app, `footer` | side nav expanded / collapsed | Header (`header-height`), side nav from `lg` (`nav-width`, collapses to icons), bottom bar below `lg` (`bottom-nav-height`). |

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

## Data entry I (#31)

Field props are the same on every field so Form (#33) and Data entry II
(#36) can build on them: `label`, `hideLabel`, `hint`, `error`, `size`
(sm · md · lg), `variant` (outlined · filled · borderless), `disabled`
(Flutter: `enabled` on text fields, `onChanged` null on value controls),
`readOnly`, `required` (web). Flutter enums: `ThFieldSize`, `ThFieldVariant`.

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **[TextField](text-field.md)** (extended) | `size`; `variant`; `clearable`; `counter` + `maxLength`; `addonBefore` / `addonAfter`; `multiline` `autosize` `rows`–`maxRows`; `hideLabel` | as v0.1 | Backward compatible: every new prop defaults to the v0.1 look. |
| **[PasswordField](password-field.md)** | `showStrength`, `measure`; `visible` | revealed, strength weak · fair · good · strong | Show / hide toggle inside the frame. |
| **[SearchField](search-field.md)** | `onSearch` (Enter), `loading`, `recent` | loading, recent list | Label hidden by default ("Tìm kiếm"); clearable. |
| **[CodeInput](code-input.md)** | `length` (6), `onComplete` | empty, filled, current, error, disabled | Ported from thichhoc-class: one transparent input over the cells; paste fills the row. |
| **[NumberField](number-field.md)** | `min`, `max`, `step`, `largeStep`, `decimals`, `currency` (`đ`), `stepper` | as TextField; steppers off at bounds | `1.000.000` and decimal comma in `vi`. Web: Base UI NumberField. |
| **[CheckboxGroup](checkbox-group.md)** | `options`, `selectAll`, `orientation` | parent checked · mixed · unchecked | Web: Base UI CheckboxGroup. |
| **[RadioGroup](radio-group.md)** `layout="buttons"` | + `size` sm · md | selected, hover, disabled | Joined buttons (Ant's Radio.Button). |
| **[Rating](rating.md)** | `max`, `allowHalf`, `labels`, `size`, `readOnly` | hover preview, focus | `role="slider"`; read-only is an image with text. |
| **[Slider](slider.md)** | single · range (pair value / `ThSlider.range`); `marks`; `step`; `showValue` auto · always · never; `orientation` | drag, focus, disabled | Web: Base UI Slider. 44 hit thumbs. |
| **[Autocomplete](autocomplete.md)** | `options` (async: replace them), `filter`, `loading`, `highlight` | open, highlighted option | Accent-insensitive matching (`foldText` / `ThTextMatch`). Web: Base UI Autocomplete. |
| **[Mentions](mentions.md)** | `sources` per trigger (`@`, `#`), `onSearch`, `onMention` | open | Popup under the field. |
| **[ColorPicker](color-picker.md)** | `presets` (palette first), `allowCustom` | selected, focus | Value `#rrggbb` (Flutter `Color`). |

## Navigation (#30)

Shared rules: every item, page button and link is at least 44 × 44; the
current destination is `aria-current` (web) / `selected` (Flutter); counts on
nav items are `badge` (number, `99+` cap) and `dot` (boolean) on both sides.
Built-in strings (page names, step statuses, "Tải thêm"…) are in the strings
table; templates use `{name}` placeholders (`formatString` / `thFormat`).

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **[NavMenu](nav-menu.md)** | `items` (`label`, `icon`, `href`/`onClick`, `current`, `badge`, `dot`, `children`), `orientation`: vertical · horizontal, `collapsed` (rail), `label` | current, hover, open sub-menu, disabled | Inline sub-menus when vertical; popups when horizontal or collapsed. AppShell's side nav. |
| **[DropdownMenu](dropdown-menu.md)** | `items`: item (`icon`, `shortcut`, `danger`, `checked`, `disabled`) · group · divider; `openOn`: click · hover · context; `side`, `align` | open, highlighted, disabled | Web: Base UI Menu / ContextMenu, trigger = `children`; Flutter: `builder(context, menu)`. |
| **[Breadcrumb](breadcrumb.md)** | `items`, `collapse`: auto · always · never, `separator` | — | Collapsed: "⋯" menu + the last two. Goes in PageHeader's `breadcrumb` slot. |
| **[Pagination](pagination.md)** | `variant`: pages · simple · loadMore; `size`: md · sm; `page`, `pageSize`, `total`, `onPageChange`, `onPageSizeChange`, `pageSizeOptions`, `siblings`, `showTotal`, `showJumper`, `loading` | current, disabled | Controlled (Table plugs it in). `pages` → `simple` below `sm`. |
| **[Steps](steps.md)** | `items`, `current`, `status`: wait · process · finish · error, `orientation`, `variant`: number · dot, `onChange` | per step status, clickable | Horizontal → vertical below `sm`. |
| **[Anchor](anchor.md)** | `items` (one nested level), `offset`, `container` / `controller`, `onChange` | current | Scroll spy; click scrolls and focuses the section. |
| **[Tabs](tabs.md)** (v0.1 +) | adds `variant: card`, `closable` items + `onClose`, `onAdd`, `panelMount`: selected · visited · all | + scroll buttons on overflow | Backward compatible. |
| **[FloatButton](float-button.md)** · FloatButtonGroup · BackToTop | `icon`, `label`, `variant`: primary · secondary, `extended`; group: collapsible trigger | open (group), shown (back to top) | Bottom-end, above the bottom nav and the safe area. |
| **[BottomNav](bottom-nav.md)** | `items` (`label`, `icon`, `current`, `badge`, `dot`), `label`, `fixed` (web) | current, hover | AppShell's phone bar. |

## Feedback (#35)

Extends the v0.1 Banner, Toast, Dialog, Sheet, Skeleton and Spinner (every
existing prop keeps its meaning and default) and adds four components.
Overlays that float on phones (toasts at the bottom, notifications at the
top) clear the safe areas and, below `lg`, the bottom navigation bar
(`bottom-nav-height`).

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **[Banner](banner.md)** + | `fullWidth` (page banner), `dismissKey` (closable with memory) | dismissed (remembered) | Web: localStorage; Flutter: `ThBanner.dismissals` store. |
| **[Toast](toast.md)** + | `tone` + `loading`; `toast.update(id, …)`, `toast.promise(p, { loading, success, error })` | loading → success / danger | Flutter: `ThToast.show` returns a controller (`update`, `close`); `ThToast.promise`. |
| **[Notification](notification.md)** | `title`, `body`, `tone`: neutral · info · success · warning · danger; `actions` (≤ 2), `duration` (8 s; stays with actions); host `limit` 3 | enter/exit, paused on hover | Corner stack (top-end) from `sm`, top on phones. `notification()` / `ThNotification.show`. |
| **[Dialog](dialog.md)** + | `tone`, `size`: sm · md · lg, `fullScreenOnPhone`; helpers `confirm` · `alert` · `info` · `success` · `warning` · `error` with async `onConfirm` | confirming (loading) | `useDialog()` ↔ `ThDialog.*`. |
| **[Sheet](sheet.md)** + | `side`: bottom · end · top · start; `size`: sm · md · lg · full; `actions` footer; nested | parent stepped back | |
| **[Popconfirm](popconfirm.md)** | `title`, `body`, `confirmLabel`, `cancelLabel`, `danger`, `onConfirm` (async), `side`: top · bottom | open, confirming | Base UI Popover; Flutter `ThPopconfirm(builder:)` / `ThPopconfirm.show`. |
| **[Progress](progress.md)** | `type`: line · circle · dashboard; `size`: sm · md · lg; `status`: normal · success · warning · danger; `value` / `max` (null = indeterminate), `steps`, `label`, `showValue`, `valueText` | determinate, indeterminate | Value scale 0–`max` on both platforms. `th-progress`. |
| **[Result](result.md)** | `status`: success · info · warning · error · forbidden (403) · notFound (404) · serverError (500); `title`, `body`, `actions`, `children`, `illustration` | — | Generated brand illustrations shared by web and Flutter. `th-result`. |
| **[Skeleton](skeleton.md)** + | `preset`: avatar · card · table; `lines`, `rows`, `columns`, `label` | — | A preset is its own `status` region. |
| **[Spinner](spinner.md)** + | `children` (overlay a container), `spinning`, `delay` | delayed, spinning | Flutter `ThSpinner.overlay(child:)`. |

## Data display I (#26)

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **[Table](table.md)** | `columns` (`header`, `group`, `value`, `cell` slot, `numeric`, `align`, `width`, `minWidth`, `ellipsis`, `sortable`, `filter`, `fixed`: start · end, `resizable`, `card`: title · field · hidden); `sort` + `multiSort`, `filters`, `search`, `toolbar`; `selection` (`mode`: checkbox · radio, `all`); `expandable`; `rowActions`; `summary`; `page` + `pagination` slot; `layout`: auto · table · cards; `density`; `maxHeight`; `virtual` | hover, selected, focus, sorted, filtered, loading, empty, error | Controlled: the app sorts, filters and pages. Cards below `sm`. Real table semantics, `aria-sort`, roving row focus (↑ ↓ Home End, Space, Enter, → ←). Numbers in the mono face: Be Vietnam Pro has no `tnum`. Flutter `ThTable`; rows are merged semantics nodes. |

## Data display II (#34): tags, lists, statistics

Extends Badge, Card, Avatar, ListRow and EmptyState (every existing prop
keeps its meaning and default) and adds the rest. Per-breakpoint `columns`
reuse Grid's span type (`GridSpan` ↔ `ThGridSpan`) against the window width.

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **[CountBadge](count-badge.md)** | `count`, `max` (99 → "99+"), `dot`, `showZero`, `tone`: danger · accent · neutral; `overlap`: rect · circle; `label` | hidden at 0 | Pinned to an anchor's top-end corner, or inline. |
| **[Tag](tag.md)** | `tone` (Badge's five); `icon`; `onClose` (closable); `checked` + `onCheckedChange` (checkable) | hover, focus, checked, disabled | A pill with a border, `small` type; Badge stays the non-interactive status label. |
| **[Card](card.md)** + | `title`, `extra`, `cover`, `tabs` (a Tabs), `actions`, `loading`, `headingLevel` | loading | Without them the v0.1 card is unchanged. |
| **[AvatarGroup](avatar-group.md)** | `items`, `max` (5), `size`, `label` | — | Overlap a quarter, "+N" for the rest. |
| **[Accordion](accordion.md)** | `items`, `multiple`, `value` / `defaultValue`, `variant`: bordered · borderless, `headingLevel` | open, hover, focus, disabled | Web: Base UI Accordion. Nested by composition. |
| **[DescriptionList](description-list.md)** | `items` (`label`, `value`, `span`), `columns` (1 · sm 2 · lg 3), `layout`: vertical · horizontal, `bordered`, `title` | — | `<dl>`. |
| **[List](list.md)** | `items` + `renderItem`, `header`, `footer`, `bordered`, `grid` (`columns`, `gap`), `loading`, `empty`, `onLoadMore` / `loadingMore` / `hasMore`, `pagination` slot | loading, empty, loading more | Rows are ListRows (+ `description`, `meta`); paging is Pagination's. |
| **[Statistic](statistic.md)** · Countdown | `label`, `value`, `decimals`, `prefix`, `suffix`, `delta` + `deltaSuffix` + `deltaLabel`, `positive`: up · down, `size`: md · lg, `loading`; Countdown `target`, `onFinish` | loading, finished | Delta = arrow **and** word ("Tăng" / "Giảm"), colour only adds. |
| **[Timeline](timeline.md)** | `items` (`title`, `content`, `time`, `tone`, `dot`), `mode`: start · alternate, `pending` | pending | Alternate from `sm`. |
| **[EmptyState](empty-state.md)** + | `illustration`: empty · search · inbox · offline | — | Brand drawings from Result's generator. |

## Overlays and media (#34)

Part of Data display II. Tooltip, Popover, Popconfirm and Tour share one popup
surface and placement (web `popupSurfaceClass` in `popup.ts`, Flutter
`foundation/popup.dart`). Shared timings: tooltip / hover-popover delay
500 ms; carousel interval 5 s.

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **[Tooltip](tooltip.md)** | `content` (Flutter `message`), `side`: top · bottom · start · end, `delay` (500 ms), `disabled` | hidden, open | Hover after the delay, keyboard focus at once; Esc closes. Never the only place information lives. Web: Base UI Tooltip; Flutter: `RawTooltip`. |
| **[Popover](popover.md)** | `title`, `content`, `label`, `trigger`: click · hover, `side` (bottom), `open` / `onOpenChange` | closed, open | Non-modal dialog; hover still opens on click/tap and keyboard. Flutter `ThPopover(builder:)` / `ThPopover.show`. |
| **[Tour](tour.md)** | `steps` (`target`, `title`, `body`, `side`), `current`, `spotlight`, labels | step n of N, last step | Modal; ← / → / Esc; always skippable; spotlight jumps under reduced motion. Flutter `ThTour.show → Future<bool>`. |
| **[Carousel](carousel.md)** | `label`, `aspectRatio`, `autoplay`, `interval` (5 s), `loop`, `dots`, `arrows`, `index` | autoplaying, paused | Swipe; autoplay pauses on hover, focus, the pause button, and never runs under reduced motion. |
| **[Image](image.md)** · ImageGallery · ImagePreview | `src` (Flutter `image`), `alt`, `ratio`, `fit`: cover · contain, `placeholder`, `fallback`, `preview` | loading, loaded, error; viewer zoom / rotate | Viewer: zoom ×1.5 (1–4), rotate 90°, reset, gallery ‹ ›. |
| **[QRCode](qr-code.md)** | `value`, `size` (160), `logo` (daisy), `status`: active · loading · expired, `onRefresh`, `label` | active, loading, expired | ECC H, same matrix on both platforms, dark-on-light in both schemes; SVG / PNG export. |
## Data entry II (#36)

Same field props as Data entry I. Every input is controlled or uncontrolled
with `value` / `defaultValue` / `onValueChange` (web) and `value` /
`onChanged` (Flutter). A multi-value variant is its own Flutter class
(`ThMultiSelect`, `ThMultiTreeSelect`) — a Dart field has one type. Dates are
`Date` / `DateTime` at local midnight, written `dd/mm/yyyy`, weeks start on
Monday; times are `"HH:mm"` strings on both. Tree and Calendar are listed in
Data display II (#34) but built here on the same primitives.

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **[DatePicker](date-picker.md)** · DateRangePicker | `type`: date · week · month · quarter · year; `min`, `max`, `isDateDisabled`; `presets` (`today`, `last7Days`… or custom); `native` auto | typed, open, error, disabled day, in range | Shared calendar grid; dd/mm/yyyy typing; native input on phones (web), bottom sheet below `sm` (Flutter). |
| **[TimePicker](time-picker.md)** · TimeRangePicker | `step` (15), `min`, `max`; `native` auto | typed, open, error | 24 h `"HH:mm"`; a list of slots. |
| **[Calendar](calendar.md)** | `view`: month · year; `events` (tone), `maxEvents`, `renderCell`; `month` | today, picked day | Month grid with event cells; dots on phones. `th-calendar`. |
| **[Select](select.md)** + | `multiple`, `searchable`, `creatable` (tags = multiple + creatable), `onSearch` + `loading`, option `group`, `virtualized`, `clearable`, `maxTags` | chips, creating, loading | Backward compatible. Web: Base UI Combobox for the extended modes. Flutter `ThMultiSelect`. |
| **[Cascader](cascader.md)** | `options` tree, `onLoadChildren`, `changeOnSelect`, `searchable` | open column, loading branch | Columns from `sm`, one level with "‹ back" on phones; search across levels. App supplies the data. |
| **[Tree](tree.md)** | `selectionMode`: none · single · multiple; `checkable` (cascade); `draggable` + `onMove`; `onLoadChildren`; `height` (virtual); `query` | expanded, selected, checked · mixed, loading, drop target | ARIA tree with roving focus. `th-tree` (details / summary). |
| **[TreeSelect](tree-select.md)** | `multiple`, `checkable`, `showCheckedStrategy`, `searchable`, `onLoadChildren` | as Select | A Tree in the menu. Flutter `ThMultiTreeSelect`. |
| **[Transfer](transfer.md)** | `titles`, `searchable`, `listHeight` | ticked, mixed | Two lists with select-all and search; stacked on phones. |
| **[Upload](upload.md)** | `variant`: button · dropzone · picture-card; `accept`, `maxSize`, `maxCount`, `multiple`, `camera`; files `uploading` · `done` · `error` + `progress` | drag over, rejected | Upload logic stays in the app (`onSelect`, `onRetry`, `onRemove`); Flutter `onPick` / `onCamera`. Progress (#35) bars. `th-dropzone`. |

## Form (#33)

State: our own on both platforms (decision in
[architecture.md](../architecture.md#forms)); the visual parts also run under
react-hook-form and Flutter's `Form` / `FormField`. Inputs plug in through the
shared field props above plus the value contract (`value` / `onValueChange`,
Flutter `builder: (context, field)`), so Data entry II needs no change to
Form. Select, RadioGroup and CheckboxGroup gained `hideLabel` for it.

| Component | Variants / options | States | Notes |
|---|---|---|---|
| **[Form](form.md)** | `layout`: vertical · horizontal · inline; `requiredMark`: required · optional · hidden; `labelSpan`; `disabled`; `readOnly`; `validateOn`: blur · change · submit; `errorSummary`; `scrollToFirstError`; `initialValues`, `onFinish` (Flutter `onSubmit`) | submitting, summary shown | `useForm()` ↔ `ThFormController`. Submit: `type="submit"` ↔ `controller.submit()`. `th-form`. |
| **[FormField](form.md#formfield)** | `name`, `label`, `hint`, `extra`, `tooltip`, `required`, `rules`, `dependencies`, `error`, `messages`: control · field | error, validating, disabled, read-only | Web injects props into one input (or a render function); Flutter `builder: (context, field)` or `child:` (layout only). |
| **Validation** | `Rule` ↔ `ThRule`: `required` (`whitespace`), `type`: email · url · number · integer, `min`, `max`, `pattern`, `validate` (Flutter `validator`, sync or async), `message` | — | Vietnamese messages from the strings table (`form*`). Same rule table tested on both sides. |
| **[FormList](form.md#formlist)** | `name`, `label`, `min`, `max`, `rules`, `newItem`, `addLabel`, `reorderable`, `rowLabel`; controlled `keys` + `onAdd` / `onRemove` / `onMove` | add, remove, move up / down | Flutter `rowBuilder`. Focus follows the row; changes announced. |
| **Dependencies** | `dependencies` (re-check); `useWatch(name)` ↔ `ThFormWatch` (show / change) | — | A field that leaves the page stops counting. |

## Not in this repo

Domain components (gradebook, roll call, attendance, checkout, lesson blocks)
stay in their app. A component moves here when a second app needs it — open an
issue first.
