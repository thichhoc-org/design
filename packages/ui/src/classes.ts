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
 * Invisible hit area that pads a compact control (36) to the 44 minimum: 4 units (0.25 rem × 1) on each side.
 * The control must be `relative`.
 */
export const hitPad = "before:absolute before:-inset-1";

/** Label above a form control. */
export const fieldLabel = "text-label text-ink";

/** Hint under a form control. */
export const fieldHint = "text-small text-ink-faint";

/** Error under a form control. */
export const fieldError = "text-small text-danger";
