"use client";

import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import type { CSSProperties } from "react";

import { cn } from "./cn.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

/** sm 32 · md 40 · lg 56. */
export type AvatarSize = "sm" | "md" | "lg";

export interface AvatarProps {
  /** The person's name: the accessible name and the source of the initials. */
  name: string;
  /** Photo URL. Missing or failing → initials. */
  src?: string | null;
  size?: AvatarSize;
  /** The name is already shown next to the avatar: hide it from screen readers so it is not read twice. */
  decorative?: boolean;
  /** Layout only. */
  className?: string;
  /** Layout only (AvatarGroup stacks with it). */
  style?: CSSProperties;
}

const sizes: Record<AvatarSize, string> = {
  sm: "size-8 text-caption",
  md: "size-10 text-label",
  lg: "size-14 text-title",
};

/**
 * Initials the Vietnamese way: first letters of the last two words ("Nguyễn Lan Anh" → "LA"); one word → one letter.
 * Diacritics are kept ("Đức Trí" → "ĐT").
 */
export function initials(name: string): string {
  // NFC so a name typed with combining marks still yields the precomposed letter
  const words = name.normalize("NFC").trim().split(/\s+/).filter(Boolean);
  return words
    .slice(-2)
    .map((w) => Array.from(w)[0]!.toLocaleUpperCase("vi"))
    .join("");
}

/** Initials background, stable per name: alternates between accent-soft and paper-shade. */
export function avatarTone(name: string): "accent" | "shade" {
  let h = 0;
  for (const ch of name.normalize("NFC")) h = (h * 31 + ch.codePointAt(0)!) | 0;
  return Math.abs(h) % 2 === 0 ? "accent" : "shade";
}

/** A round photo of a person, falling back to initials. Spec: docs/components/avatar.md. */
export function Avatar({ name, src, size = "md", decorative = false, className, style }: AvatarProps) {
  const tone = avatarTone(name);
  return (
    <BaseAvatar.Root
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      style={style}
      className={cn(
        "inline-grid shrink-0 place-items-center overflow-hidden rounded-pill leading-none font-semibold select-none",
        tone === "accent" ? "bg-accent-soft text-accent" : "bg-paper-shade text-ink-soft",
        sizes[size],
        className,
      )}
    >
      {src && <BaseAvatar.Image src={src} alt="" className="size-full object-cover" />}
      <BaseAvatar.Fallback aria-hidden>{initials(name)}</BaseAvatar.Fallback>
    </BaseAvatar.Root>
  );
}

// AvatarGroup (#34) -----------------------------------------------------------------------------------------------

export interface AvatarGroupItem {
  name: string;
  src?: string | null;
}

export interface AvatarGroupProps {
  /** In order of importance: the first ones are shown. */
  items: readonly AvatarGroupItem[];
  /** Avatars shown before "+N". */
  max?: number;
  size?: AvatarSize;
  /** The group's name: "Thành viên lớp 6A". */
  label?: string;
  /** Layout only. */
  className?: string;
}

/** Each avatar overlaps the previous one by a quarter of its diameter. */
const overlap: Record<AvatarSize, string> = { sm: "-ms-2", md: "-ms-2.5", lg: "-ms-3.5" };

/** Overlapping avatars with "+N" for the rest. Spec: docs/components/avatar-group.md. */
export function AvatarGroup({ items, max = 5, size = "md", label, className }: AvatarGroupProps) {
  const t = useStrings();
  const shown = items.slice(0, Math.max(0, max));
  const rest = items.length - shown.length;
  return (
    <div role="group" aria-label={label} className={cn("isolate flex items-center", className)}>
      {shown.map((item, i) => (
        <Avatar
          key={`${item.name}-${i}`}
          name={item.name}
          src={item.src}
          size={size}
          // earlier avatars sit on top
          className={cn("ring-2 ring-paper", i > 0 && overlap[size])}
          style={{ zIndex: shown.length - i + 1 }}
        />
      ))}
      {rest > 0 && (
        <span
          role="img"
          aria-label={formatString(t.morePeople, { count: rest })}
          className={cn(
            "inline-grid shrink-0 place-items-center rounded-pill bg-paper-shade leading-none font-semibold text-ink-soft ring-2 ring-paper select-none",
            sizes[size],
            shown.length > 0 && overlap[size],
          )}
        >
          <span aria-hidden>+{rest}</span>
        </span>
      )}
    </div>
  );
}
