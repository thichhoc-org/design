# Carousel

A row of slides shown one at a time — banners, photos of a class event, a
course's highlights — that people swipe through. React `Carousel` (CSS scroll
snap, so touch swiping is the browser's own) ↔ Flutter `ThCarousel` (`PageView`).

## Anatomy

```
┌──────────────────────────────────────┐
│(‹)          slide 2 of 4          (›)│   slides fill the width; arrows: IconButton sm
│                                      │   secondary, inside the edge, centred vertically
└──────────────────────────────────────┘
        (⏸)   ●  ━━  ●  ●                  pause button, then the dots (8 drawn, 44 targets;
                                           the current one a 24-wide accent pill)
```

Dots and the pause button sit **under** the slides, never on the picture, so
their contrast does not depend on the image.

## API

```tsx
<Carousel label="Hoạt động của lớp" autoplay aspectRatio={16 / 9}>
  <img src="…" alt="Lớp 7A đi dã ngoại" />
  <img src="…" alt="Hội thi Toán" />
</Carousel>
```

```dart
ThCarousel(label: 'Hoạt động của lớp', autoplay: true, aspectRatio: 16 / 9, children: [...]);
```

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | slides | — | One child per slide. |
| `label` | string | locale "Trình chiếu" | Names the carousel region. |
| `aspectRatio` | number | — (React: the slides' height) · Flutter `16 / 9` | Height of the track. |
| `autoplay` | boolean | `false` | Advances every `interval`. |
| `interval` | ms (Flutter `Duration`) | 5000 (`CAROUSEL_INTERVAL` / `ThCarousel.defaultInterval`) | |
| `loop` | boolean | `autoplay` | Next on the last slide goes to the first. |
| `dots` | boolean | `true` | |
| `arrows` | boolean | `true` | Hidden on the first/last slide unless `loop`. |
| `index` / `defaultIndex` / `onIndexChange` | number | 0 | Flutter: `index`, `onChanged`. |

## Behaviour

- **Swipe** (touch, trackpad), **arrows**, **dots**, and the keyboard: with
  focus inside, ← / → move one slide, Home / End jump.
- **Autoplay pauses** while the pointer is over the carousel, while focus is
  inside it, after the pause button, and **never starts on its own under
  reduced motion** (OS setting or `ThemeProvider reducedMotion="reduce"` /
  `ThTheme(reduceMotion:)`): it starts paused, and only the play button starts
  it. The pause / play button (WCAG 2.2.2) shows whenever `autoplay` is on.
- Slides move with `duration-slow`, `ease-standard`; under reduced motion they
  change without sliding.

## Accessibility

- A region with `aria-roledescription="carousel"` ("Trình chiếu") named by
  `label`; each slide is a group, "Trang chiếu", named "2 trên 4". Slides out of
  view are `inert`, so Tab never lands on a hidden link.
- While autoplaying the slide region is `aria-live="off"`; when paused or moved
  by hand it is `polite`, so the new slide is announced.
- Dots are buttons "Đến trang 3" with `aria-current` on the current one.

## Tokens used

`accent`, `rule-strong`, `paper-card`; `space-unit`, `hit`, `control-sm`,
`icon-sm`; `radius-pill`, `radius-lg`; `duration-slow`, `duration-fast`,
`ease-standard`.
