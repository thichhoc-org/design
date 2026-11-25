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
| `font` | The brand guide: Bricolage Grotesque (display), Be Vietnam Pro (body); JetBrains Mono for code |
| `text`, `radius` | The sizes the company site already uses, made into a named scale |
| `size.control-*`, `hit` | thichhoc-class `metrics.json` (44 px minimum touch target) |
| `format` | Current platform specs for OG, feed posts, stories, reels/TikTok, covers |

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

## Distribution (open — see the Distribution issue)

The consumer apps install with npm and build on Firebase App Hosting, so
installing from a private source needs a token at build time. Options are
tracked in the Distribution issue; until it is decided, packages are consumed
from a git tag.
