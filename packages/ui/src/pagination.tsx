"use client";

import { useId } from "react";

import { Button } from "./button.js";
import { focusRing, hitPad, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { DropdownMenu } from "./dropdown-menu.js";
import { IconButton } from "./icon-button.js";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "./icons.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

/** `pages`: numbered buttons (becomes `simple` below `sm`) · `simple`: "5 / 12" · `loadMore`: a "Tải thêm" button. */
export type PaginationVariant = "pages" | "simple" | "loadMore";

/** `sm`: control-sm buttons, still a 44 hit area. */
export type PaginationSize = "md" | "sm";

export interface PaginationProps {
  /** 1-based, controlled. */
  page: number;
  pageSize: number;
  /** Number of rows. */
  total: number;
  onPageChange?: (page: number) => void;
  /** Given → the page-size menu shows. Usually also resets `page` to 1. */
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
  variant?: PaginationVariant;
  size?: PaginationSize;
  /** Page buttons each side of the current one. */
  siblings?: number;
  /** "21–40 trên 230". */
  showTotal?: boolean;
  /** A "Đến trang" field; Enter goes. */
  showJumper?: boolean;
  /** `loadMore`: the button is busy. */
  loading?: boolean;
  disabled?: boolean;
  /** Name of the `<nav>`. Default: strings `pagination`. */
  label?: string;
  /** Layout only. */
  className?: string;
}

/** A page number, or a gap of hidden pages. */
export type PageItem = number | "ellipsis";

/**
 * The buttons of the `pages` variant: the first and last page always, `siblings` each side of `page`, and "…" for a
 * gap. Near either end the window widens instead, so the row always has the same number of slots (2 × siblings + 5)
 * and the buttons do not jump around while paging. Flutter: `ThPagination.pageItems`.
 */
export function pageItems(page: number, count: number, siblings = 1): PageItem[] {
  if (count <= 2 * siblings + 5) return Array.from({ length: count }, (_, i) => i + 1);
  let left = Math.max(2, page - siblings);
  let right = Math.min(count - 1, page + siblings);
  if (page - siblings <= 3) {
    left = 2;
    right = 3 + 2 * siblings;
  }
  if (page + siblings >= count - 2) {
    right = count - 1;
    left = count - 2 - 2 * siblings;
  }
  const items: PageItem[] = [1];
  if (left > 2) items.push("ellipsis");
  for (let i = left; i <= right; i++) items.push(i);
  if (right < count - 1) items.push("ellipsis");
  items.push(count);
  return items;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Moves through a long list one page at a time, or loads more of it. Controlled, so a table or list owns the state.
 * Spec: docs/components/pagination.md.
 */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
  variant = "pages",
  size = "md",
  siblings = 1,
  showTotal = false,
  showJumper = false,
  loading = false,
  disabled = false,
  label,
  className,
}: PaginationProps) {
  const strings = useStrings();
  const jumperId = useId();
  const count = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const current = clamp(page, 1, count);
  const off = disabled || !onPageChange;
  const go = (p: number) => {
    const next = clamp(p, 1, count);
    if (!off && next !== current) onPageChange?.(next);
  };

  if (variant === "loadMore") {
    const shown = Math.min(current * pageSize, total);
    return (
      <nav aria-label={label ?? strings.pagination} className={cn("flex flex-col items-center gap-3", className)}>
        <p className="text-small text-ink-soft" aria-live="polite">
          {formatString(strings.shown, { shown, total })}
        </p>
        {shown < total && (
          <Button variant="secondary" size={size} loading={loading} disabled={off} onClick={() => onPageChange?.(current + 1)}>
            {strings.loadMore}
          </Button>
        )}
      </nav>
    );
  }

  const sm = size === "sm";
  const arrow = (dir: -1 | 1) => (
    <IconButton
      size={sm ? "sm" : "md"}
      icon={dir < 0 ? <ChevronLeftIcon /> : <ChevronRightIcon />}
      label={dir < 0 ? strings.previousPage : strings.nextPage}
      disabled={off || (dir < 0 ? current <= 1 : current >= count)}
      onClick={() => go(current + dir)}
    />
  );
  const simple = (
    <div className="flex items-center gap-1">
      {arrow(-1)}
      <span aria-hidden className="px-2 text-small text-ink-soft tabular-nums">
        {current} / {count}
      </span>
      <span className="sr-only">{formatString(strings.pageOf, { page: current, count })}</span>
      {arrow(1)}
    </div>
  );
  const pages = (
    <div className="flex items-center gap-1 max-sm:hidden">
      {arrow(-1)}
      <ul className="flex items-center gap-1">
        {pageItems(current, count, siblings).map((item, i) => (
          <li key={i} className="flex">
            {item === "ellipsis" ? (
              <span aria-hidden className="inline-grid min-w-6 place-items-center text-label text-ink-faint">
                …
              </span>
            ) : (
              <button
                type="button"
                aria-label={formatString(strings.page, { page: item })}
                aria-current={item === current ? "page" : undefined}
                disabled={off}
                onClick={() => go(item)}
                className={cn(
                  "relative inline-grid cursor-pointer place-items-center rounded-md px-2 text-label tabular-nums",
                  sm ? cn("h-control-sm min-w-control-sm", hitPad) : "h-control-md min-w-control-md",
                  transitionColors,
                  focusRing,
                  "disabled:cursor-not-allowed disabled:opacity-45",
                  item === current ? "bg-accent-soft text-accent" : "text-ink-soft hover:bg-paper-shade hover:text-ink",
                )}
              >
                {item}
              </button>
            )}
          </li>
        ))}
      </ul>
      {arrow(1)}
    </div>
  );

  return (
    <nav
      aria-label={label ?? strings.pagination}
      className={cn("flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3", className)}
    >
      {variant === "pages" ? (
        <>
          {pages}
          <div className="sm:hidden">{simple}</div>
        </>
      ) : (
        simple
      )}
      {showTotal && (
        <span className="text-small text-ink-soft tabular-nums">
          {formatString(strings.range, {
            from: total === 0 ? 0 : (current - 1) * pageSize + 1,
            to: Math.min(current * pageSize, total),
            total,
          })}
        </span>
      )}
      {onPageSizeChange && (
        <DropdownMenu
          label={strings.pageSizeLabel}
          items={pageSizeOptions.map((n) => ({
            label: formatString(strings.pageSize, { size: n }),
            checked: n === pageSize,
            onClick: () => n !== pageSize && onPageSizeChange(n),
          }))}
        >
          <Button
            variant="secondary"
            size="sm"
            disabled={disabled}
            trailing={<ChevronDownIcon />}
            aria-label={`${strings.pageSizeLabel}: ${formatString(strings.pageSize, { size: pageSize })}`}
          >
            {formatString(strings.pageSize, { size: pageSize })}
          </Button>
        </DropdownMenu>
      )}
      {showJumper && (
        <span className="flex items-center gap-2 text-small text-ink-soft">
          <label htmlFor={jumperId}>{strings.jumpTo}</label>
          <input
            id={jumperId}
            type="number"
            inputMode="numeric"
            min={1}
            max={count}
            disabled={off}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              const n = Number.parseInt(e.currentTarget.value, 10);
              if (Number.isFinite(n)) go(n);
              e.currentTarget.value = "";
            }}
            className={cn(
              "h-control-md w-16 rounded-md border border-rule-strong bg-paper-card px-2 text-body text-ink tabular-nums",
              "focus-visible:border-accent disabled:opacity-45",
              focusRing,
            )}
          />
        </span>
      )}
    </nav>
  );
}
