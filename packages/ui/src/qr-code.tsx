"use client";

import { tokens } from "@thichhoc-org/tokens";
import { useMemo, type CSSProperties } from "react";

import { Button } from "./button.js";
import { cn } from "./cn.js";
import { RefreshIcon } from "./icons.js";
import { qrCodeSvg } from "./qr.js";
import { Spinner } from "./spinner.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

export type QRCodeStatus = "active" | "loading" | "expired";

export interface QRCodeProps {
  /** The text encoded. */
  value: string;
  /** Side of the plate in px (160). */
  size?: number;
  /** The daisy in the centre (default). `false` keeps every module. */
  logo?: boolean;
  status?: QRCodeStatus;
  /** Shows "Làm mới" on an expired code. */
  onRefresh?: () => void;
  /** Accessible name. Defaults to the locale's "Mã QR: {value}". */
  label?: string;
  /** Layout only. */
  className?: string;
}

/**
 * The light scheme's colours as CSS variables: the plate (and the veil, text and button on it) stays dark-on-light
 * in a dark page, because scanners expect it.
 */
const lightScheme = Object.fromEntries(
  Object.entries(tokens.color.light)
    .filter(([name]) => !name.startsWith("$"))
    .map(([name, value]) => [`--${name}`, value]),
) as CSSProperties;

/**
 * A QR code with the daisy in the centre, error correction H. Spec: docs/components/qr-code.md.
 */
export function QRCode({ value, size = 160, logo = true, status = "active", onRefresh, label, className }: QRCodeProps) {
  const t = useStrings();
  const name = label ?? formatString(t.qrCode, { value });
  const svg = useMemo(() => qrCodeSvg(value, { logo }), [value, logo]);
  return (
    <div
      aria-busy={status === "loading" || undefined}
      className={cn("relative inline-grid shrink-0 overflow-hidden rounded-md border border-rule bg-paper-card text-ink", className)}
      style={{ ...lightScheme, width: size, height: size }}
    >
      {/* Generated markup: our own drawing of the matrix and the brand's tile, no user text in it. */}
      <span role="img" aria-label={name} className="[&>svg]:block [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
      {status !== "active" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-paper-card/90 p-2 text-center">
          {status === "loading" ? (
            <Spinner label={null} />
          ) : (
            <>
              <span className="text-small text-ink">{t.qrExpired}</span>
              {onRefresh && (
                <Button size="sm" variant="secondary" leading={<RefreshIcon />} onClick={onRefresh}>
                  {t.refresh}
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
