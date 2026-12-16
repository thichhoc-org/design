# Brand — the daisy logo (`@thichhoc-org/brand`)

The rules below are the ones published at
[thichhoc.com/branding](https://thichhoc.com/branding), restated for code. The
package draws every form of the logo from **one** geometry and the `brand.*`
tokens, so nobody draws, traces or recolours the mark by hand.

## The logo

An eight-petal daisy on sage-teal. Reach for the **lockup** (mark beside the
wordmark) first; use the mark alone only where space is narrow (app icons,
favicons, avatars).

| Form | Function | Committed file | Use it for |
|---|---|---|---|
| Lockup, light | `lockupSvg()` | `assets/svg/lockup-light.svg`, `png/lockup-light.png` | The primary logo on paper or any light surface |
| Lockup, dark | `lockupSvg({ theme: "dark" })` | `assets/svg/lockup-dark.svg`, `png/lockup-dark.png` | Dark or teal surfaces — the tile would vanish there, so the bare daisy stands on the host colour |
| Lockup, short | `lockupSvg({ domain: false })` | `assets/svg/lockup-short-*.svg` | Only where "thichhoc.com" cannot fit. The brand's one name is thichhoc.com |
| Project lockup | `projectLockupSvg({ project })` | none: made per project (`thichhoc-brand lockup`) | A project without a logo of its own: "Đề thi \| [daisy] thichhoc.com". See below |
| Rounded tile | `roundedSvg(size)` | `assets/svg/rounded.svg` | Site header, favicon, PWA "any" icons — wherever nothing masks the icon for us |
| Square (full-bleed) | `squareSvg(size)` | `assets/svg/square.svg` | Where the OS rounds the icon itself: iOS, App Store, Play, PWA maskable |
| Adaptive foreground | `foregroundSvg(size)` | `assets/svg/foreground.svg` | Android adaptive-icon foreground; stays inside the 66/108 safe circle |
| Monochrome | `monochromeSvg(size, { color })` | `assets/svg/monochrome.svg` | Android 13 themed icon, one-ink print, embossing. Defaults to `currentColor` |
| Daisy | `daisySvg(size)` | `assets/svg/daisy.svg` | The bare mark on a transparent square, with room for its shadow |
| OG card | `ogCardSvg()` | `assets/svg/og-card.svg`, `web/og-card.png` | Fallback link preview (1200 × 630) for pages without their own |

The wordmark is **Bricolage Grotesque SemiBold, tracking −0.02 em**, in lower
case — the same setting as the site header. Proportions also follow the header:
the tile is 32, the gap 10, the type 21. In the files the wordmark is converted
to outlines, so it renders the same in a browser without the font, in an image
pipeline or in a print shop.

### A project without its own logo

A project, app, product line or publication that has no logo of its own
does **not** get a new one. It uses the **project lockup**: its name, a bar,
then the primary lockup unchanged.

```
Đề thi | [daisy] thichhoc.com
```

- The name is set like the wordmark (Bricolage Grotesque SemiBold, −0.02 em,
  outlined), at the same size and in the same colour, in the project's own
  capitalisation and with its Vietnamese marks ("Đề thi", not "DE THI").
- The bar is drawn, not typed: 2 × 20 at the 32 px tile, 12 either side.
- Always the full "thichhoc.com": the short wordmark never follows a project name.
- `height` is the tile's height, so a project lockup and a plain one at the
  same `height` have the same tile and type size. A name with stacked marks
  (Ấ, Ể) makes the drawing slightly taller rather than clipping them.
- Light and dark themes, clear space, minimum size and the don'ts are those
  of the lockup. The whole lockup is one logo: never set the name apart from
  it in another face or colour.
- When the project gets a logo of its own, it replaces this.

The name cannot be outlined in advance, so this form needs the font files:

```js
// Node (a server, a build script, a CLI): takes a plain string.
import { projectLockupSvg } from "@thichhoc-org/brand/node";
const svg = projectLockupSvg({ project: "Đề thi", theme: "light", height: 32, title: "Đề thi – thichhoc.com" });

// Browser or worker: outline the name at build time, ship the outlines.
import { outlineText } from "@thichhoc-org/brand/node"; // build step
import { projectLockupSvg } from "@thichhoc-org/brand"; // runtime, pure
projectLockupSvg({ project: outlinedName, height: 32 });
```

Or make the files once and commit them in the app:

```bash
npx thichhoc-brand lockup "Đề thi" --out public/brand              # 256 px PNGs
npx thichhoc-brand lockup "Đề thi" --out public/email --height 96  # email header (3 × 32 px)
# → lockup-de-thi-{light,dark}.{svg,png}
```

PNG output needs `@resvg/resvg-js` (an optional peer dependency).

### Clear space

Keep a margin of **X = half the width of the mark** free on every side of the
logo. No text, edge or other graphic inside it.

### Minimum size

Never below **24 px** (the tile's side) on screen. Smaller, the petals run into
each other. The favicon set (16/32/48) is the one exception, drawn for that job.

### Backgrounds

- Light lockup on paper, white or any light, quiet surface.
- Dark lockup on ink, teal or a dark photo area.
- The transparent forms (dark lockup, foreground, daisy) need contrast: never
  put white petals on a light background.
- On a busy photo, place the rounded tile or the light lockup on a calm area —
  do not draw your own box behind a transparent form.

### Don'ts

- Don't stretch, squeeze or distort the proportions.
- Don't change the mark's colours (no hue shifts, no gradients, no outlines).
- Don't rotate or tilt the logo.
- Don't add drop shadows, glows or other effects — the petal shadow is part of
  the mark and is already there.
- Don't put a transparent form on a background without contrast.
- Don't rebuild the wordmark in another font or re-type it as live text.

### Placement on social artwork

The logo goes **top-left**, inside the platform's safe zone (`format.*.safe`):
it is where the eye lands first and the one corner no app covers with buttons or
captions. On feed images keep it to **¼–⅓ of the width**, on vertical video at
most **half**. `@thichhoc-org/social` applies this — see [social.md](social.md).

## The daisy motif (not the logo)

`motifSvg(size, { color, strokeWidth })` draws the daisy as a one-colour
outline, from the same petal geometry. The brand guide's illustration rules ask
for exactly this: the daisy as a *restrained ornament*.

- Use it large, quiet and cropped by the canvas edge, in a tint one step from
  the background (e.g. `rule` on `paper`, `accent` on `leaf`).
- Never as a stand-in for the logo, never with the gold centre or the teal
  tile, never next to the logo at a similar size.
- **Not on social artwork.** There the background is the logo's own daisy,
  faded (see [social.md](social.md)), never this outline.

## Colour

All values come from `@thichhoc-org/tokens`; this table is a summary.

**Logo colours** (`brand.*`) — for drawing the mark and large decorative areas.
Not UI text colours.

| Token | Value | Role |
|---|---|---|
| `brand.teal` | `#4a7d7b` | Tile background — sage-teal |
| `brand.petal` | `#fbfbf8` | Petals |
| `brand.gold` | `#eaa41f` | Gold rim around the centre |
| `brand.shadow` | `#2f5b59` | Petal drop shadow |
| `brand.center-light` / `center` / `center-deep` | `#ffe14d` / `#f8cf28` / `#f2bf1c` | The centre's radial gradient |

**Interface colours** (`color.*`, light scheme shown) — paper `#f6f9f8`, ink
`#14302e`, accent `#2c6b66` (links, buttons; AA), pollen `#f2b705` (decoration
and the focus ring's outer halo only, **never text**; the ring's contrast comes
from the ink ring inside it). Everything is drawn from the logo: the teal
of the tile, the white of the petals, the yellow of the centre.

## Type

Two faces, one job each, both with full Vietnamese coverage (stacked marks
such as ệ, ở, ữ sit correctly): **Bricolage Grotesque** for headings and the
wordmark, **Be Vietnam Pro** for everything else; **JetBrains Mono** for code.
The font files (SIL OFL 1.1) are committed in `packages/brand/fonts/` with their
licences and checksums (`fonts.json`), downloaded unmodified from
[google/fonts](https://github.com/google/fonts). `@thichhoc-org/social` uses the same
files.

## Using the package

```js
import { lockupSvg, roundedSvg } from "@thichhoc-org/brand";

header.innerHTML = lockupSvg({ height: 32, title: "thichhoc" });
```

Every function is pure and returns a standalone `<svg>` string — no Node, no
DOM, no randomness — so it renders the same on the server and in the browser.
Ids inside each SVG carry a suffix hashed from the call's parameters, so several
marks can be inlined in one page; pass `idSuffix` (e.g. React's `useId()`) to
force a fresh set. `title` adds `role="img"` and an accessible name.

Static files are exported as `@thichhoc-org/brand/assets/<path>`:

```
assets/
  svg/        every form above as SVG
  png/        lockups (256 px high) and the 1024 rounded tile
  web/        favicon.ico (16/32/48), icon.svg, apple-touch-icon.png (180, opaque),
              icon-192/512.png, icon-512-maskable.png, og-card.png, manifest-icons.json
  ios/        AppIcon.appiconset (all 15 PNGs, opaque, + Contents.json)
  android/    res/mipmap-*/ic_launcher{,_foreground,_monochrome}.png,
              res/mipmap-anydpi-v26/ic_launcher.xml, res/values/ic_launcher_background.xml,
              play-store-512.png
```

## Changing the mark

```bash
pnpm --filter @thichhoc-org/brand generate   # rewrite src/outlines.g.js and assets/
pnpm check                               # CI: fails if anything is stale
```

`check` needs no renderer: SVG/XML/JSON outputs are compared byte for byte, and
rasters through `assets/stamp.json`, which records what each PNG was drawn from
and the hash of what was written. A changed mark without a regenerate, a
hand-edited PNG, or a stray file in `assets/` all fail.

### Where the geometry came from

thichhoc-v2 (`brand/daisy.mjs`, `web/src/lib/brand.ts`) and thichhoc-class
(`brand/daisy.mjs`) carried byte-identical copies of the daisy rebuilt from
`logo-master.svg`; this package replaces them. Kept as they were: the petal path,
the 0.76 squeeze, the rim and disc radii, the 0.8 tile fraction, the 0.58
foreground fraction, the 0.2237 corner ratio. Taken from thichhoc-class: the
monochrome form and the smaller daisy (0.66) for the PWA maskable icon, whose
safe zone is the inscribed 80 % circle. Changed: the petal shadow is now truly
proportional — the old code scaled its offsets by the mark's scale twice, so the
shadow vanished on small icons and was slightly heavy at 1024 px; at master size
the two agree. The lockup's wordmark moves from Georgia `<text>` to outlined
Bricolage Grotesque, matching the brand guide's display face.
