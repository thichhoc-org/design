/*
 * Class strings shared by several components, so every control has the same
 * focus ring, motion and hit area.
 */

/**
 * Keyboard focus: the daisy's pollen ring, 3 wide, offset 2 outside the control — the same ring @thichhoc/css draws.
 * Keyboard only (`:focus-visible`); a mouse click draws nothing. Pollen alone is under 3:1 on light paper; an ink inner
 * ring and `focus` tokens for every platform are tracked in issue #11.
 */
export const focusRing =
  "outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-pollen";

/** Same ring for a control whose visible box is an inner element (the ring follows `:focus-visible` inside). */
export const focusRingWithin =
  "has-focus-visible:outline-3 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-pollen";

/** Disabled controls fade to 45 %, as in @thichhoc/css and Flutter. */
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
