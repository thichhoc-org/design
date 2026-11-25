"use client";

/*
 * Form, FormField, FormActions, FormErrorSummary and the hooks around them. Spec: docs/components/form.md.
 * The state lives in form-store.ts; FormList is in form-list.tsx.
 */
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type FocusEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { Popover } from "@base-ui/react/popover";

import { Banner } from "./banner.js";
import { Checkbox } from "./checkbox.js";
import { fieldError, fieldHint, fieldLabel, focusRing, hitPad, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import {
  FormStore,
  type FieldRegistration,
  type FieldSnapshot,
  type FormError,
  type FormInstance,
  type FormSnapshot,
  type FormValues,
  type Rule,
  type ValidateOn,
} from "./form-store.js";
import { Grid, GridItem } from "./grid.js";
import { InfoIcon } from "./icons.js";
import { Spinner } from "./spinner.js";
import { formatString } from "./strings.js";
import { Switch } from "./switch.js";
import { useStrings } from "./theme-provider.js";

/** `vertical`: labels above (default). `horizontal`: labels in a column beside the controls from `sm` up. `inline`:
 * fields in a wrapping row, labels beside them (filter bars). */
export type FormLayout = "vertical" | "horizontal" | "inline";

/** `required`: an asterisk after required labels (default). `optional`: "(không bắt buộc)" after the others. `hidden`:
 * no mark (a form where everything is required and says so once). */
export type FormRequiredMark = "required" | "optional" | "hidden";

interface FormContextValue {
  /** null: the Form does not keep state (react-hook-form or your own drives the fields). */
  store: FormStore | null;
  layout: FormLayout;
  labelSpan: number;
  requiredMark: FormRequiredMark;
  disabled: boolean;
  readOnly: boolean;
  idBase: string;
}

const FormContext = createContext<FormContextValue | null>(null);

/** The wrapper id of field `name` in the form with `idBase`: what the error summary links to. */
const fieldDomId = (idBase: string, name: string) => `${idBase}-${name.replace(/[^\w-]/g, "-")}`;

const FOCUSABLE =
  'input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [role=combobox], [role=slider], [tabindex]:not([tabindex="-1"])';

/** Focuses the first control inside an element. */
export function focusFirstControl(el: Element | null | undefined, preventScroll = false) {
  el?.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll });
}

/** Scrolls an element into view (no animation under reduced motion) and focuses the first control in it. */
export function focusFieldElement(el: HTMLElement | null) {
  if (!el) return;
  const reduce = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView?.({
    block: "center",
    behavior: reduce ? "auto" : "smooth",
  });
  focusFirstControl(el, true);
}

// ---- hooks ---------------------------------------------------------------------------------------------------------

/** A form's state handle, stable across renders: pass it to `<Form form>` to read or set values from outside. */
export function useForm(): FormInstance {
  const ref = useRef<FormStore | null>(null);
  ref.current ??= new FormStore();
  return ref.current;
}

const noSubscribe = () => () => {};
const EMPTY_FIELD: FieldSnapshot = {
  value: undefined,
  error: undefined,
  validating: false,
};
const EMPTY_FORM: FormSnapshot = {
  submitting: false,
  submitCount: 0,
  resetCount: 0,
  errors: [],
};

function useStore(form?: FormInstance): FormStore | null {
  const ctx = useContext(FormContext);
  return (form as FormStore | undefined) ?? ctx?.store ?? null;
}

/** The current value of field `name`, re-rendering when it changes — for fields that depend on others. */
export function useWatch<T = unknown>(name: string, form?: FormInstance): T {
  const store = useStore(form);
  return useSyncExternalStore(
    store?.subscribe ?? noSubscribe,
    () => (store ? store.field(name).value : undefined) as T,
    () => (store ? store.field(name).value : undefined) as T,
  );
}

/** Submitting, submit count and the current errors — for a submit button or your own summary. */
export function useFormState(form?: FormInstance): FormSnapshot {
  const store = useStore(form);
  return useSyncExternalStore(
    store?.subscribe ?? noSubscribe,
    () => store?.form() ?? EMPTY_FORM,
    () => store?.form() ?? EMPTY_FORM,
  );
}

/** The nearest Form's state handle (null outside a Form or in one that keeps no state). */
export function useFormInstance(): FormInstance | null {
  return useContext(FormContext)?.store ?? null;
}

// ---- Form ----------------------------------------------------------------------------------------------------------

interface FormOwnProps {
  /** From `useForm()`, to reach the state from outside. Without it the Form keeps its own. */
  form?: FormInstance;
  initialValues?: FormValues;
  /** After a submit whose every field passed: the values of the fields on the page. A promise marks it submitting. */
  onFinish?: (values: FormValues) => unknown;
  /** After a submit with errors, in page order. */
  onFinishFailed?: (errors: FormError[]) => void;
  onValuesChange?: (changed: { name: string; value: unknown }, values: FormValues) => void;
  /** When fields check themselves; a FormField's own `validateOn` wins. Default `blur`. */
  validateOn?: ValidateOn;
  layout?: FormLayout;
  /** Horizontal layout: the label column's share of 12 from `sm` up (default 4). */
  labelSpan?: number;
  requiredMark?: FormRequiredMark;
  /** Every field disabled. */
  disabled?: boolean;
  /** Every field read-only (a filled form to look over). */
  readOnly?: boolean;
  /** After a failed submit: a danger banner at the top listing every error, each a link to its field. Default true. */
  errorSummary?: boolean;
  /** The summary's errors when something else keeps the state (react-hook-form). */
  errors?: readonly FormError[];
  /** After a failed submit, scroll to the first failing field and focus it. Default true. */
  scrollToFirstError?: boolean;
  children?: ReactNode;
  /** Layout only. */
  className?: string;
}

export type FormProps = FormOwnProps & Omit<ComponentPropsWithRef<"form">, keyof FormOwnProps>;

/**
 * A `<form>` that lays its fields out, keeps their values and rules, and submits only when every field passes. It
 * keeps state when given `form`, `initialValues` or `onFinish`; without them it is layout only and react-hook-form
 * (or your own state) drives the fields. Spec: docs/components/form.md.
 */
export function Form({
  form,
  initialValues,
  onFinish,
  onFinishFailed,
  onValuesChange,
  validateOn = "blur",
  layout = "vertical",
  labelSpan = 4,
  requiredMark = "required",
  disabled = false,
  readOnly = false,
  errorSummary = true,
  errors: givenErrors,
  scrollToFirstError = true,
  children,
  className,
  onSubmit,
  onReset,
  ...rest
}: FormProps) {
  const s = useStrings();
  const idBase = useId();
  const own = useForm() as FormStore;
  const managed = form !== undefined || onFinish !== undefined || initialValues !== undefined;
  const store = managed ? ((form as FormStore | undefined) ?? own) : null;
  if (store) {
    store.init(initialValues);
    store.strings = s;
    store.options = {
      initialValues,
      validateOn,
      onFinish,
      onFinishFailed,
      onValuesChange,
      scrollToFirstError,
    };
  }
  const snap = useSyncExternalStore(
    store?.subscribe ?? noSubscribe,
    () => store?.form() ?? EMPTY_FORM,
    () => store?.form() ?? EMPTY_FORM,
  );
  const shown = givenErrors ?? (snap.submitCount > 0 ? snap.errors : []);
  const span = Math.min(11, Math.max(1, labelSpan));
  // Stable while the settings are, so a keystroke does not re-render every field through the context.
  const ctx = useMemo<FormContextValue>(
    () => ({ store, layout, labelSpan: span, requiredMark, disabled, readOnly, idBase }),
    [store, layout, span, requiredMark, disabled, readOnly, idBase],
  );

  return (
    <FormContext.Provider value={ctx}>
      <form
        noValidate
        aria-busy={snap.submitting || undefined}
        {...rest}
        onSubmit={(e) => {
          onSubmit?.(e);
          if (!store) return;
          e.preventDefault();
          void store.submit();
        }}
        onReset={(e) => {
          onReset?.(e);
          if (!store) return;
          e.preventDefault();
          store.reset();
        }}
        className={cn(
          "min-w-0",
          layout === "inline" ? "flex flex-wrap items-start gap-x-4 gap-y-3" : "flex flex-col gap-5",
          className,
        )}
      >
        {errorSummary && shown.length > 0 && (
          <FormErrorSummary
            errors={shown}
            className={layout === "inline" ? "basis-full" : undefined}
            hrefFor={(name) => `#${fieldDomId(idBase, name)}`}
          />
        )}
        {children}
      </form>
    </FormContext.Provider>
  );
}

// ---- FormErrorSummary ------------------------------------------------------------------------------------------------

export interface FormErrorSummaryProps {
  errors: readonly FormError[];
  /** Defaults to the theme's `formErrorSummary` ("Còn {count} mục cần sửa"). */
  title?: string;
  /** The link of each error (default: `#` + the field wrapper's id inside a Form). */
  hrefFor?: (name: string) => string;
  /** Layout only. */
  className?: string;
}

/**
 * The danger banner at the top of a form after a failed submit: how many fields need fixing and a link to each.
 * A link scrolls to its field and focuses the control. `<Form>` shows it by itself.
 */
export function FormErrorSummary({ errors, title, hrefFor, className }: FormErrorSummaryProps) {
  const s = useStrings();
  const ctx = useContext(FormContext);
  const href = hrefFor ?? ((name: string) => `#${fieldDomId(ctx?.idBase ?? "", name)}`);
  if (!errors.length) return null;
  return (
    <Banner
      tone="danger"
      className={className}
      title={title ?? formatString(s.formErrorSummary, { count: errors.length })}
      body={
        <ul className="flex list-disc flex-col gap-1 ps-5">
          {errors.map((e) => (
            <li key={e.name}>
              <a
                href={href(e.name)}
                onClick={(ev: MouseEvent<HTMLAnchorElement>) => {
                  const id = href(e.name).replace(/^#/, "");
                  const el = document.getElementById(id);
                  if (!el) return;
                  ev.preventDefault();
                  focusFieldElement(el);
                }}
                className={cn("rounded-sm text-ink underline underline-offset-4", transitionColors, focusRing)}
              >
                {e.message}
              </a>
            </li>
          ))}
        </ul>
      }
    />
  );
}

// ---- FormField -----------------------------------------------------------------------------------------------------

/** What a FormField's render function receives, to wire an input that is not one of ours. */
export interface FormFieldRenderProps {
  /** Put on the control: the visible label points at it. */
  id: string;
  name?: string;
  value: unknown;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  error?: string;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  /** Spread onto the control: `id`, `name`, `aria-describedby`, `aria-invalid`, `aria-required`. */
  controlProps: {
    id: string;
    name?: string;
    "aria-describedby"?: string;
    "aria-invalid"?: true;
    "aria-required"?: true;
  };
}

export interface FormFieldProps {
  /** The value's path in the form (`"email"`, `"students.0.name"`). In a Form that keeps state, binds the input. */
  name?: string;
  /**
   * Drawn by the FormField (with the required mark and tooltip); the input keeps it as its accessible name. Defaults
   * to the input's own `label` (`<FormField name="email"><TextField label="Email" /></FormField>`), except for a
   * Checkbox or Switch, whose label is the option beside the box.
   */
  label?: string;
  /** Helper text under the input; replaced by the error. */
  hint?: ReactNode;
  /** A second line under everything, kept while there is an error (a format example, a link). */
  extra?: ReactNode;
  /** More about the field, in a popup from an (i) button after the label. */
  tooltip?: ReactNode;
  /** Marks the label and adds a `required` rule. */
  required?: boolean;
  rules?: readonly Rule[];
  validateOn?: ValidateOn;
  /** Fields this one's rules read: when one of them changes, this one re-checks (once it shows an error). */
  dependencies?: readonly string[];
  /** Starting value when the Form's `initialValues` has none. */
  initialValue?: unknown;
  /** The input's value prop: `value` (default; `checked` for Checkbox and Switch). */
  valueProp?: string;
  /** The input's change callback: `onValueChange` (default; `onCheckedChange` for Checkbox and Switch). */
  trigger?: string;
  /** An error from outside (react-hook-form, the server); wins over the rules'. */
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  /**
   * Who shows hint and error: `control` (the input — every thichhoc field does) or `field` (the FormField, for
   * inputs that cannot: Checkbox, Switch, a render function). Default: decided from the child.
   */
  messages?: "control" | "field";
  /** One input (props are injected), or a render function for any other input. */
  children: ReactElement | ((field: FormFieldRenderProps) => ReactNode);
  /** Layout only. */
  className?: string;
}

const isCheckType = (child: unknown) => isValidElement(child) && (child.type === Checkbox || child.type === Switch);

/** The value out of a change callback's argument: a native event gives its target's value or checked state. */
function valueOf(arg: unknown): unknown {
  if (arg && typeof arg === "object" && "nativeEvent" in arg && "target" in arg) {
    const t = (arg as { target: HTMLInputElement }).target;
    return t.type === "checkbox" ? t.checked : t.value;
  }
  return arg;
}

/** Ids of every popup a control inside `root` owns (an open Select or Autocomplete list). */
function ownsFocus(root: HTMLElement, next: Node | null): boolean {
  if (!next) return false;
  if (root.contains(next)) return true;
  const owned = new Set<string>();
  root.querySelectorAll("[aria-controls]").forEach((el) => {
    for (const id of el.getAttribute("aria-controls")!.split(/\s+/)) owned.add(id);
  });
  for (let el: Element | null = next instanceof Element ? next : next.parentElement; el; el = el.parentElement)
    if (el.id && owned.has(el.id)) return true;
  return false;
}

/**
 * One field of a form: label (with required / optional mark and tooltip), the input, hint or error, extra. In a Form
 * that keeps state and with a `name`, it binds the input — value, change, blur, rules. Spec: docs/components/form.md.
 */
export function FormField({
  name,
  label: labelProp,
  hint,
  extra,
  tooltip,
  required: requiredProp = false,
  rules = [],
  validateOn,
  dependencies,
  initialValue,
  valueProp,
  trigger,
  error: errorProp,
  disabled: disabledProp,
  readOnly: readOnlyProp,
  messages: messagesProp,
  children,
  className,
}: FormFieldProps) {
  const s = useStrings();
  const ctx = useContext(FormContext);
  const localId = useId();
  const store = name !== undefined ? (ctx?.store ?? null) : null;
  const wrapper = useRef<HTMLDivElement>(null);
  const layout = ctx?.layout ?? "vertical";
  const childLabel =
    isValidElement<{ label?: unknown }>(children) && !isCheckType(children) && typeof children.props.label === "string"
      ? children.props.label
      : undefined;
  const label = labelProp ?? childLabel;
  const required = requiredProp || rules.some((r) => r.required);
  const allRules: readonly Rule[] =
    requiredProp && !rules.some((r) => r.required) ? [{ required: true }, ...rules] : rules;

  // One registration per name; its fields follow the latest props.
  const reg = useRef<FieldRegistration>({
    rules: [],
    element: () => wrapper.current,
  });
  reg.current.label = label;
  reg.current.rules = allRules;
  reg.current.validateOn = validateOn;
  reg.current.dependencies = dependencies;
  useLayoutEffect(() => (store && name !== undefined ? store.register(name, reg.current) : undefined), [store, name]);
  if (store && name !== undefined) store.seed(name, initialValue);

  const snap = useSyncExternalStore(
    store?.subscribe ?? noSubscribe,
    () => (store && name !== undefined ? store.field(name) : EMPTY_FIELD),
    () => (store && name !== undefined ? store.field(name) : EMPTY_FIELD),
  );
  const resetCount = useSyncExternalStore(
    store?.subscribe ?? noSubscribe,
    () => store?.form().resetCount ?? 0,
    () => 0,
  );

  const disabled = disabledProp ?? ctx?.disabled ?? false;
  const readOnly = readOnlyProp ?? ctx?.readOnly ?? false;
  const error = errorProp || snap.error || undefined;
  const isFn = typeof children === "function";
  // A plain DOM input (`<input>`, `<select>`) is wired like a render function: real label, our hint and error.
  const native = !isFn && isValidElement(children) && typeof children.type === "string";
  const ownLabel = isFn || native;
  const messages = messagesProp ?? (ownLabel || isCheckType(children) ? "field" : "control");
  const id = ctx && name !== undefined ? fieldDomId(ctx.idBase, name) : `${localId}-field`;
  const controlId = `${id}-control`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  const change = (v: unknown) => store && name !== undefined && store.setValue(name, valueOf(v));
  const blur = (e?: FocusEvent<HTMLDivElement>) => {
    if (!store || name === undefined) return;
    if (e && ownsFocus(e.currentTarget, e.relatedTarget as Node | null)) return;
    store.blur(name);
  };

  const controlProps: FormFieldRenderProps["controlProps"] = {
    id: controlId,
    name,
    "aria-describedby": error ? errorId : hint ? hintId : undefined,
    "aria-invalid": error ? true : undefined,
    "aria-required": required ? true : undefined,
  };
  let control: ReactNode;
  if (typeof children === "function") {
    control = children({
      id: controlId,
      name,
      value: snap.value,
      onChange: change,
      onBlur: () => blur(),
      error,
      invalid: !!error,
      required,
      disabled,
      readOnly,
      controlProps,
    });
  } else if (native) {
    const child = children as ReactElement<Record<string, unknown>>;
    const checkbox = child.props.type === "checkbox" || child.props.type === "radio";
    const inject: Record<string, unknown> = {
      ...controlProps,
      disabled: disabled || undefined,
      readOnly: readOnly || undefined,
    };
    if (store && name !== undefined) {
      if (checkbox) inject.checked = snap.value === true;
      else inject.value = snap.value ?? "";
      const own = child.props.onChange as ((e: unknown) => void) | undefined;
      inject.onChange = (e: unknown) => {
        own?.(e);
        change(e);
      };
    }
    control = cloneElement(child, inject);
  } else {
    const child = Children.only(children) as ReactElement<Record<string, unknown>>;
    const check = isCheckType(child);
    const vp = valueProp ?? (check ? "checked" : "value");
    const tr = trigger ?? (check ? "onCheckedChange" : "onValueChange");
    const inject: Record<string, unknown> = {};
    // A Checkbox or Switch keeps its own label (the option); the FormField's is the question above it.
    if (label !== undefined && !check) {
      inject.label = label;
      inject.hideLabel = true;
    }
    if (messages === "control") {
      if (hint !== undefined) inject.hint = hint;
      if (error) inject.error = error;
    }
    if (required) inject.required = true;
    if (disabled) inject.disabled = true;
    if (readOnly) inject.readOnly = true;
    if (store && name !== undefined) {
      inject[vp] = snap.value;
      const own = child.props[tr] as ((v: unknown) => void) | undefined;
      inject[tr] = (v: unknown) => {
        own?.(v);
        change(v);
      };
      if (child.props.name === undefined) inject.name = name;
      inject.key = resetCount; // a reset remounts the input so it drops any state of its own
    }
    control = cloneElement(child, inject);
  }

  const mark =
    ctx?.requiredMark === "hidden" ? null : required && ctx?.requiredMark !== "optional" ? (
      <span aria-hidden className="ms-0.5 text-danger">
        *
      </span>
    ) : !required && ctx?.requiredMark === "optional" ? (
      <span className="ms-1 font-normal text-ink-faint">{s.formOptional}</span>
    ) : null;

  const focusControl = () => focusFirstControl(wrapper.current?.querySelector("[data-th-control]"));
  const labelRow =
    label === undefined ? null : (
      <div className={cn("flex min-w-0 items-center gap-1", layout === "vertical" && "mb-1.5")}>
        {ownLabel ? (
          <label htmlFor={controlId} className={fieldLabel}>
            {label}
            {mark}
          </label>
        ) : (
          // The input keeps the label as its accessible name; this copy is what sighted users see and click.
          <span aria-hidden onClick={focusControl} className={cn(fieldLabel, !disabled && "cursor-default")}>
            {label}
            {mark}
          </span>
        )}
        {tooltip != null && <FieldTooltip label={label} content={tooltip} />}
      </div>
    );

  const below = (
    <>
      {messages === "field" && (
        <>
          {!error && hint && (
            <p id={hintId} className={cn(fieldHint, "mt-1.5")}>
              {hint}
            </p>
          )}
          <div aria-live="polite">
            {error && (
              <p id={errorId} className={cn(fieldError, "mt-1.5")}>
                {error}
              </p>
            )}
          </div>
        </>
      )}
      <div aria-live="polite">
        {snap.validating && (
          <p className={cn(fieldHint, "mt-1.5 flex items-center gap-2")}>
            <Spinner size="sm" label={null} />
            {s.formValidating}
          </p>
        )}
      </div>
      {extra != null && <div className={cn(fieldHint, "mt-1.5")}>{extra}</div>}
    </>
  );

  const body = (
    <div data-th-control="" className="min-w-0">
      {control}
      {below}
    </div>
  );

  const common = {
    ref: wrapper,
    id,
    onBlur: blur,
    "data-th-field": name ?? "",
  };

  if (layout === "horizontal") {
    const span = ctx!.labelSpan;
    return (
      <Grid {...common} gutter="none" className={className}>
        <GridItem
          span={{ base: 12, sm: span }}
          className={cn(
            "sm:flex sm:min-h-control-md sm:items-center sm:pe-4",
            label === undefined ? "max-sm:hidden" : "max-sm:mb-1.5",
          )}
        >
          {labelRow}
        </GridItem>
        <GridItem span={{ base: 12, sm: 12 - span }}>{body}</GridItem>
      </Grid>
    );
  }
  if (layout === "inline") {
    return (
      <div {...common} className={cn("flex min-w-0 items-start gap-2", className)}>
        {labelRow && <div className="flex min-h-control-md shrink-0 items-center">{labelRow}</div>}
        {body}
      </div>
    );
  }
  return (
    <div {...common} className={cn("flex min-w-0 flex-col", className)}>
      {labelRow}
      {body}
    </div>
  );
}

/** The (i) after a label: hover or press opens the explanation. */
function FieldTooltip({ label, content }: { label: string; content: ReactNode }) {
  const s = useStrings();
  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={300}
        aria-label={formatString(s.formMoreInfo, { label })}
        className={cn(
          "relative grid size-5 shrink-0 cursor-pointer place-items-center rounded-pill text-ink-faint hover:text-ink",
          hitPad,
          transitionColors,
          focusRing,
        )}
      >
        <InfoIcon aria-hidden className="size-icon-sm" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={8} collisionPadding={16} className="z-50">
          <Popover.Popup
            className={cn(
              "max-w-[min(calc(var(--space-unit)*72),calc(100vw-2*var(--space-gutter)))] rounded-md bg-ink px-3 py-2 text-small text-paper shadow-2 outline-none",
              "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
              "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
            )}
          >
            <Popover.Description render={<div />}>{content}</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

// ---- FormActions ---------------------------------------------------------------------------------------------------

export interface FormActionsProps {
  children: ReactNode;
  /** Layout only. */
  className?: string;
}

/** The buttons row of a form, lined up with the controls (beside the label column in a horizontal form). */
export function FormActions({ children, className }: FormActionsProps) {
  const ctx = useContext(FormContext);
  const row = <div className={cn("flex flex-wrap items-center gap-2", className)}>{children}</div>;
  if (ctx?.layout !== "horizontal") return row;
  return (
    <Grid gutter="none">
      <GridItem span={{ base: 12, sm: ctx.labelSpan }} className="max-sm:hidden" />
      <GridItem span={{ base: 12, sm: 12 - ctx.labelSpan }}>{row}</GridItem>
    </Grid>
  );
}

/** Internal: FormList reads the form's context. Not exported from the package. */
export { FormContext, fieldDomId, noSubscribe, EMPTY_FIELD, EMPTY_FORM, type FormContextValue };
