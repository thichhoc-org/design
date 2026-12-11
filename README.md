# thichhoc design system

One look for every thichhoc surface: the Next.js apps, the Flutter apps,
standalone HTML pages (blog posts, landing pages) and the artwork published on
TikTok, Instagram and Facebook.

The palette, the type and the logo come from the brand guide at
[thichhoc.com/branding](https://thichhoc.com/branding). This repo turns that guide
into code every app can install, so no app has to copy a hex value by hand.

## Layers

```
                      packages/tokens/src/tokens.json   ← the ONE source
                                   │  pnpm tokens
     ┌─────────────────┬───────────┼──────────────┬─────────────────────┐
     ▼                 ▼           ▼              ▼                     ▼
 tokens.css        theme.css   index.js/.d.ts  tokens.json        tokens.g.dart
 (CSS vars)       (Tailwind 4)   (JS/TS)      (renderers)          (Flutter)
     │                 │                          │                     │
     ├── @thichhoc-org/css │                          ├── @thichhoc-org/social  └── thichhoc_ui
     │   plain HTML    │                          │   post/reel/story       theme + widgets
     │                 └── @thichhoc-org/ui           └── @thichhoc-org/brand
     │                     React components           daisy logo, icons
```

| Path | Package | What it is | Consumers |
|---|---|---|---|
| `packages/tokens` | `@thichhoc-org/tokens` | Colours (light + dark), type scale, space, radius, elevation, motion, breakpoints, artwork formats. Generates every other platform's tokens. | everything |
| `packages/ui` | `@thichhoc-org/ui` | React 19 components on Tailwind 4 + Base UI, with Storybook | Next.js apps |
| `packages/antd-theme` | `@thichhoc-org/antd-theme` | `<ConfigProvider>` themes (light, dark, compact) for apps built on Ant Design 6, generated from the tokens ([docs/antd.md](docs/antd.md)) | Next.js apps on antd |
| `packages/css` | `@thichhoc-org/css` | One stylesheet with base rules and `th-*` component classes, no build step | standalone HTML, blog posts, emails-in-browser |
| `packages/brand` | `@thichhoc-org/brand` | The daisy logo as code: SVG marks, lockups, favicons, iOS/Android icons, OG card, email lockups; the project lockup "<project> \| [daisy] thichhoc.com" (CLI `thichhoc-brand`); the registered company facts (`COMPANY`) | apps, sites, social, documents, email |
| `packages/social` | `@thichhoc-org/social` | Templates for feed posts, stories, reels/TikTok, covers and OG images, rendered to PNG | marketing |
| `packages/email` | `@thichhoc-org/email` | Account, security, payment and announcement emails, plus blocks for an app's own mail: HTML that holds up in Gmail, Outlook and Apple Mail (light and dark) and the plain-text part, from pure functions ([docs/email.md](docs/email.md)) | app backends |
| `packages/markdown` | `@thichhoc-org/markdown` | Markdown + KaTeX → sanitised HTML with Vietnamese typesetting; pure, runs in the browser and Node | exam UIs, print |
| `packages/print` | `@thichhoc-org/print` | Paged documents → PDF with Chromium: page sizes, running heads, Trang x/y, bleed and crop marks, deterministic output; CLI `thichhoc-print` ([docs/print.md](docs/print.md)) | exams, books, documents, slides |
| `packages/exam` | `@thichhoc-org/exam` | The exam format (JSON Schema) and its print/static renderers: paper, answer sheet, key, solutions as PDF, the paper as static HTML; CLI `thichhoc-exam`; adapter from thichhoc-exam-web ([docs/exam.md](docs/exam.md)) | exam apps |
| `packages/exam-react` | `@thichhoc-org/exam-react` | The exam on screen: practice, exam and review modes over the exam format, on `@thichhoc-org/ui`; framework-free scoring and state in `/logic` ([docs/exam.md](docs/exam.md)) | Next.js exam apps |
| `packages/documents` | `@thichhoc-org/documents` | Worksheets, handouts, formula sheets, letters (brand and Nghị định 30), quotations, reports, certificates: Markdown + front matter → PDF; Word templates from tokens; CLI `thichhoc-documents` ([docs/publications/documents.md](docs/publications/documents.md)) | teachers, company staff |
| `packages/slides` | `@thichhoc-org/slides` | Markdown decks → HTML deck (presenter view), PDF, slide PNGs; PowerPoint / Google Slides template from the tokens ([docs/publications/slides.md](docs/publications/slides.md)) | lessons, webinars, pitches |
| `packages/book` | `@thichhoc-org/book` | Books: Markdown chapters + `book.yaml` → print-ready interior (contents, running heads, notes, answers, index with page numbers) and cover spread (spine from the page count, ISBN barcode, bleed and crop marks); web reader edition; CLI `thichhoc-book` ([docs/publications/book.md](docs/publications/book.md)) | reference books, workbooks |
| `flutter/thichhoc_ui` | `thichhoc_ui` (Dart) | Theme, bundled fonts and the same core widgets as `@thichhoc-org/ui` | Flutter apps |
| `docs/` | — | Principles, component specs shared by React and Flutter | humans and agents |
| `skills/thichhoc-design` | — | Agent skill: tells an agent working in any app which package to use before it builds UI, email, a logo or a document by hand. Install: `ln -s "$PWD/skills/thichhoc-design" ~/.claude/skills/thichhoc-design` | agents in app repos |

## Quick start

```bash
pnpm install
pnpm tokens          # regenerate every token output after editing tokens.json
pnpm check           # CI: fails if a generated file is out of date
pnpm test
```

### Installing (internal: GitHub Packages)

Packages are private to the org, published to GitHub Packages as
`@thichhoc-org/*`, all at one version (see docs/architecture.md
"Distribution"). In the app, next to `package.json`:

```ini
# .npmrc — NPM_TOKEN: a GitHub token with read:packages (App Hosting: a build secret)
@thichhoc-org:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NPM_TOKEN}
```

```bash
npm install @thichhoc-org/ui @thichhoc-org/tokens
```

Releasing: `node scripts/version.mjs set X.Y.Z`, commit, merge, then push an
annotated tag `vX.Y.Z` — `.github/workflows/publish.yml` publishes everything.

### In a Next.js app (Tailwind 4)

```css
/* app/globals.css */
@import "tailwindcss";
@import "@thichhoc-org/tokens/tokens.css";
@import "@thichhoc-org/tokens/theme.css";
@import "@thichhoc-org/ui/styles.css";
@source "../node_modules/@thichhoc-org/ui";
```

```tsx
// app/layout.tsx — font variables go on <html>, named --font-<role>-face
const display = Bricolage_Grotesque({ subsets: ["latin", "vietnamese"], variable: "--font-display-face" });
const body = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600"], variable: "--font-body-face" });
<html lang="vi" className={`${display.variable} ${body.variable}`}>
```

Then `bg-paper text-ink font-display text-h1 rounded-lg shadow-1 max-w-page` all work.

### In a plain HTML page

```html
<!-- copied from @thichhoc-org/css/dist/ by the page's build (no public CDN: the packages are private) -->
<link rel="stylesheet" href="/css/thichhoc.min.css">
<!-- only on pages that use tables, navigation, feedback or extended data entry -->
<link rel="stylesheet" href="/css/thichhoc-extra.min.css">
<button class="th-btn th-btn--primary">Bắt đầu</button>
```

### In a Flutter app

```yaml
dependencies:
  thichhoc_ui:
    git: { url: git@github.com:thichhoc-org/design.git, path: flutter/thichhoc_ui, ref: v0.3.0 }
```

```dart
MaterialApp(theme: ThTheme.light(), darkTheme: ThTheme.dark());
```

## Rules

- **Tokens first.** A component never contains a raw colour, size or duration.
  If the value you need is missing, add it to `tokens.json` with a `why`.
- **Generated files are never edited by hand** (`packages/tokens/dist/`,
  `flutter/thichhoc_ui/lib/src/tokens.g.dart`). CI fails on drift.
- **Every colour pair is checked for WCAG AA** at build time (`contrast.pairs`).
- **One spec, two implementations.** A component exists in React and Flutter
  with the same name, variants and states, described in `docs/components/`.
- **Promote, don't predict.** A component enters this repo when a second app
  needs it. Domain components (gradebook, roll call…) stay in their app.
- **English only** in code, comments, docs and commits. Product copy shown to
  users is Vietnamese.

See [docs/architecture.md](docs/architecture.md) for the decisions behind this.
