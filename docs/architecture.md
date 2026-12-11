# Architecture and decisions

## Why a separate repo

thichhoc ships several apps from separate repos (thichhoc-v2, thichhoc-class,
catalog, payment, short-link, company…). Before this repo each kept its own
palette, and they had drifted: three different teals and one blue accent for
the same brand. A design system inside one app's repo cannot be installed by the
others, so it lives here and is consumed as versioned packages.

## Where the values come from

| Token group | Source |
|---|---|
| `brand` | The daisy logo (thichhoc-v2 `web/src/lib/brand.ts`) |
| `color.light` | The "Màu giao diện" palette of thichhoc.com/branding (thichhoc-v2 `web/src/styles/tokens.css`), with four values deepened slightly so every pair in `contrast.pairs` passes AA |
| `color.dark` | Derived from light for this repo; same hue family, AA-checked |
| `color.level-1` … `level-7` (+ `-soft`) | Difficulty ladder for exams and exercises: the order of the Codeforces rating colours (grey, green, cyan, blue, violet, orange, red), each darkened until it passes AA as text on its tint and on cards. Step 3 reuses the accent values so the brand teal sits on the ladder. It is a rank, not a status: green and red here do not mean correct or error, so always pair the colour with the step number or a meter |
| `font` | The brand guide: Bricolage Grotesque (display), Be Vietnam Pro (body); JetBrains Mono for code |
| `text`, `radius` | The sizes the company site already uses, made into a named scale |
| `size.control-*`, `hit` | thichhoc-class `metrics.json` (44 px minimum touch target) |
| `format` | Current platform specs for OG, feed posts, stories, reels/TikTok, covers |
| `page`, `print`, `print-text` | ISO paper sizes, the Vietnamese 17 × 24 cm book size, the 13.333 × 7.5 in slide; exam margins from docs/exam.md; printers' 3 mm bleed; the screen type scale compressed to pt (see docs/print.md) |

**Not included:** the lesson reader palette (warm paper `#f5f1e8`, Fraunces /
Spectral). It belongs to the lesson content contract in thichhoc-v2
`schema/tokens/tokens.json` and stays there; the brand guide says so explicitly.
A later `reader` theme may move here once a second surface needs it.

## Dark mode is opt-in

Light is the default. `data-theme="dark"` forces dark, `data-theme="auto"`
follows the OS. An app that was never checked in dark therefore does not flip
when the phone does. Flutter apps pass `ThTheme.dark()` as `darkTheme` only
once they are ready.

## Web: Tailwind 4 bridge

Raw tokens use names outside Tailwind's theme namespaces (`--face-*`, `--t-*`,
`--r-*`, `--elev-*`, plain colour names) and `theme.css` maps them in with
`@theme inline`. That keeps `--font-display: var(--face-display)` from ever
referring to itself, and lets the plain-HTML stylesheet reuse the same
variables without Tailwind.

Sizes are emitted in `rem` (16 px = 1 rem) so the user's browser text size
still applies.

## Ant Design: a theme, not a second component library

Apps that would rather build on Ant Design 6 than on `@thichhoc-org/ui` (admin
screens heavy on tables, forms, trees and uploads) get
`@thichhoc-org/antd-theme`. It is generated from `tokens.json` like every
other output and holds no design value of its own.

- **Literal values, not CSS variables.** antd derives hover, active and tint
  shades with colour maths, which a `var()` cannot feed. The theme writes the
  token values out per scheme, as `tokens.g.dart` does, and so never touches
  the app's own CSS variables.
- **Pinned after antd's algorithms.** antd's dark algorithm recomputes seed
  colours for a dark page; the token dark colours are already tuned, so a
  last algorithm step puts them back. The step is built once per theme: antd
  caches a theme by its functions.
- **Tested against antd, not only the tokens.** The tests fail when antd
  renames a token the theme sets, when antd's final tokens drift from the
  thichhoc values, or when text antd draws falls below AA.

Semi Design was tried first and set aside: its components bake the theme in
through SCSS at build time, which needs a webpack plugin (Next 16 builds with
Turbopack) or a prebuilt copy of every Semi stylesheet, and its theme
variables clash with the app's.

## Flutter

`tokens.g.dart` imports only `package:flutter/widgets.dart`, so it holds values
and no Material opinion. `lib/src/theme.dart` (hand-written, `material_ui`)
assembles `ThemeData` and registers the colours as a `ThemeExtension`. Fonts are
bundled in the package so a render never depends on a network fetch.

## Components: one spec, two implementations

React and Flutter cannot share component code. They share a spec in
`docs/components/<name>.md`: anatomy, variants, sizes, states, accessibility,
and the tokens used. Both implementations link to it, and a change to one side
updates the spec and the other side in the same PR.

The starting set is ported from thichhoc-class (`packages/ui` and
`apps/mobile/lib/ui`), restyled onto these tokens. Domain components stay in
their app; a component moves here when a second app needs it.

## Print: native Chromium paged media, not Paged.js

Exams, books, documents and slides become PDF through `@thichhoc-org/print`:
HTML + CSS paged media printed by Playwright's Chromium, then finished with
pdf-lib (metadata, no timestamps, bleed and crop marks). Markdown and TeX are
rendered before printing by `@thichhoc-org/markdown`, which the browser UIs use
too.

**Decision: Chromium's own paged media, no Paged.js polyfill.** Chromium (159
with Playwright 1.65) supports what the publications need: `@page` sizes and
margins, the 16 margin boxes with `counter(page)` / `counter(pages)` (since
Chrome 131), `:first` / `:left` / `:right`, named pages with their own size,
`break-before/after/inside` including `avoid` (LayoutNG fragmentation),
`orphans` / `widows`, repeated table headers, tagged PDF and an outline. It
prints a page in a few hundred milliseconds with no script in the page, so the
output is deterministic and the page needs no JavaScript at all.

Paged.js would add footnotes (`float: footnote`), page numbers of other
elements (`target-counter()` for cross-references and a TOC), and running
heads taken from the content (`string-set`). It costs a client-side script
that re-lays out the whole document (slow on a 300-page book, fragile with
KaTeX), and its own pagination bugs — for features no current publication
needs:
- exams: one running footer, Trang x/y, keep a question whole — native;
- documents and slides: native;
- books: a TOC, index and "xem trang 12" with page numbers, and running
  heads that follow the content, are done in two passes without Paged.js
  (print once with `locate`, read each element's page back from the PDF's
  named destinations, fill the numbers in and set per-page margin text with
  `pageText`, print again — `printSettled`; fixed-width numbers keep the
  layout stable). Notes go at the end of the chapter.

Revisit if a book needs real footnotes at the foot of the page. The engine's
API (`print(source, options)` → PDF) would not change.

## Forms

**Decision: our own form state on both platforms**, a small store per form
(`packages/ui/src/form-store.ts` ↔ `ThFormController`) with the same rules,
messages and behaviour on web and Flutter. The visual parts (`Form`,
`FormField`, `FormList` ↔ `Th…`) do not depend on it: a Form given no state
only lays out, so react-hook-form or Flutter's own `Form` / `FormField` can
drive them instead (story *Form/WithReactHookForm*, the gallery's "Với Form
của Flutter").

Why not react-hook-form on the web: it would be a runtime dependency of
every app (and a peer to keep in step), yet what the issue asks for sits on
top of it anyway — Vietnamese messages from our strings table, the error
summary with links, scroll-to-first-error, FormList that keeps errors with
their rows — and its `register` model (uncontrolled DOM inputs) does not fit
Base UI controls, which need `Controller` wrappers. Its performance edge
(no re-render per keystroke) we get by reading the store per field with
`useSyncExternalStore`: typing in one field re-renders that field only.

Why not Flutter's `Form` / `FormField` as the engine: its validators are
sync only, it has no blur trigger, no nested paths or list rows, and no
order of fields to summarise or scroll to; building those on it would mean
replacing most of it. Owning both lets one rule table (tested row for row in
`form.test.tsx` and `form_test.dart`) produce the same message on both
platforms.

Behaviour shared by both: validate on blur by default; once a field shows
an error, was left, or the form was submitted, it re-checks on every change;
async rules never run per keystroke and a stale answer loses to a newer one;
values of fields no longer on screen are left out of the submit.

Revisit if an app already standardised on react-hook-form needs our
summary or FormList: they take outside errors and controlled rows today.

## Email: tokens written out inline, one block list for both parts

**Decision: our own small renderer, not MJML or React Email.** Mail clients
need what MJML produces (tables, inline styles, Outlook conditionals), but the
templates here are a dozen blocks on one layout. A renderer of a few hundred
lines reads the tokens directly and emits the HTML and the plain-text part
from the same block list, so the two parts never disagree. It is a pure
function with no dependency beyond tokens and brand, so it runs anywhere an
app sends mail, Workers included. MJML would add a compiler and a second
template language. React Email would tie every sender to React.

Tokens reach mail as literal values (clients resolve neither CSS variables
nor `rem`). Colours keep their roles as classes, so `<style>` can repaint them
dark where a client allows it. See [docs/email.md](email.md).

Revisit if mail needs layouts beyond one column of blocks (multi-column
newsletters), where MJML's grid would start paying for itself.

## Distribution: private GitHub Packages, one version (decided in #7)

The design system is internal. npm packages are published to **GitHub
Packages** under the org scope **`@thichhoc-org/*`** (GitHub Packages only
accepts the owner's name as the scope, so `@thichhoc` would need a paid npm
org). They stay separate packages rather than one umbrella package: a Next.js
app installs `@thichhoc-org/ui` + `@thichhoc-org/tokens` only, while `social`,
`print`, `exam`, `book`, `documents` and `slides` are Node tooling that pulls
Playwright/Chromium and must never reach an app bundle.

- **One version for everything.** `scripts/version.mjs set X.Y.Z` writes it
  into every `package.json` and `pubspec.yaml`; an app pins one design-system
  version, never a mix.
- **Release = an annotated tag.** Merge to main, `git tag -a vX.Y.Z`, push the
  tag; `.github/workflows/publish.yml` checks the versions match the tag,
  runs the gates and `pnpm -r publish` (pnpm rewrites `workspace:` ranges to
  the real version).
- **Consuming on the web** needs an `.npmrc` with
  `@thichhoc-org:registry=https://npm.pkg.github.com` and
  `//npm.pkg.github.com/:_authToken=${NPM_TOKEN}`, where `NPM_TOKEN` is a
  token with `read:packages` (locally a personal token; on Firebase App
  Hosting a build secret; in GitHub Actions of a repo in the org,
  `GITHUB_TOKEN` once the package grants that repo access).
- **Static pages** (the blog on R2) cannot load the stylesheet from a public
  CDN: the page's build copies `@thichhoc-org/css/dist/*.min.css` next to the
  page.
- **Flutter** apps use a `git:` dependency on the same tag (`ref: vX.Y.Z`);
  CI of the app needs read access to this repo.
