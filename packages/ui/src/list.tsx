"use client";

import type { Key, ReactNode } from "react";

import { Button } from "./button.js";
import { cn } from "./cn.js";
import { columnsClass, columnsStyle } from "./columns.js";
import { EmptyState } from "./empty-state.js";
import { gapClass, type Gap } from "./frame.js";
import type { GridSpan } from "./grid.js";
import { Skeleton } from "./skeleton.js";
import { useStrings } from "./theme-provider.js";

/** Grid mode: items in responsive columns, usually Cards. */
export interface ListGrid {
  /** Default `{ base: 1, sm: 2, lg: 3 }`. */
  columns?: GridSpan;
  /** Default `md` (16). */
  gap?: Gap;
}

export interface ListProps<T> {
  items: readonly T[];
  /** Usually a ListRow; in grid mode a Card. */
  renderItem: (item: T, index: number) => ReactNode;
  /** React key of an item. Default: its index. */
  itemKey?: (item: T, index: number) => Key;
  header?: ReactNode;
  footer?: ReactNode;
  /** Rows in a paper-card box. Row mode only. */
  bordered?: boolean;
  grid?: ListGrid;
  /** Skeletons replace the items. */
  loading?: boolean;
  /** Shown when `items` is empty. Default: an EmptyState "Chưa có dữ liệu". */
  empty?: ReactNode;
  /** Shows a "Tải thêm" button (feeds without a known total; with one, use Pagination variant="loadMore"). */
  onLoadMore?: () => void;
  /** The load-more button is busy. */
  loadingMore?: boolean;
  /** False hides the load-more button. */
  hasMore?: boolean;
  loadMoreLabel?: string;
  /** A Pagination, under the list, end-aligned. */
  pagination?: ReactNode;
  /** The list's accessible name. */
  label?: string;
  /** Layout only. */
  className?: string;
}

const DEFAULT_COLUMNS: GridSpan = { base: 1, sm: 2, lg: 3 };

/**
 * Records with a header, a footer, loading and empty states, load more and a pagination slot; rows, or a card grid.
 * Spec: docs/components/list.md.
 */
export function List<T>({
  items,
  renderItem,
  itemKey,
  header,
  footer,
  bordered = true,
  grid,
  loading = false,
  empty,
  onLoadMore,
  loadingMore = false,
  hasMore = true,
  loadMoreLabel,
  pagination,
  label,
  className,
}: ListProps<T>) {
  const t = useStrings();
  const boxed = bordered && grid === undefined;
  const divided = grid === undefined;
  const skeletons = Array.from({ length: 3 }, (_, i) =>
    grid ? (
      <li key={i} className="flex flex-col gap-3 rounded-lg border border-rule bg-paper-card p-4">
        <Skeleton shape="block" />
        <Skeleton />
        <Skeleton className="w-3/5" />
      </li>
    ) : (
      <li key={i} className="flex min-h-row items-center gap-3 px-inset py-2">
        <Skeleton shape="circle" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton />
          <Skeleton className="w-3/5" />
        </div>
      </li>
    ),
  );
  const isEmpty = !loading && items.length === 0;
  const body = isEmpty ? (
    (empty ?? <EmptyState illustration="empty" title={t.noData} headingLevel={3} />)
  ) : (
    <ul
      role="list"
      aria-label={label}
      aria-busy={loading || undefined}
      style={grid ? columnsStyle(grid.columns ?? DEFAULT_COLUMNS) : undefined}
      className={cn(
        "m-0 list-none p-0",
        grid ? cn(columnsClass, gapClass[grid.gap ?? "md"]) : "flex flex-col",
        divided && "divide-y divide-rule",
      )}
    >
      {loading
        ? skeletons
        : items.map((item, i) => (
            <li key={itemKey ? itemKey(item, i) : i} className="min-w-0">
              {renderItem(item, i)}
            </li>
          ))}
    </ul>
  );
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <div
        className={cn(
          "flex min-w-0 flex-col",
          boxed && "overflow-hidden rounded-lg border border-rule bg-paper-card",
          grid && "gap-3",
        )}
      >
        {header !== undefined && (
          <div className={cn("text-label text-ink", grid ? "" : "border-b border-rule px-inset py-3")}>{header}</div>
        )}
        {body}
        {footer !== undefined && (
          <div className={cn("text-small text-ink-soft", grid ? "" : "border-t border-rule px-inset py-3")}>{footer}</div>
        )}
      </div>
      {onLoadMore && hasMore && !isEmpty && !loading && (
        <div className="mt-3 flex justify-center">
          <Button variant="secondary" size="sm" loading={loadingMore} onClick={onLoadMore}>
            {loadMoreLabel ?? t.loadMore}
          </Button>
        </div>
      )}
      {pagination !== undefined && <div className="mt-3 flex justify-end">{pagination}</div>}
    </div>
  );
}
