# QRCode

A QR code with the thichhoc daisy in the centre — for a class invitation, a
link on a printed handout, a login on another device. React `QRCode` ↔
Flutter `ThQRCode`. Both encode with error correction **H** and draw **the same
matrix** for the same text (uqr on the web; on Flutter the `qr` package's data
with uqr's mask choice, checked against shared fixtures).

## Anatomy

```
┌───────────────────────┐   light plate in BOTH schemes (scanners need dark on light):
│ ▛▀▜ ▖▗▝ ▘▚  ▛▀▜       │   modules light `ink`, ground light `paper-card`;
│ ▙▄▟ ▚▞ ┌───┐ ▙▄▟      │   a 4-module quiet zone; radius md; rule border
│  ▗▘▝▖  │ ✿ │ ▞▝▖      │   the daisy: @thichhoc-org/brand's rounded tile, unrecoloured
│ ▛▀▜ ▖▘ └───┘ ▝▚▘      │
│ ▙▄▟ ▝▖▗▘ ▘▚▝▖ ▗▘      │
└───────────────────────┘
```

**The daisy.** Never drawn here: `scripts/qr-logo.mjs` writes
`roundedSvg()` from `@thichhoc-org/brand` into `src/qr-logo.g.ts` and
`flutter/thichhoc_ui/assets/brand/qr_logo.svg`. The modules under it are
cleared, a square of `k` modules in the middle, with
`k = 2·round((n·0.24 − 1)/2) + 1` for an `n`-module code (odd, so it centres);
the tile is drawn `k − 1` modules wide, half a module of ground around it.
That clears **at most 8 % of the modules** (7.8 % at version 2, about 6 % from
version 3 up), far inside what ECC H restores (up to 30 % of the codewords). `qr-code.test.tsx` renders each fixture with the
daisy and decodes it (jsQR) to prove it still scans.

## API

```tsx
<QRCode value="https://thichhoc.com/lop/7a" />
<Button onClick={() => downloadQrCode("https://thichhoc.com/lop/7a", { format: "png" })}>Tải PNG</Button>
```

```dart
ThQRCode(value: 'https://thichhoc.com/lop/7a');
final png = await ThQRCode.png('https://thichhoc.com/lop/7a', size: 1024);  // Uint8List, the app saves it
final svg = await ThQRCode.svg('https://thichhoc.com/lop/7a');                // String (the logo is read from the asset bundle)
```

| Prop | Type | Default | Notes |
|---|---|---|---|
| `value` | string | — | The text encoded (UTF-8, byte mode). |
| `size` | px | 160 (40 units) | Side of the plate. |
| `logo` | boolean | `true` | `false` keeps every module (a code under ~96 px, or when the mark is printed beside it). |
| `status` | `active` · `loading` · `expired` | `active` | loading: a veil and a spinner; expired: a veil, "Mã QR đã hết hạn" and, with `onRefresh`, a "Làm mới" button. |
| `onRefresh` | () => void | — | |
| `label` | string | locale "Mã QR: {value}" | Accessible name (`role="img"` / Semantics image). |

Helpers, the same drawing as the component: React `qrMatrix(value)`,
`qrCodeSvg(value, { logo, title })` (a standalone SVG string), `qrCodePng(value,
{ size, logo }) → Promise<Blob>`, `downloadQrCode(value, { format: "png" | "svg",
size, logo, filename })` (default `ma-qr.png` / `.svg`, PNG 1024 px). Flutter
`ThQRCode.matrix(value)`, `ThQRCode.svg(value, logo:)` (a Future), `ThQRCode.png(value,
size:, logo:)` — saving or sharing the bytes is the app's job.

## Accessibility

- An image named by `label`. The encoded text should also be on the page (a
  link or a short code to type) for people who cannot scan.
- The refresh button is a 44 target; the expired message is text.

## Tokens used

`ink`, `paper-card` (light scheme, in both schemes), `rule`; `space-unit`,
`control-sm`; `text-small`; `radius-md`.
