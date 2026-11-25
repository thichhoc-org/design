"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { ExternalLinkIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";

/** `accent` for links in UI and running text; `ink` where accent would compete (footers, legal lines). */
export type TextLinkTone = "accent" | "ink";

interface TextLinkOwnProps {
  children: ReactNode;
  href?: string;
  tone?: TextLinkTone;
  /** Leaves the site: opens a new tab, shows an icon and tells screen readers so. */
  external?: boolean;
  /** Replace the rendered element, e.g. `render={<Link href="/blog" />}` for next/link. */
  render?: ReactElement;
  /** Layout only. */
  className?: string;
}

export type TextLinkProps = TextLinkOwnProps & Omit<ComponentPropsWithRef<"a">, keyof TextLinkOwnProps>;

const tones: Record<TextLinkTone, string> = {
  accent: "text-accent visited:text-accent-strong",
  ink: "text-ink",
};

/** An inline link. Takes the size of the text around it. Spec: docs/components/text-link.md. */
export function TextLink({ children, href, tone = "accent", external = false, render, className, ...rest }: TextLinkProps) {
  const t = useStrings();
  return useRender({
    defaultTagName: "a",
    render,
    props: mergeProps<"a">(
      {
        className: cn(
          // Inline, so a long link wraps with the sentence. Weight, not colour alone, sets it apart (WCAG 1.4.1).
          "rounded-sm font-semibold underline-offset-4 decoration-from-font hover:underline",
          transitionColors,
          focusRing,
          tones[tone],
          className,
        ),
        children: (
          <>
            {children}
            {external && (
              <>
                <ExternalLinkIcon aria-hidden className="ml-1 inline size-[0.875em] align-[-0.1em]" />
                <span className="sr-only">{t.externalLink}</span>
              </>
            )}
          </>
        ),
      },
      href === undefined ? {} : { href },
      external ? { target: "_blank", rel: "noopener noreferrer" } : {},
      rest as ComponentPropsWithRef<"a">,
    ),
  });
}
