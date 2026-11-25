"use client";

import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { Button } from "./button.js";
import { cn } from "./cn.js";
import { ChevronLeftIcon } from "./icons.js";

/** The back link above the title. Give `href` (or `render` for a router link) to navigate, or `onClick`. */
export interface PageHeaderBack {
  href?: string;
  /** Replace the link element, e.g. `render={<Link href="/khoa-hoc" />}`. */
  render?: ReactElement;
  onClick?: () => void;
  /** Visible text. */
  label?: string;
}

interface PageHeaderOwnProps {
  /** The page title, rendered as the page's `<h1>`. */
  title: ReactNode;
  /** One or two sentences under the title, in the lead style. */
  description?: ReactNode;
  /** Slot above the title for a breadcrumb trail (e.g. the Breadcrumb component). */
  breadcrumb?: ReactNode;
  back?: PageHeaderBack;
  /** Buttons for the page's main actions. Beside the title when there is room, under it on a phone. */
  actions?: ReactNode;
  /** Layout only. */
  className?: string;
}

export type PageHeaderProps = PageHeaderOwnProps & Omit<ComponentPropsWithRef<"header">, keyof PageHeaderOwnProps>;

/**
 * The top of a page: back link or breadcrumb, title, description, actions. It adds no side padding, so inside the
 * page frame (AppShell content, `frameClass()`) its edge is the content edge — the header logo's edge. Spec:
 * docs/components/page-header.md.
 */
export function PageHeader({ title, description, breadcrumb, back, actions, className, ...rest }: PageHeaderProps) {
  return (
    <header {...rest} className={cn("flex min-w-0 flex-col gap-3", className)}>
      {(back || breadcrumb) && (
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          {back && (
            <Button
              variant="ghost"
              size="sm"
              leading={<ChevronLeftIcon />}
              href={back.href}
              render={back.render}
              onClick={back.onClick}
              // pulled out by its own padding, so the chevron sits on the content edge
              className="-ms-3"
            >
              {back.label ?? "Quay lại"}
            </Button>
          )}
          {breadcrumb && <div className="min-w-0">{breadcrumb}</div>}
        </div>
      )}
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 grow basis-80 flex-col gap-2">
          <h1 className="font-display text-h1 text-ink [overflow-wrap:anywhere]">{title}</h1>
          {description && <div className="text-lead text-ink-soft">{description}</div>}
        </div>
        {actions && <div className="flex max-w-full min-w-0 flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </header>
  );
}
