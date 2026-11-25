"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "./cn.js";
import { ArrowDownIcon, ArrowUpIcon, MinusIcon } from "./icons.js";
import { Skeleton } from "./skeleton.js";
import { formatString, type Locale, type Strings } from "./strings.js";
import { useTheme } from "./theme-provider.js";

export type StatisticSize = "md" | "lg";

/** Which direction of `delta` is good: `up` (more students) or `down` (fewer late submissions). */
export type StatisticPositive = "up" | "down";

export interface StatisticProps {
  label: ReactNode;
  /** A number is formatted for the locale (1.248 / 2,5 in vi); a string is shown as is. */
  value?: number | string;
  /** Fraction digits of a numeric value (at most; trailing zeros dropped). */
  decimals?: number;
  prefix?: ReactNode;
  suffix?: ReactNode;
  /** Signed change: shown with an arrow and a word ("Tăng" / "Giảm"), never colour alone. */
  delta?: number;
  /** After the delta amount: "%", " điểm". */
  deltaSuffix?: string;
  /** After the delta: "so với tháng trước". */
  deltaLabel?: ReactNode;
  positive?: StatisticPositive;
  size?: StatisticSize;
  /** A skeleton in place of the value. */
  loading?: boolean;
  /** Layout only. */
  className?: string;
}

const intlLocale: Record<Locale, string> = { vi: "vi-VN", en: "en-US" };

/** `value` grouped and with at most `decimals` fraction digits, in the locale's characters. */
export function formatStatistic(value: number, decimals: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale[locale], { maximumFractionDigits: decimals }).format(value);
}

const valueSizes: Record<StatisticSize, string> = { md: "text-h2", lg: "text-h1" };

/** The delta line's word and tone. */
function deltaParts(delta: number, positive: StatisticPositive, t: Strings) {
  if (delta === 0) return { word: t.unchanged, Icon: MinusIcon, tone: "text-ink-soft" };
  const up = delta > 0;
  const good = up === (positive === "up");
  return { word: up ? t.increase : t.decrease, Icon: up ? ArrowUpIcon : ArrowDownIcon, tone: good ? "text-success" : "text-danger" };
}

function Frame({ label, size, className, children, role, extra }: {
  label: ReactNode;
  size: StatisticSize;
  className?: string;
  children: ReactNode;
  role?: string;
  extra?: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <div className="text-small text-ink-soft">{label}</div>
      <div role={role} className={cn("flex min-w-0 flex-wrap items-baseline gap-x-1.5 font-display text-ink tabular-nums", valueSizes[size])}>
        {children}
      </div>
      {extra}
    </div>
  );
}

/** A number that matters, its name and how it moved. Spec: docs/components/statistic.md. */
export function Statistic({
  label,
  value,
  decimals = 0,
  prefix,
  suffix,
  delta,
  deltaSuffix = "",
  deltaLabel,
  positive = "up",
  size = "md",
  loading = false,
  className,
}: StatisticProps) {
  const { locale, strings: t } = useTheme();
  const shown = typeof value === "number" ? formatStatistic(value, decimals, locale) : value;
  const d = delta === undefined ? undefined : deltaParts(delta, positive, t);
  return (
    <Frame
      label={label}
      size={size}
      className={className}
      extra={
        d && delta !== undefined && !loading && (
          <div className="flex flex-wrap items-center gap-x-1 text-small">
            <span className={cn("inline-flex items-center gap-1", d.tone)}>
              <d.Icon aria-hidden className="size-icon-sm shrink-0" />
              {d.word}
              {delta !== 0 && ` ${formatStatistic(Math.abs(delta), 1, locale)}${deltaSuffix}`}
            </span>
            {deltaLabel !== undefined && <span className="text-ink-faint">{deltaLabel}</span>}
          </div>
        )
      }
    >
      {loading ? (
        <span aria-busy className="block w-32 py-2">
          <Skeleton />
        </span>
      ) : (
        <>
          {prefix !== undefined && <span className="text-title text-ink-soft">{prefix}</span>}
          <span className="min-w-0 break-words">{shown}</span>
          {suffix !== undefined && <span className="text-title text-ink-soft">{suffix}</span>}
        </>
      )}
    </Frame>
  );
}

// Countdown ------------------------------------------------------------------------------------------------------

export interface CountdownProps {
  label: ReactNode;
  /** When it ends: a Date or a ms timestamp. */
  target: Date | number;
  /** Called once, when it reaches zero. */
  onFinish?: () => void;
  size?: StatisticSize;
  /** Layout only. */
  className?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** `HH:MM:SS`, or `{n} ngày HH:MM:SS` from a day up. */
export function formatCountdown(ms: number, t: Pick<Strings, "days">): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(s / 86400);
  const clock = `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  return days > 0 ? `${formatString(t.days, { count: days })} ${clock}` : clock;
}

/** The clock's tick. */
const TICK_MS = 1000;

/** A live countdown to `target`, ticking once a second; stops at 00:00:00. Spec: docs/components/statistic.md. */
export function Countdown({ label, target, onFinish, size = "md", className }: CountdownProps) {
  const { strings: t } = useTheme();
  const end = typeof target === "number" ? target : target.getTime();
  const [left, setLeft] = useState(() => Math.max(0, end - Date.now()));
  const finish = useRef(onFinish);
  finish.current = onFinish;
  useEffect(() => {
    let done = false;
    const tick = () => {
      const ms = Math.max(0, end - Date.now());
      setLeft(ms);
      if (ms === 0 && !done) {
        done = true;
        clearInterval(id);
        finish.current?.();
      }
    };
    const id = setInterval(tick, TICK_MS);
    tick();
    return () => clearInterval(id);
  }, [end]);
  return (
    <Frame label={label} size={size} className={className} role="timer">
      <span>{formatCountdown(left, t)}</span>
    </Frame>
  );
}
