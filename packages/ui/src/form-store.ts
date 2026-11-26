/*
 * Form state for <Form>, <FormField> and <FormList>: values, rules, errors, touched fields and submits, kept outside
 * React and read with useSyncExternalStore, one field at a time. Why our own and not react-hook-form:
 * docs/architecture.md ("Forms"). Flutter's ThFormController (lib/src/widgets/form/controller.dart) mirrors it.
 */
import { formatString, type Strings } from "./strings.js";

/** A form's values: a plain object; FormList rows are arrays inside it (`"students.0.name"`). */
export type FormValues = Record<string, unknown>;

/** What a rule's `validate` returns: an error message, or nothing when the value is fine. */
export type RuleResult = string | null | undefined | void;

/**
 * One validation rule. Built-in checks run in this order and stop at the first failure: `required`, then (only when
 * there is a value) `type`, `min`, `max`, `pattern`, then `validate` (sync or async). A rule's `message` replaces the
 * built-in Vietnamese one; `{label}`, `{min}` and `{max}` are filled in.
 */
export interface Rule {
  /** Empty fails: `undefined`, `null`, `""`, `[]` and an unticked checkbox (`false`). */
  required?: boolean;
  /** With `required`: text of only spaces counts as empty. */
  whitespace?: boolean;
  /** Text: characters. Number: the value. Array: items. */
  min?: number;
  /** Text: characters. Number: the value. Array: items. */
  max?: number;
  pattern?: RegExp;
  type?: "email" | "url" | "number" | "integer";
  /**
   * Your own check, given the value and every value (for "matches the password" rules). A promise makes it async:
   * async rules run on blur and on submit, not on every keystroke.
   */
  validate?: (value: unknown, values: FormValues) => RuleResult | Promise<RuleResult>;
  message?: string;
}

/** When a field checks itself: on `blur` (default), on every `change`, or only on `submit`. Once a field shows an
 * error — or after the first submit — it re-checks on every change, so the error goes away as soon as it is fixed. */
export type ValidateOn = "blur" | "change" | "submit";

/** One failing field, in the order of the page. */
export interface FormError {
  name: string;
  label?: string;
  message: string;
}

/** What a field registers with the store. */
export interface FieldRegistration {
  label?: string;
  rules: readonly Rule[];
  validateOn?: ValidateOn;
  dependencies?: readonly string[];
  /** The field's wrapper, for scrolling to it and focusing its control. */
  element: () => HTMLElement | null;
}

/** A field's slice of the state; the same object until one of its parts changes. */
export interface FieldSnapshot {
  value: unknown;
  error: string | undefined;
  validating: boolean;
}

/** The form's own state, for a submit button or a summary. */
export interface FormSnapshot {
  submitting: boolean;
  submitCount: number;
  /** Bumped by `reset()`; fields remount their control so it drops its own state. */
  resetCount: number;
  errors: readonly FormError[];
}

/** The handle `useForm()` returns and `<Form form>` takes. */
export interface FormInstance {
  getValue(name: string): unknown;
  /** Every value. With `registeredOnly`, only those of fields on the page (what `onFinish` receives). */
  getValues(registeredOnly?: boolean): FormValues;
  /** Sets one value as if the user changed it (re-checks it if it shows an error). */
  setValue(name: string, value: unknown): void;
  /** Merges values in (from a server, say) without checking them. */
  setValues(values: FormValues): void;
  /** Shows an error from elsewhere (the server said the e-mail is taken). Cleared when the value changes. */
  setError(name: string, message: string | undefined): void;
  getError(name: string): string | undefined;
  /** Errors in page order. */
  getErrors(): FormError[];
  /** Checks the named fields, or every field on the page; resolves to the errors found. */
  validate(names?: readonly string[]): Promise<FormError[]>;
  /** What the Form does on submit: check everything, then run `onFinish` or `onFinishFailed`. */
  submit(): Promise<void>;
  /** Back to the initial values; errors and touched fields cleared. */
  reset(values?: FormValues): void;
  /** Scrolls to the named field and focuses its control (the first failing field when no name). */
  focusField(name?: string): void;
}

/** Splits `"students.0.name"` into its keys. */
const path = (name: string) => name.split(".");

export function getPath(obj: unknown, name: string): unknown {
  let cur = obj;
  for (const key of path(name)) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

/** A copy of `obj` with `name` set, copying only the objects along the path. Number keys make arrays. */
export function setPath<T>(obj: T, name: string, value: unknown): T {
  const keys = path(name);
  const set = (cur: unknown, i: number): unknown => {
    const key = keys[i]!;
    const base: Record<string, unknown> | unknown[] = Array.isArray(cur)
      ? [...cur]
      : cur != null && typeof cur === "object"
        ? { ...(cur as Record<string, unknown>) }
        : /^\d+$/.test(key)
          ? []
          : {};
    const next = i === keys.length - 1 ? value : set((base as Record<string, unknown>)[key], i + 1);
    (base as Record<string, unknown>)[key] = next;
    return base;
  };
  return set(obj, 0) as T;
}

/** `a` is `b` or one of its descendants ("students.0.name" under "students"). */
const within = (a: string, b: string) => a === b || a.startsWith(b + ".");

/** Whether a value counts as empty for `required`. */
export function isEmpty(value: unknown, whitespace = false): boolean {
  if (value === undefined || value === null || value === false) return true;
  if (typeof value === "string") return (whitespace ? value.trim() : value).length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isUrl(text: string): boolean {
  try {
    const u = new URL(text);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * The sync part of the rules: the first error, `undefined` when they pass, or `"async"` when a rule's `validate`
 * returned a promise (the caller decides whether to wait for it).
 */
export function checkRules(
  value: unknown,
  rules: readonly Rule[],
  label: string | undefined,
  values: FormValues,
  s: Strings,
): { error?: string; pending?: Promise<RuleResult>[] } {
  const msg = (rule: Rule, template: string, extra: Record<string, string | number> = {}) =>
    formatString(rule.message ?? template, {
      label: label ?? s.formThisField,
      ...extra,
    });
  const pending: Promise<RuleResult>[] = [];
  for (const rule of rules) {
    const empty = isEmpty(value, rule.whitespace);
    if (rule.required && empty) return { error: msg(rule, s.formRequired) };
    if (!empty) {
      if (rule.type) {
        const n = typeof value === "number" ? value : typeof value === "string" ? Number(value.trim()) : NaN;
        const bad =
          rule.type === "email"
            ? !(typeof value === "string" && EMAIL.test(value.trim()))
            : rule.type === "url"
              ? !(typeof value === "string" && isUrl(value.trim()))
              : rule.type === "number"
                ? !Number.isFinite(n)
                : !Number.isInteger(n);
        if (bad) {
          const t = {
            email: s.formEmail,
            url: s.formUrl,
            number: s.formNumber,
            integer: s.formInteger,
          }[rule.type];
          return { error: msg(rule, t) };
        }
      }
      if (rule.min !== undefined || rule.max !== undefined) {
        const kind = typeof value === "number" ? "value" : Array.isArray(value) ? "items" : "text";
        const size =
          kind === "value"
            ? (value as number)
            : kind === "items"
              ? (value as unknown[]).length
              : [...String(value)].length;
        const tooFew = {
          value: s.formMinValue,
          items: s.formMinItems,
          text: s.formTooShort,
        }[kind];
        const tooMany = {
          value: s.formMaxValue,
          items: s.formMaxItems,
          text: s.formTooLong,
        }[kind];
        if (rule.min !== undefined && size < rule.min) return { error: msg(rule, tooFew, { min: rule.min }) };
        if (rule.max !== undefined && size > rule.max) return { error: msg(rule, tooMany, { max: rule.max }) };
      }
      if (rule.pattern) {
        rule.pattern.lastIndex = 0;
        if (!rule.pattern.test(String(value))) return { error: msg(rule, s.formPattern) };
      }
    }
    if (rule.validate) {
      const out = rule.validate(value, values);
      if (out instanceof Promise)
        pending.push(out.then((m) => (m ? formatString(m, { label: label ?? s.formThisField }) : m)));
      else if (out) return { error: msg({ message: out }, out) };
    }
  }
  return pending.length ? { pending } : {};
}

/** The first focusable control inside a field. */
const FOCUSABLE =
  'input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [role=combobox], [role=slider], [role=radio][tabindex="0"], [tabindex]:not([tabindex="-1"])';

function reducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export interface StoreOptions {
  initialValues?: FormValues;
  validateOn?: ValidateOn;
  onFinish?: (values: FormValues) => unknown;
  onFinishFailed?: (errors: FormError[]) => void;
  onValuesChange?: (changed: { name: string; value: unknown }, values: FormValues) => void;
  scrollToFirstError?: boolean;
}

/** The state behind one form. Create it with `useForm()`; a `<Form>` without `form` makes its own. */
export class FormStore implements FormInstance {
  options: StoreOptions = {};
  strings!: Strings;
  private initial: FormValues = {};
  private values: FormValues = {};
  private errors = new Map<string, string>();
  private validatingSet = new Set<string>();
  private touched = new Set<string>();
  private seq = new Map<string, number>();
  private fields = new Map<string, FieldRegistration[]>();
  private listeners = new Set<() => void>();
  private snapshots = new Map<string, FieldSnapshot>();
  private formSnapshot: FormSnapshot | null = null;
  private lastForm: FormSnapshot | null = null;
  private submitting = false;
  private submitCount = 0;
  private resetCount = 0;
  private started = false;

  /** Takes the initial values once, on the Form's first render. */
  init(initialValues: FormValues | undefined) {
    if (this.started) return;
    this.started = true;
    this.initial = initialValues ?? {};
    this.values = this.initial;
  }

  /** Sets a field's starting value when the form has none for it (FormField `initialValue`). */
  seed(name: string, value: unknown) {
    if (value === undefined || getPath(this.values, name) !== undefined) return;
    this.values = setPath(this.values, name, value);
    this.initial = setPath(this.initial, name, value);
  }

  // ---- subscriptions -------------------------------------------------------------------------------------------

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** Drops cached snapshots of `name`, its ancestors and descendants, then tells every subscriber. */
  private changed(name?: string) {
    if (name === undefined) this.snapshots.clear();
    else
      for (const key of [...this.snapshots.keys()])
        if (within(key, name) || within(name, key)) this.snapshots.delete(key);
    this.formSnapshot = null;
    for (const l of [...this.listeners]) l();
  }

  field(name: string): FieldSnapshot {
    let snap = this.snapshots.get(name);
    if (!snap) {
      snap = {
        value: getPath(this.values, name),
        error: this.errors.get(name),
        validating: this.validatingSet.has(name),
      };
      this.snapshots.set(name, snap);
    }
    return snap;
  }

  form(): FormSnapshot {
    if (this.formSnapshot) return this.formSnapshot;
    const next: FormSnapshot = {
      submitting: this.submitting,
      submitCount: this.submitCount,
      resetCount: this.resetCount,
      errors: this.getErrors(),
    };
    // Keep the last object while nothing in it changed, so typing in a field does not re-render the Form.
    const last = this.lastForm;
    const same =
      last &&
      last.submitting === next.submitting &&
      last.submitCount === next.submitCount &&
      last.resetCount === next.resetCount &&
      last.errors.length === next.errors.length &&
      last.errors.every((e, i) => e.name === next.errors[i]!.name && e.message === next.errors[i]!.message);
    this.formSnapshot = this.lastForm = same ? last : next;
    return this.formSnapshot;
  }

  // ---- registration -------------------------------------------------------------------------------------------

  register(name: string, reg: FieldRegistration): () => void {
    const list = this.fields.get(name) ?? [];
    list.push(reg);
    this.fields.set(name, list);
    return () => {
      const now = this.fields.get(name)?.filter((r) => r !== reg) ?? [];
      if (now.length) this.fields.set(name, now);
      else {
        this.fields.delete(name);
        // A field that left the page no longer blocks the submit. Checked a beat later: a FormList row that moved
        // re-registers under its new name in the same commit, and the error that moved with it must stay.
        queueMicrotask(() => {
          if (this.fields.has(name)) return;
          const hadError = this.errors.delete(name);
          if (this.validatingSet.delete(name) || hadError) this.changed(name);
        });
      }
    };
  }

  private reg(name: string): FieldRegistration | undefined {
    return this.fields.get(name)?.at(-1);
  }

  /** Names on the page, in page order. */
  private ordered(names: Iterable<string>): string[] {
    const withEl = [...names].map((n) => ({
      n,
      el: this.reg(n)?.element() ?? null,
    }));
    return withEl
      .sort((a, b) => {
        if (!a.el || !b.el) return 0;
        return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      })
      .map((x) => x.n);
  }

  // ---- values -------------------------------------------------------------------------------------------------

  getValue(name: string): unknown {
    return getPath(this.values, name);
  }

  getValues(registeredOnly = false): FormValues {
    if (!registeredOnly) return this.values;
    const names = [...this.fields.keys()].sort();
    let out: FormValues = {};
    for (const n of names) {
      if (names.some((o) => o !== n && within(n, o))) continue; // inside a registered list
      out = setPath(out, n, getPath(this.values, n));
    }
    return out;
  }

  setValue(name: string, value: unknown) {
    this.values = setPath(this.values, name, value);
    if (this.errors.has(name)) this.errors.delete(name);
    this.changed(name);
    this.options.onValuesChange?.({ name, value }, this.values);
    const mode = this.reg(name)?.validateOn ?? this.options.validateOn ?? "blur";
    if (mode === "change" || this.errorShown(name)) void this.validateField(name, mode === "change");
    for (const [other, regs] of this.fields) {
      if (
        other !== name &&
        regs.some((r) => r.dependencies?.some((d) => within(name, d) || within(d, name))) &&
        this.errorShown(other)
      )
        void this.validateField(other, false);
    }
  }

  setValues(values: FormValues) {
    for (const [k, v] of Object.entries(values)) this.values = setPath(this.values, k, v);
    this.changed();
  }

  /** The field already showed an error, was left, or the form was submitted: keep its error current. */
  private errorShown(name: string): boolean {
    return this.errors.has(name) || this.touched.has(name) || this.submitCount > 0;
  }

  blur(name: string) {
    this.touched.add(name);
    const mode = this.reg(name)?.validateOn ?? this.options.validateOn ?? "blur";
    if (mode !== "submit" || this.submitCount > 0) void this.validateField(name, true);
  }

  // ---- errors -------------------------------------------------------------------------------------------------

  setError(name: string, message: string | undefined) {
    if (message) this.errors.set(name, message);
    else this.errors.delete(name);
    this.changed(name);
  }

  getError(name: string): string | undefined {
    return this.errors.get(name);
  }

  getErrors(): FormError[] {
    return this.ordered(this.errors.keys()).map((name) => ({
      name,
      label: this.reg(name)?.label,
      message: this.errors.get(name)!,
    }));
  }

  /** Runs a field's rules. `withAsync` false skips async rules (typing) and keeps the field free of their errors. */
  async validateField(name: string, withAsync = true): Promise<string | undefined> {
    const reg = this.reg(name);
    if (!reg) return undefined;
    const n = (this.seq.get(name) ?? 0) + 1;
    this.seq.set(name, n);
    const result = checkRules(this.getValue(name), reg.rules, reg.label, this.values, this.strings);
    let error = result.error;
    if (!error && result.pending && withAsync) {
      this.validatingSet.add(name);
      this.changed(name);
      try {
        error = (await Promise.all(result.pending)).find((m): m is string => !!m);
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
      if (this.seq.get(name) !== n) return this.errors.get(name); // a newer check took over
    }
    const wasValidating = this.validatingSet.delete(name);
    const before = this.errors.get(name);
    if (error) this.errors.set(name, error);
    else this.errors.delete(name);
    if (before !== error || wasValidating) this.changed(name);
    return error;
  }

  async validate(names?: readonly string[]): Promise<FormError[]> {
    const targets = names ?? [...this.fields.keys()];
    await Promise.all(targets.map((n) => this.validateField(n, true)));
    const set = new Set(targets);
    return this.getErrors().filter((e) => set.has(e.name));
  }

  // ---- submit and reset ---------------------------------------------------------------------------------------

  async submit(): Promise<void> {
    if (this.submitting) return;
    this.submitCount++;
    for (const n of this.fields.keys()) this.touched.add(n);
    this.changed();
    const errors = await this.validate();
    if (errors.length) {
      this.options.onFinishFailed?.(errors);
      if (this.options.scrollToFirstError !== false) this.focusField(errors[0]!.name);
      return;
    }
    this.submitting = true;
    this.changed();
    try {
      await this.options.onFinish?.(this.getValues(true));
    } finally {
      this.submitting = false;
      this.changed();
    }
  }

  reset(values?: FormValues) {
    this.values = values ?? this.initial;
    if (values) this.initial = values;
    this.errors.clear();
    this.touched.clear();
    this.validatingSet.clear();
    this.seq.clear();
    this.submitCount = 0;
    this.resetCount++;
    this.changed();
  }

  focusField(name?: string) {
    const target = name ?? this.getErrors()[0]?.name;
    if (target === undefined) return;
    const el = this.reg(target)?.element();
    if (!el) return;
    el.scrollIntoView?.({
      block: "center",
      behavior: reducedMotion() ? "auto" : "smooth",
    });
    el.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll: true });
  }

  // ---- lists --------------------------------------------------------------------------------------------------

  /**
   * Applies a row operation to the array at `name` and moves the rows' errors and touched marks with them, so an
   * error stays on the row it belongs to. `map(oldIndex)` gives the new index, or -1 for a removed row.
   */
  listChange(name: string, next: unknown[], map: (old: number) => number) {
    const prefix = name + ".";
    const remap = <T>(entries: Iterable<[string, T]>) => {
      const out: [string, T][] = [];
      for (const [key, v] of entries) {
        if (!key.startsWith(prefix)) {
          out.push([key, v]);
          continue;
        }
        const [index, ...rest] = key.slice(prefix.length).split(".");
        const to = map(Number(index));
        if (to >= 0) out.push([[name, to, ...rest].join("."), v]);
      }
      return out;
    };
    this.errors = new Map(remap(this.errors));
    this.touched = new Set(remap([...this.touched].map((k) => [k, true] as [string, boolean])).map(([k]) => k));
    this.values = setPath(this.values, name, next);
    this.changed(name);
    this.options.onValuesChange?.({ name, value: next }, this.values);
    if (this.errorShown(name)) void this.validateField(name, false);
  }
}
