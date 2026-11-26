/*
 * Class strings shared by several components, so every control has the same
 * focus ring, motion and hit area.
 */

/**
 * The focus ring, from the `focus` tokens — the same ring @thichhoc-org/css and Flutter draw: a 2 px ink ring right against
 * the control (the outline; it carries WCAG 1.4.11's 3:1 on every surface and survives forced-colours mode), then the
 * 3 px pollen halo outside it (a ring box-shadow, which composes with the control's own shadow).
 * `:focus-visible`: keyboard focus for buttons and the like; a text input matches on any focus, mouse included.
 */
const ringInner =
  "outline-none focus-visible:outline-solid focus-visible:outline-(length:--focus-inner-width) focus-visible:outline-focus-inner";
export const focusRing = `${ringInner} focus-visible:outline-offset-(--focus-offset) focus-visible:ring-(length:--focus-spread) focus-visible:ring-focus-halo`;

/**
 * The same ring drawn inside the control's edge, for one whose neighbours or scroller would clip an outer ring (list
 * rows, tabs): the ink ring on the edge, the pollen halo just inside it.
 */
export const focusRingInset = `${ringInner} focus-visible:-outline-offset-(--focus-inner-width) focus-visible:inset-ring-(length:--focus-inset-spread) focus-visible:inset-ring-focus-halo`;

/** Same ring for a control whose visible box is an inner element (the ring follows `:focus-visible` inside). */
export const focusRingWithin =
  "has-focus-visible:outline-solid has-focus-visible:outline-(length:--focus-inner-width) has-focus-visible:outline-focus-inner has-focus-visible:outline-offset-(--focus-offset) has-focus-visible:ring-(length:--focus-spread) has-focus-visible:ring-focus-halo";

/** Disabled controls fade to 45 %, as in @thichhoc-org/css and Flutter. */
export const disabledOpacity = "opacity-45";

/** Colour and shadow transitions for hover / press, on the fast motion token. */
export const transitionColors =
  "transition-[color,background-color,border-color,box-shadow,opacity] duration-(--duration-fast) ease-standard";

/**
 * Invisible hit area that pads a square control drawn under 44 (control-sm, any density) to the `hit` minimum on
 * every side. The control must be `relative`.
 */
export const hitPad = "before:absolute before:inset-[calc((100%_-_var(--hit))/2)]";

/**
 * The same, vertically only, for controls whose width is already a target (buttons, segments). Zero for a control at
 * least `hit` tall, so it can sit on every size: compact density shrinks md too.
 */
export const hitPadY = "before:absolute before:inset-x-0 before:inset-y-[calc((100%_-_var(--hit))/2)]";

/** Label above a form control. */
export const fieldLabel = "text-label text-ink";

/** Hint under a form control. */
export const fieldHint = "text-small text-ink-faint";

/** Error under a form control. */
export const fieldError = "text-small text-danger";
