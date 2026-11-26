"use client";

import { tokens } from "@thichhoc-org/tokens";
import { useEffect, useRef, useState, type MouseEvent } from "react";

import { focusRingInset, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { focusWithoutScroll, scrollBehavior } from "./scroll.js";
import { useStrings, useTheme } from "./theme-provider.js";

/** One section of the page. `href` is `#` + the section element's id. */
export interface AnchorItem {
  href: string;
  label: string;
  /** Sub-sections, one level deep. */
  children?: readonly AnchorItem[];
}

export interface AnchorProps {
  items: readonly AnchorItem[];
  /** Room above a section when scrolling to it and when deciding which one is current. Default: `header-height`. */
  offset?: number;
  /** The element that scrolls, when it is not the window. */
  container?: () => HTMLElement | null;
  /** The current section changed (`undefined`: above the first). */
  onChange?: (href: string | undefined) => void;
  /** Name of the `<nav>`. Default: strings `toc`. */
  label?: string;
  /** Layout only. */
  className?: string;
}

const flatten = (items: readonly AnchorItem[]): AnchorItem[] => items.flatMap((i) => [i, ...flatten(i.children ?? [])]);

const target = (href: string) =>
  href.startsWith("#") ? document.getElementById(decodeURIComponent(href.slice(1))) : null;

/**
 * An in-page table of contents with scroll spy: the section on screen is highlighted as the page scrolls; a click
 * scrolls to it, updates the hash and moves focus there. Spec: docs/components/anchor.md.
 */
export function Anchor({
  items,
  offset = tokens.size["header-height"],
  container,
  onChange,
  label,
  className,
}: AnchorProps) {
  const strings = useStrings();
  const { reducedMotion } = useTheme();
  const [active, setActive] = useState<string | undefined>(undefined);
  const flat = flatten(items);
  const hrefs = flat.map((i) => i.href).join("\n");
  const changed = useRef(onChange);
  changed.current = onChange;
  const first = useRef(true);

  useEffect(() => {
    const el = container?.() ?? null;
    const scroller: HTMLElement | Window = el ?? window;
    const list = hrefs.split("\n");
    const spy = () => {
      const top = el ? el.getBoundingClientRect().top : 0;
      let next: string | undefined;
      for (const href of list) {
        const t = target(href);
        if (t && t.getBoundingClientRect().top - top <= offset + 1) next = href;
      }
      // at the very end of a scrolled page the last section is current, even if it is too short to reach the top
      const scrolled = el ? el.scrollTop : window.scrollY;
      const atEnd = el
        ? el.scrollTop + el.clientHeight >= el.scrollHeight - 1
        : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1;
      if (scrolled > 0 && atEnd) next = [...list].reverse().find((h) => target(h)) ?? next;
      setActive(next);
    };
    spy();
    scroller.addEventListener("scroll", spy, { passive: true });
    window.addEventListener("resize", spy);
    return () => {
      scroller.removeEventListener("scroll", spy);
      window.removeEventListener("resize", spy);
    };
  }, [hrefs, offset, container]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (active === undefined) return;
    }
    changed.current?.(active);
  }, [active]);

  const jump = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    const t = target(href);
    if (!t || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const el = container?.() ?? null;
    const behavior = scrollBehavior(reducedMotion);
    if (el) {
      el.scrollTo({ top: el.scrollTop + t.getBoundingClientRect().top - el.getBoundingClientRect().top - offset, behavior });
    } else {
      window.scrollTo({ top: window.scrollY + t.getBoundingClientRect().top - offset, behavior });
    }
    history.pushState(null, "", href);
    focusWithoutScroll(t);
    setActive(href);
  };

  const list = (entries: readonly AnchorItem[], nested: boolean) => (
    <ul className={nested ? undefined : "border-s-2 border-rule"}>
      {entries.map((item) => (
        <li key={item.href}>
          <a
            href={item.href}
            aria-current={item.href === active ? "location" : undefined}
            onClick={(e) => jump(e, item.href)}
            className={cn(
              "-ms-0.5 flex min-h-hit items-center border-s-2 py-1 text-small no-underline",
              nested ? "ps-6" : "ps-3",
              transitionColors,
              focusRingInset,
              item.href === active ? "border-accent text-accent" : "border-transparent text-ink-soft hover:text-ink",
            )}
          >
            {item.label}
          </a>
          {item.children && item.children.length > 0 && list(item.children, true)}
        </li>
      ))}
    </ul>
  );

  return (
    <nav aria-label={label ?? strings.toc} className={cn("min-w-0", className)}>
      {list(items, false)}
    </nav>
  );
}
