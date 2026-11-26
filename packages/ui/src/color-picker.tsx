"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { tokens } from "@thichhoc-org/tokens";
import { useId, useState, type ReactNode } from "react";

import { fieldError, fieldHint, fieldLabel, focusRing, hitPad } from "./classes.js";
import { cn } from "./cn.js";
import { CheckIcon } from "./icons.js";
import { TextField } from "./text-field.js";
import { useStrings } from "./theme-provider.js";

export interface ColorPreset {
  /** `#rrggbb`. */
  value: string;
  /** The colour's name ("Xanh lá"): read by screen readers, shown as a tooltip. */
  label: string;
}

const light = tokens.color.light;

/**
 * The palette's own colours, light-scheme values, so a stored colour means the same on every surface. Read from the
 * tokens, never written here as hex.
 */
export const colorPresets: readonly ColorPreset[] = [
  { value: light.accent, label: "Xanh ngọc" },
  { value: light["accent-strong"], label: "Xanh rêu" },
  { value: light.leaf, label: "Xanh lá" },
  { value: light.success, label: "Xanh lục" },
  { value: light.pollen, label: "Vàng" },
  { value: tokens.brand.gold, label: "Vàng nghệ" },
  { value: light.warning, label: "Nâu" },
  { value: light.danger, label: "Đỏ" },
  { value: light["ink-soft"], label: "Xám" },
];

export interface ColorPickerProps {
  /** Names the group; visible above the swatches. */
  label: string;
  /** Keep the label as the accessible name only. */
  hideLabel?: boolean;
  /** `#rrggbb`, lower case; `null` = none. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  /** Swatches, first. Defaults to the palette (`colorPresets`). */
  presets?: readonly ColorPreset[];
  /** Show the free colour row (the platform picker and a hex field). */
  allowCustom?: boolean;
  /** Label of the free colour row (default "Màu khác"). */
  customLabel?: string;
  /** Helper text under the picker; replaced by `error`. */
  hint?: ReactNode;
  /** What to fix, short. Announced. */
  error?: string;
  disabled?: boolean;
  /** Submits the value in a hidden input under this name. */
  name?: string;
  /** Layout only, applied to the outer wrapper. */
  className?: string;
}

/** `#rgb` / `#rrggbb`, `#` optional, any case → `#rrggbb`; anything else → null. */
function parseHex(input: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!m) return null;
  const h = m[1]!.toLowerCase();
  return `#${h.length === 3 ? [...h].map((c) => c + c).join("") : h}`;
}

/** Relative luminance (WCAG) of a `#rrggbb` colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/**
 * The check on a swatch: whichever of light on-accent or light ink contrasts more with it. Fixed light-scheme values,
 * like the swatches themselves, so a check reads the same on every surface.
 */
function checkColor(hex: string): string {
  const l = luminance(hex);
  const contrast = (other: string) => {
    const o = luminance(other);
    return (Math.max(l, o) + 0.05) / (Math.min(l, o) + 0.05);
  };
  return contrast(light["on-accent"]) >= contrast(light.ink) ? light["on-accent"] : light.ink;
}

/**
 * Pick a colour for a class, a tag or a label: presets from the palette first, a free colour second.
 * Spec: docs/components/color-picker.md.
 */
export function ColorPicker({
  label,
  hideLabel = false,
  value,
  defaultValue = null,
  onValueChange,
  presets = colorPresets,
  allowCustom = true,
  customLabel,
  hint,
  error,
  disabled = false,
  name,
  className,
}: ColorPickerProps) {
  const id = useId();
  const s = useStrings();
  const [own, setOwn] = useState<string | null>(defaultValue);
  const current = value === undefined ? own : value;
  const normalised = current ? parseHex(current) : null;
  const [draft, setDraft] = useState(normalised ?? "");
  const [synced, setSynced] = useState(normalised);
  const [editing, setEditing] = useState(false);
  // An outside change (a preset, the controlled value) rewrites the hex field — not while it is being typed in.
  if (normalised !== synced) {
    setSynced(normalised);
    if (!editing) setDraft(normalised ?? "");
  }

  const commit = (next: string) => {
    const v = parseHex(next);
    if (!v || v === normalised) return;
    if (value === undefined) setOwn(v);
    onValueChange?.(v);
  };

  const presetValue = presets.find((p) => parseHex(p.value) === normalised)?.value ?? null;
  const draftInvalid = draft.trim() !== "" && parseHex(draft) === null;
  const invalid = !!error;
  const describedBy = invalid ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <span id={`${id}-label`} className={cn(fieldLabel, "mb-1.5", hideLabel && "sr-only")}>
        {label}
      </span>
      <BaseRadioGroup
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy}
        value={presetValue}
        onValueChange={(v) => {
          const hex = parseHex(v as string);
          if (hex) {
            setDraft(hex);
            commit(hex);
          }
        }}
        disabled={disabled}
        // each swatch carries a 6 margin, so 44 hit areas meet without overlapping; the row's edge stays on the label's
        className={cn("-m-1.5 flex flex-wrap", disabled && "opacity-45")}
      >
        {presets.map((p) => (
          <Radio.Root
            key={p.value}
            value={p.value}
            aria-label={p.label}
            title={p.label}
            className={cn(
              "relative grid size-8 shrink-0 place-items-center rounded-pill border border-rule-strong",
              // 32 drawn, 44 to the finger
              "m-1.5",
              hitPad,
              "transition-[transform,box-shadow] duration-(--duration-fast) ease-standard",
              focusRing,
              "data-checked:ring-2 data-checked:ring-ink data-checked:ring-offset-2 data-checked:ring-offset-paper",
              disabled ? "cursor-not-allowed" : "cursor-pointer hover:scale-110",
            )}
            // the swatch's colour is the data being picked, not a design value
            style={{ backgroundColor: p.value }}
          >
            <Radio.Indicator
              className="flex data-unchecked:hidden"
              style={{ color: checkColor(parseHex(p.value) ?? light.ink) }}
            >
              <CheckIcon aria-hidden strokeWidth={3} className="size-icon" />
            </Radio.Indicator>
          </Radio.Root>
        ))}
      </BaseRadioGroup>
      {allowCustom && (
        <div className={cn("mt-3 flex min-w-0 items-end gap-3", disabled && "opacity-45")}>
          <span className="flex min-h-control-sm items-center text-small text-ink-soft">{customLabel ?? s.customColor}</span>
          <input
            type="color"
            aria-label={customLabel ?? s.customColor}
            value={normalised ?? light.ink}
            disabled={disabled}
            onChange={(e) => {
              setDraft(e.target.value);
              commit(e.target.value);
            }}
            className={cn(
              "relative size-8 shrink-0 cursor-pointer appearance-none rounded-pill border border-rule-strong bg-transparent p-0 mb-0.5",
              "[&::-webkit-color-swatch]:rounded-pill [&::-webkit-color-swatch]:border-none [&::-webkit-color-swatch-wrapper]:p-0",
              "[&::-moz-color-swatch]:rounded-pill [&::-moz-color-swatch]:border-none",
              hitPad,
              focusRing,
              "disabled:cursor-not-allowed",
            )}
          />
          <TextField
            label={s.hexColor}
            hideLabel
            size="sm"
            value={draft}
            placeholder={light.accent}
            disabled={disabled}
            spellCheck={false}
            autoComplete="off"
            maxLength={7}
            error={draftInvalid && !editing ? s.invalidColor : undefined}
            onFocus={() => setEditing(true)}
            onBlur={() => {
              setEditing(false);
              const v = parseHex(draft);
              if (v) setDraft(v);
            }}
            onValueChange={(v) => {
              setDraft(v);
              commit(v);
            }}
            className="w-36"
          />
        </div>
      )}
      {name && <input type="hidden" name={name} value={normalised ?? ""} />}
      {!invalid && hint && (
        <p id={`${id}-hint`} className={cn(fieldHint, "mt-1.5")}>
          {hint}
        </p>
      )}
      <div aria-live="polite">
        {invalid && (
          <p id={`${id}-error`} className={cn(fieldError, "mt-1.5")}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
