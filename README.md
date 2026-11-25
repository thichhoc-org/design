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
     ├── @thichhoc/css │                          ├── @thichhoc/social  └── thichhoc_ui
     │   plain HTML    │                          │   post/reel/story       theme + widgets
     │                 └── @thichhoc/ui           └── @thichhoc/brand
     │                     React components           daisy logo, icons
```

| Path | Package | What it is | Consumers |
|---|---|---|---|
| `packages/tokens` | `@thichhoc/tokens` | Colours (light + dark), type scale, space, radius, elevation, motion, breakpoints, artwork formats. Generates every other platform's tokens. | everything |
| `packages/ui` | `@thichhoc/ui` | React 19 components on Tailwind 4 + Base UI, with Storybook | Next.js apps |
| `packages/css` | `@thichhoc/css` | One stylesheet with base rules and `th-*` component classes, no build step | standalone HTML, blog posts, emails-in-browser |
| `packages/brand` | `@thichhoc/brand` | The daisy logo as code: SVG marks, lockups, favicons, iOS/Android icons, OG card | apps, sites, social |
| `packages/social` | `@thichhoc/social` | Templates for feed posts, stories, reels/TikTok, covers and OG images, rendered to PNG | marketing |
| `packages/markdown` | `@thichhoc/markdown` | Markdown + KaTeX → sanitised HTML with Vietnamese typesetting; pure, runs in the browser and Node | exam UIs, print |
| `packages/print` | `@thichhoc/print` | Paged documents → PDF with Chromium: page sizes, running heads, Trang x/y, bleed and crop marks, deterministic output; CLI `thichhoc-print` ([docs/print.md](docs/print.md)) | exams, books, documents, slides |
| `packages/exam` | `@thichhoc/exam` | The exam format (JSON Schema) and its print/static renderers: paper, answer sheet, key, solutions as PDF, the paper as static HTML; CLI `thichhoc-exam`; adapter from thichhoc-exam-web ([docs/exam.md](docs/exam.md)) | exam apps |
| `packages/exam-react` | `@thichhoc/exam-react` | The exam on screen: practice, exam and review modes over the exam format, on `@thichhoc/ui`; framework-free scoring and state in `/logic` ([docs/exam.md](docs/exam.md)) | Next.js exam apps |
| `packages/documents` | `@thichhoc/documents` | Worksheets, handouts, formula sheets, letters (brand and Nghị định 30), quotations, reports, certificates: Markdown + front matter → PDF; Word templates from tokens; CLI `thichhoc-documents` ([docs/publications/documents.md](docs/publications/documents.md)) | teachers, company staff |
| `packages/slides` | `@thichhoc/slides` | Markdown decks → HTML deck (presenter view), PDF, slide PNGs; PowerPoint / Google Slides template from the tokens ([docs/publications/slides.md](docs/publications/slides.md)) | lessons, webinars, pitches |
| `packages/book` | `@thichhoc/book` | Books: Markdown chapters + `book.yaml` → print-ready interior (contents, running heads, notes, answers, index with page numbers) and cover spread (spine from the page count, ISBN barcode, bleed and crop marks); web reader edition; CLI `thichhoc-book` ([docs/publications/book.md](docs/publications/book.md)) | reference books, workbooks |
| `flutter/thichhoc_ui` | `thichhoc_ui` (Dart) | Theme, bundled fonts and the same core widgets as `@thichhoc/ui` | Flutter apps |
| `docs/` | — | Principles, component specs shared by React and Flutter | humans and agents |

## Quick start

```bash
pnpm install
pnpm tokens          # regenerate every token output after editing tokens.json
pnpm check           # CI: fails if a generated file is out of date
pnpm test
```

### In a Next.js app (Tailwind 4)

```css
/* app/globals.css */
@import "tailwindcss";
@import "@thichhoc/tokens/tokens.css";
@import "@thichhoc/tokens/theme.css";
@import "@thichhoc/ui/styles.css";
@source "../node_modules/@thichhoc/ui";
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
<link rel="stylesheet" href="…/@thichhoc/css/dist/thichhoc.css">
<button class="th-btn th-btn--primary">Bắt đầu</button>
```

### In a Flutter app

```yaml
dependencies:
  thichhoc_ui:
    git: { url: git@github.com:thichhoc-org/design.git, path: flutter/thichhoc_ui, ref: v0.1.0 }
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
