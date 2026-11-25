"use client";

import { Avatar as BaseAvatar } from "@base-ui/react/avatar";

import { cn } from "./cn.js";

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
export function Avatar({ name, src, size = "md", decorative = false, className }: AvatarProps) {
  const tone = avatarTone(name);
  return (
    <BaseAvatar.Root
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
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
