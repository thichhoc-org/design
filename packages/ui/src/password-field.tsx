"use client";

import { useState } from "react";

import { cn } from "./cn.js";
import { fieldButton } from "./field.js";
import { EyeIcon, EyeOffIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";
import { TextFieldBase, type TextFieldProps } from "./text-field.js";

/** Password strength levels, weakest first. Flutter `ThPasswordStrength`. */
export type PasswordStrength = "weak" | "fair" | "good" | "strong";

const levels: readonly PasswordStrength[] = ["weak", "fair", "good", "strong"];

/**
 * The built-in scoring, the same as Flutter's `ThPasswordStrength.of`: under 8 characters is `weak`; otherwise one
 * point each for 12 and 16 characters plus one per kind beyond the first (lower case, upper case, digits, symbols;
 * accented letters are letters) — 0–1 weak, 2 fair, 3 good, 4+ strong.
 */
export function passwordStrength(value: string): PasswordStrength {
  const length = [...value].length;
  if (length < 8) return "weak";
  const variety = [/\p{Ll}/u, /\p{Lu}/u, /\p{N}/u, /[^\p{L}\p{N}\s]/u].filter((re) => re.test(value)).length;
  const score = (length >= 12 ? 1 : 0) + (length >= 16 ? 1 : 0) + Math.max(0, variety - 1);
  return score >= 4 ? "strong" : score === 3 ? "good" : score === 2 ? "fair" : "weak";
}

export interface PasswordFieldProps
  extends Omit<
    TextFieldProps,
    "type" | "multiline" | "rows" | "autosize" | "maxRows" | "suffix" | "clearable" | "onClear" | "clearLabel"
  > {
  /** Draw the strength meter once something is typed. New passwords only, never on a sign-in form. */
  showStrength?: boolean;
  /** Replace the built-in scoring. */
  measure?: (value: string) => PasswordStrength;
  /** Controlled reveal. */
  visible?: boolean;
  defaultVisible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  /** The toggle's name while hidden (default: the theme's `showPassword`). */
  showPasswordLabel?: string;
  /** The toggle's name while shown (default: the theme's `hidePassword`). */
  hidePasswordLabel?: string;
}

const tone: Record<PasswordStrength, { bar: string; text: string }> = {
  weak: { bar: "bg-danger", text: "text-danger" },
  fair: { bar: "bg-warning", text: "text-warning" },
  good: { bar: "bg-success", text: "text-success" },
  strong: { bar: "bg-success", text: "text-success" },
};

/** A password input with a show / hide toggle and an optional strength meter. Spec: docs/components/password-field.md. */
export function PasswordField({
  showStrength = false,
  measure = passwordStrength,
  visible,
  defaultVisible = false,
  onVisibleChange,
  showPasswordLabel,
  hidePasswordLabel,
  value,
  defaultValue,
  onValueChange,
  disabled,
  autoComplete,
  ...rest
}: PasswordFieldProps) {
  const s = useStrings();
  const [innerVisible, setInnerVisible] = useState(defaultVisible);
  const shown = visible ?? innerVisible;
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;

  const level = showStrength && current.length > 0 ? measure(current) : null;
  const words: Record<PasswordStrength, string> = {
    weak: s.strengthWeak,
    fair: s.strengthFair,
    good: s.strengthGood,
    strong: s.strengthStrong,
  };

  const toggle = (
    <button
      type="button"
      aria-label={shown ? (hidePasswordLabel ?? s.hidePassword) : (showPasswordLabel ?? s.showPassword)}
      disabled={disabled}
      className={fieldButton}
      // keep the focus (and the caret) in the input
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => {
        if (visible === undefined) setInnerVisible(!shown);
        onVisibleChange?.(!shown);
      }}
    >
      {shown ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
    </button>
  );

  const meter = showStrength ? (
    <div aria-live="polite" className="mt-1.5 flex min-h-5 items-center gap-2">
      {level && (
        <>
          <span aria-hidden className="flex w-24 shrink-0 gap-1">
            {levels.map((l, i) => (
              <span
                key={l}
                className={cn("h-1 flex-1 rounded-pill", i <= levels.indexOf(level) ? tone[level].bar : "bg-rule")}
              />
            ))}
          </span>
          <span className={cn("text-small", tone[level].text)}>
            <span className="sr-only">{s.passwordStrength}: </span>
            {words[level]}
          </span>
        </>
      )}
    </div>
  ) : undefined;

  return (
    <TextFieldBase
      {...rest}
      type={shown ? "text" : "password"}
      autoComplete={autoComplete ?? (showStrength ? "new-password" : "current-password")}
      autoCapitalize="off"
      spellCheck={false}
      value={current}
      onValueChange={(v) => {
        if (value === undefined) setInner(v);
        onValueChange?.(v);
      }}
      disabled={disabled}
      trailing={toggle}
      below={meter}
    />
  );
}
