/*
 * The count bubble and the dot that nav items (NavMenu, BottomNav) carry. Drawn aria-hidden; the item reads the same
 * news after its label with `badgeLabel()`. Spec: docs/components/nav-menu.md, bottom-nav.md.
 */
import { cn } from "./cn.js";
import { formatString, type Strings } from "./strings.js";

/** The news on a nav item: a count (0 = none) or a dot. */
export interface NavBadgeProps {
  /** A count bubble; above 99 it reads "99+". 0 shows nothing. */
  badge?: number;
  /** A small dot instead of a count: "something new". */
  dot?: boolean;
}

/** The visible text of a count bubble. */
export function badgeDigits(count: number): string {
  return count > 99 ? "99+" : String(count);
}

/** Text read after the item's label, or undefined when there is no news. */
export function badgeLabel(strings: Strings, { badge, dot }: NavBadgeProps): string | undefined {
  if (badge !== undefined && badge > 0) return formatString(strings.badgeCount, { count: badgeDigits(badge) });
  if (dot) return strings.badgeDot;
  return undefined;
}

/** The bubble or dot, decorative. Position it with `className`. */
export function NavBadge({ badge, dot, className }: NavBadgeProps & { className?: string }) {
  if (badge !== undefined && badge > 0) {
    return (
      <span
        aria-hidden
        className={cn(
          "inline-grid h-icon min-w-icon shrink-0 place-items-center rounded-pill bg-danger px-1 text-caption leading-none text-on-accent tabular-nums",
          className,
        )}
      >
        {badgeDigits(badge)}
      </span>
    );
  }
  if (dot) return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-pill bg-danger", className)} />;
  return null;
}
