/** Joins class names and drops empty values. No merging: a class passed in is appended, it does not replace one. */
export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}
