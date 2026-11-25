"use client";

import { useEffect, useState } from "react";

import { useTheme } from "./theme-provider.js";

const QUERY = "(prefers-reduced-motion: reduce)";

/** True when the OS asks for reduced motion or `ThemeProvider reducedMotion="reduce"` forces it; follows changes. */
export function useReducedMotion(): boolean {
  const { reducedMotion } = useTheme();
  const [system, setSystem] = useState(false);
  useEffect(() => {
    const mq = typeof window === "undefined" ? undefined : window.matchMedia?.(QUERY);
    if (!mq) return;
    setSystem(mq.matches);
    const on = (e: MediaQueryListEvent) => setSystem(e.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reducedMotion === "reduce" || system;
}
