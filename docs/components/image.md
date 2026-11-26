# Image

A picture with a placeholder while it loads, a fallback when it fails, and an
optional viewer with zoom and rotate; `ImageGallery` shows several and lets the
viewer step through them. React `Image` / `ImageGallery` / `ImagePreview` ↔
Flutter `ThImage` / `ThImageGallery` / `ThImagePreview.show`.

## Anatomy

```
┌────────────────────┐   radius md, paper-shade ground
│                    │   loading: the ground shimmers (Skeleton block), or a low-res
│      picture       │            `placeholder` image blurred under it
│                ⤢   │   preview: the whole image is a button; an expand badge shows on
└────────────────────┘            hover / focus
```

Error: the ground with an "image off" icon and "Không tải được ảnh" in
`small`, `ink-soft` (or the `fallback` image instead).

Viewer (full screen): the image fitted on a 90 % scrim; top-end close button;
toolbar at the bottom — zoom out, zoom in, rotate left, rotate right, reset —
IconButtons secondary; in a gallery, ‹ › at the sides and "Ảnh 2 trên 5".

## API

```tsx
<Image src="/lop-7a.jpg" alt="Lớp 7A đi dã ngoại" ratio={4 / 3} preview />
<ImageGallery images={[{ src: "/a.jpg", alt: "…" }, { src: "/b.jpg", alt: "…" }]} />
```

```dart
ThImage(image: NetworkImage(url), alt: 'Lớp 7A đi dã ngoại', aspectRatio: 4 / 3, preview: true);
ThImageGallery(images: [ThImageItem(image: a, alt: '…'), ThImageItem(image: b, alt: '…')]);
```

| Prop | Type | Default | Notes |
|---|---|---|---|
| `src` (Flutter `image`) | string · `ImageProvider` | — | |
| `alt` | string | — | Required. `""` marks a decorative image (not with `preview`). |
| `width` / `height` | number | — | |
| `ratio` (Flutter `aspectRatio`) | number | — | Reserves the box before the image arrives (no layout shift). |
| `fit` | `cover` · `contain` | `cover` | |
| `placeholder` | `true` (shimmer) · a low-res src · `false` | `true` | Flutter: `shimmer` (bool, `true`) and `placeholder` (a low-res `ImageProvider`). |
| `fallback` | src · `ImageProvider` | — | Shown on error; without it the error box. |
| `preview` | boolean | `false` | Opens the viewer on click / tap / Enter. |
| ImageGallery `images` | `{ src, alt }[]` (Flutter `ThImageItem(image, alt)`) | — | A wrapping grid of square thumbnails (min 24 units = 96), each opens the viewer at itself. |
| ImagePreview | `images`, `index`, `open` / `onOpenChange`, `onIndexChange` | — | The viewer on its own (Flutter `ThImagePreview.show(context, images:, index:)`). |

## Viewer behaviour

- Zoom steps ×1.5 between 1 and 4; the wheel (web) and pinch (Flutter,
  trackpads) zoom too; drag pans a zoomed image.
- Rotate turns 90° (Flutter re-fits the turned picture without animating the turn). Reset returns to fit, unrotated. Zoom out is disabled at 1×, zoom in at 4×, reset when nothing changed.
- Keyboard: + / − zoom, R rotates right, 0 resets, ← / → previous / next in a
  gallery, Esc closes.
- Transforms animate with `duration-base`, `ease-standard`; instantly under
  reduced motion.

## Accessibility

- The image keeps its `alt`. With `preview` it is a button named
  "Xem ảnh lớn: {alt}".
- The viewer is a modal dialog named by the image's alt; every tool is an
  IconButton with a name and a 44 target. Focus returns to the image.
- The error state is text, not only an icon.

## Tokens used

`paper-shade`, `paper-card`, `ink-soft`, `scrim`, `rule`; `space-unit`,
`space-gutter`, `icon`, `icon-lg`, `hit`; `text-small`; `radius-md`;
`duration-base`, `duration-slow`, `ease-standard`.
