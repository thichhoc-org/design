import { useCallback, useState } from "react";

/**
 * A value that is either controlled (`value` given) or kept here (from `initial`), with one setter that also reports
 * the change. Used by Tour, Carousel and ImagePreview (#34).
 */
export function useControllable<T>(value: T | undefined, initial: T, onChange?: (next: T) => void): [T, (next: T) => void] {
  const [inner, setInner] = useState(initial);
  const current = value === undefined ? inner : value;
  const set = useCallback(
    (next: T) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set];
}
