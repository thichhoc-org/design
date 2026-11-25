"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useMemo, type ReactNode } from "react";

import { strings as table, type Locale, type Strings } from "./strings.js";

/** `light` (the default), `dark`, or `auto` (follows the OS). Dark is opt-in: docs/architecture.md. */
export type Scheme = "light" | "dark" | "auto";

/** `comfortable` (the default) or `compact`: smaller controls, rows and insets for dense, pointer-first views. */
export type Density = "comfortable" | "compact";

/** `system` follows `prefers-reduced-motion`; `reduce` forces every motion token to 0 ms (an in-app setting). */
export type ReducedMotion = "system" | "reduce";

export interface ThemeSettings {
  scheme: Scheme;
  density: Density;
  locale: Locale;
  reducedMotion: ReducedMotion;
}

export interface Theme extends ThemeSettings {
  /** The built-in strings for `locale`, with the provider's overrides applied. */
  strings: Strings;
}

export interface ThemeProviderProps extends Partial<ThemeSettings> {
  /** Replace single built-in strings, e.g. `{ preview: "Đề minh hoạ" }`. Merged over the `locale` table. */
  strings?: Partial<Strings>;
  /**
   * Apply density, motion and locale to a wrapper around `children` instead of `<html>`. A nested provider is always
   * scoped. `scheme` only applies at the document level (dialogs and toasts portal to `<body>`).
   */
  scoped?: boolean;
  children?: ReactNode;
}

const defaults: Theme = {
  scheme: "light",
  density: "comfortable",
  locale: "vi",
  reducedMotion: "system",
  strings: table.vi,
};

const ThemeContext = createContext<Theme | null>(null);

/**
 * The attributes `ThemeProvider` puts on `<html>`, for the server render so the first paint is already right:
 * `<html {...themeAttributes({ scheme: "auto", density: "compact" })}>`.
 */
export function themeAttributes(settings: Partial<ThemeSettings> = {}): {
  "data-theme": Scheme;
  "data-density": Density;
  "data-motion": ReducedMotion;
  lang: Locale;
} {
  return {
    "data-theme": settings.scheme ?? defaults.scheme,
    "data-density": settings.density ?? defaults.density,
    "data-motion": settings.reducedMotion ?? defaults.reducedMotion,
    lang: settings.locale ?? defaults.locale,
  };
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * App-wide settings: colour scheme, density, locale (the components' built-in strings) and reduced motion. Mount one
 * at the root; nest another to change density or locale for a part of the page. Without any provider the components
 * use the defaults (light, comfortable, Vietnamese, system motion). Spec: docs/components/theme-provider.md.
 */
export function ThemeProvider({ scheme, density, locale, reducedMotion, strings, scoped = false, children }: ThemeProviderProps) {
  const parent = useContext(ThemeContext);
  const base = parent ?? defaults;
  const nextLocale = locale ?? base.locale;
  // A new locale starts from its own table; the same locale keeps the parent's overrides.
  const inherited = nextLocale === base.locale ? base.strings : table[nextLocale];
  // `strings` is usually an inline object: compare its content, not its identity.
  const overrides = strings ? JSON.stringify(strings) : "";
  const value = useMemo<Theme>(
    () => ({
      scheme: scheme ?? base.scheme,
      density: density ?? base.density,
      locale: nextLocale,
      reducedMotion: reducedMotion ?? base.reducedMotion,
      strings: overrides ? { ...inherited, ...(JSON.parse(overrides) as Partial<Strings>) } : inherited,
    }),
    [scheme, density, nextLocale, reducedMotion, base, inherited, overrides],
  );
  const onDocument = parent === null && !scoped;

  useIsomorphicLayoutEffect(() => {
    if (!onDocument) return;
    const root = document.documentElement;
    const attrs = themeAttributes(value);
    const before = Object.fromEntries(Object.keys(attrs).map((k) => [k, root.getAttribute(k)]));
    for (const [k, v] of Object.entries(attrs)) root.setAttribute(k, v);
    return () => {
      for (const [k, v] of Object.entries(before)) {
        if (v === null) root.removeAttribute(k);
        else root.setAttribute(k, v);
      }
    };
  }, [onDocument, value.scheme, value.density, value.reducedMotion, value.locale]);

  return (
    <ThemeContext.Provider value={value}>
      {onDocument ? (
        children
      ) : (
        <div
          className="contents"
          data-density={value.density}
          data-motion={value.reducedMotion}
          lang={value.locale}
        >
          {children}
        </div>
      )}
    </ThemeContext.Provider>
  );
}

/** The settings of the nearest `ThemeProvider`, or the defaults. */
export function useTheme(): Theme {
  return useContext(ThemeContext) ?? defaults;
}

/** The built-in strings of the nearest `ThemeProvider` (Vietnamese without one). */
export function useStrings(): Strings {
  return useTheme().strings;
}
