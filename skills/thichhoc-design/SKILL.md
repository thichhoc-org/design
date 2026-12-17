---
name: thichhoc-design
description: The thichhoc design system (@thichhoc-org/* packages, Flutter thichhoc_ui). Use BEFORE writing anything a thichhoc user sees, in any repo, so it reuses what exists instead of being rebuilt — UI components or screens (React/Next.js or Flutter), CSS, colours, fonts, spacing, dark mode, the logo, favicons or app icons, company name/address/tax ID, transactional or marketing email (verify, OTP, password reset, receipt, invoice mail, newsletter), PDFs and print, worksheets, letters, certificates, slides, books, exams, Markdown/math rendering, social media images, OG images. Also use when asked "do we have a component/template for X".
---

# thichhoc design system

One look for every thichhoc surface lives in the private repo
**thichhoc-org/design** and ships as `@thichhoc-org/*` on GitHub Packages (all
packages at one version) plus the Dart package `thichhoc_ui`. Before you write
UI, styles, a logo, an email or a document by hand in an app, find the package
below and use it.

## What to reach for

| You need | Use | Read first |
|---|---|---|
| Colours (light + dark), type scale, space, radius, shadows, motion, breakpoints | `@thichhoc-org/tokens` (`tokens.css`, `theme.css` for Tailwind 4, JS/TS) | `README.md` |
| React components (button, form, dialog, table, toast, app shell… 80+) | `@thichhoc-org/ui` | `docs/components/<name>.md` |
| An app built on Ant Design 6 (antd): theme for `ConfigProvider`, light and dark | `@thichhoc-org/antd-theme` (`antdTheme({ scheme })`) | `docs/antd.md` |
| A plain HTML page, blog post or landing page without React | `@thichhoc-org/css` (`th-*` classes) | `README.md` "In a plain HTML page" |
| Flutter theme and widgets (same names as the React ones) | `thichhoc_ui` (git dependency, `ThTheme.light()/dark()`) | `docs/components/<name>.md` |
| Logo, lockup, favicon, iOS/Android icons, OG fallback card, fonts | `@thichhoc-org/brand` | `docs/brand.md` |
| Logo for a project, app or product without its own ("Đề thi \| [daisy] thichhoc.com") | `@thichhoc-org/brand/node` `projectLockupSvg`, CLI `thichhoc-brand lockup` | `docs/brand.md` "A project without its own logo" |
| Company facts (legal name, address, tax ID, phone, email) | `COMPANY` from `@thichhoc-org/brand` | `packages/brand/src/company.js` |
| Email: verify address, login code, password reset, welcome, security alert, invitation, receipt, payment failed, plan expiring, announcement; or an app's own mail from blocks | `@thichhoc-org/email` (`renderEmail`, `composeEmail`) | `docs/email.md` |
| Social images: feed post, story, reel/TikTok cover, OG image; lesson carousels with math, code or a chess board | `@thichhoc-org/social` (CLI `thichhoc-social`) | `docs/social.md` |
| Markdown + math (KaTeX) → safe HTML, Vietnamese typesetting | `@thichhoc-org/markdown` | `docs/print.md` |
| HTML or Markdown → PDF (page sizes, running heads, page numbers, bleed) | `@thichhoc-org/print` (CLI `thichhoc-print`) | `docs/print.md` |
| Exams: format, printed paper, answer sheet, key | `@thichhoc-org/exam` (CLI `thichhoc-exam`) | `docs/exam.md` |
| Exams on screen: practice, exam and review modes | `@thichhoc-org/exam-react` | `docs/exam.md` |
| Worksheets, handouts, letters (Nghị định 30), quotations, reports, certificates, Word templates | `@thichhoc-org/documents` (CLI `thichhoc-documents`) | `docs/publications/documents.md` |
| Slide decks → HTML, PDF, PNG; PowerPoint / Google Slides template | `@thichhoc-org/slides` (CLI `thichhoc-slides`) | `docs/publications/slides.md` |
| Books: print interior, cover spread, web reader | `@thichhoc-org/book` (CLI `thichhoc-book`) | `docs/publications/book.md` |

Paths in "Read first" are relative to the design repo. To read them:

1. A local checkout, usually `~/Projects/thichhoc-design`.
2. Otherwise GitHub: `gh api repos/thichhoc-org/design/contents/<path> -H "Accept: application/vnd.github.raw"`.
3. In an app that already installed the package: `node_modules/@thichhoc-org/<pkg>/`
   (`README.md`, `src/index.d.ts` — the types are the exact contract of the
   version the app uses).

## Rules in an app

- **No raw design values.** No hex colour, px size, font name or duration
  typed into app code: use the tokens (CSS variables, Tailwind classes such as
  `bg-paper text-ink text-h1 rounded-lg`, or the JS/Dart exports). If a value
  is missing, it is added to the design repo's `tokens.json`, not to the app.
- **Never draw, trace, recolour or re-export the logo by hand.** Take the files
  or functions from `@thichhoc-org/brand`.
- **A project without its own logo does not get a new one.** It uses the
  project lockup, "<project> | [daisy] thichhoc.com" (`thichhoc-brand lockup`).
- **Never copy a component's or template's source into the app.** Install the
  package. If it does not fit, extend it in the design repo or wrap it in the
  app.
- **Promote, don't predict.** Domain pieces (gradebook, roll call, checkout,
  class reminder mail…) stay in their app, built from the generic parts (e.g.
  `composeEmail` blocks, `ui` components). They move to the design repo when a
  second app needs them — say so to the user rather than duplicating.
- **Copy and locale.** User-facing text is Vietnamese and speaks to "bạn";
  dates show in Asia/Ho_Chi_Minh, money as `1.290.000 ₫`.
- When the design system has no fit for what is asked, tell the user what is
  missing before building it locally, so it can be considered for the design
  repo.

## Installing

```ini
# .npmrc next to package.json — NPM_TOKEN: a GitHub token with read:packages
@thichhoc-org:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NPM_TOKEN}
```

```bash
npm install @thichhoc-org/ui @thichhoc-org/tokens   # pin every @thichhoc-org/* package to the same version
```

Next.js (Tailwind 4) setup, plain HTML and Flutter setup are in the design
repo's `README.md` ("Quick start"). Next 16 has breaking changes: check its docs,
do not code from memory.
