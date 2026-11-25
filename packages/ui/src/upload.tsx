"use client";

import { useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from "react";

import { Button } from "./button.js";
import { fieldError, fieldHint, fieldLabel, focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { fieldButton, type FieldShellProps } from "./field.js";
import { CameraIcon, CloseIcon, CloudUploadIcon, FileIcon, ImagePlusIcon, RetryIcon, UploadIcon } from "./icons.js";
import { Progress } from "./progress.js";
import { formatString, type Locale, type Strings } from "./strings.js";
import { useStrings, useTheme } from "./theme-provider.js";

/** `button` (default) · `dropzone` (a big drop target) · `picture-card` (a grid of image tiles). */
export type UploadVariant = "button" | "dropzone" | "picture-card";

export type UploadStatus = "uploading" | "done" | "error";

/** One file in an Upload's list. The app sets `status` / `progress` as its upload goes. */
export interface UploadFile {
  id: string;
  name: string;
  /** Bytes. */
  size?: number;
  status: UploadStatus;
  /** 0–100 while uploading; left out = indeterminate. */
  progress?: number;
  /** Why it failed (default: strings `uploadFailed`). */
  error?: string;
  /** Where the uploaded file lives: the name links to it, picture cards show it. */
  url?: string;
  /** A preview image for picture cards (an object URL, a CDN thumbnail). */
  thumbnail?: string;
  /** The picked File (set by the component in uncontrolled mode). */
  file?: File;
}

export type UploadRejectReason = "size" | "type" | "count";

export interface UploadRejection {
  file: File;
  reason: UploadRejectReason;
}

export interface UploadProps extends FieldShellProps {
  variant?: UploadVariant;
  /** As `<input accept>`: "image/*,.pdf". Checked on drop too. */
  accept?: string;
  /** Bytes; larger files are rejected. */
  maxSize?: number;
  /** Files beyond it are rejected; the button and add tile hide at the limit. `1` replaces the file. */
  maxCount?: number;
  /** Several files per pick (default: unless `maxCount` is 1). */
  multiple?: boolean;
  /** Phones: a "Chụp ảnh" button that opens the camera. */
  camera?: boolean;
  /** The file list. */
  value?: readonly UploadFile[];
  defaultValue?: readonly UploadFile[];
  /** Any change the component makes to the list (added in uncontrolled mode, removed). */
  onValueChange?: (files: UploadFile[]) => void;
  /** Accepted new files. Controlled: add entries (status `uploading`) and start the upload here. */
  onSelect?: (files: File[]) => void;
  onReject?: (rejections: UploadRejection[]) => void;
  /** The retry button of a failed file. */
  onRetry?: (file: UploadFile) => void;
  /** Return `false` to keep the file. */
  onRemove?: (file: UploadFile) => boolean | void;
  disabled?: boolean;
  required?: boolean;
  /** Submitted with a form under this name. */
  name?: string;
  /** Layout only. */
  className?: string;
}

/* ---------------- helpers ---------------- */

const UNITS = ["KB", "MB", "GB", "TB"];

/**
 * A file size for people: "512 B", "1,2 MB" (vi) / "1.2 MB" (en), "12 MB" — 1024-based, one decimal under 10 (a
 * trailing ",0" dropped), none from 10, no digit grouping. Flutter: `ThUpload.formatSize`.
 */
export function formatFileSize(bytes: number, locale: Locale = "vi"): string {
  if (bytes < 1024) return `${Math.max(0, Math.round(bytes))} B`;
  let n = bytes / 1024;
  let unit = 0;
  while (n >= 1024 && unit < UNITS.length - 1) {
    n /= 1024;
    unit++;
  }
  const digits = n < 10 ? 1 : 0;
  const text = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
    maximumFractionDigits: digits,
    useGrouping: false,
  }).format(n);
  return `${text} ${UNITS[unit]}`;
}

const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "gif", "webp", "heic", "svg", "avif"];

/**
 * True when `file` fits an `accept` list ("image/*,.pdf,application/zip"): extensions, `type/*` wildcards (by MIME
 * type, or for images by extension when the type is unknown) and exact MIME types. An empty `accept` takes anything.
 */
export function acceptsFile(file: { name: string; type?: string }, accept: string | undefined): boolean {
  const rules = (accept ?? "")
    .split(",")
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const ext = name.includes(".") ? name.slice(name.lastIndexOf(".") + 1) : "";
  const type = (file.type ?? "").toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) {
      const group = rule.slice(0, -1);
      if (type) return type.startsWith(group);
      return group === "image/" && IMAGE_EXTENSIONS.includes(ext);
    }
    return type === rule;
  });
}

function rejectionText(r: UploadRejection, s: Strings, locale: Locale, maxSize?: number, maxCount?: number): string {
  if (r.reason === "size") return formatString(s.fileTooLarge, { name: r.file.name, max: formatFileSize(maxSize ?? 0, locale) });
  if (r.reason === "type") return formatString(s.fileTypeRejected, { name: r.file.name });
  return formatString(s.tooManyFiles, { max: maxCount ?? 0 });
}

let counter = 0;
const newId = () => `upload-${Date.now().toString(36)}-${(counter++).toString(36)}`;

function previewOf(file: File): string | undefined {
  if (!file.type.startsWith("image/") || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return undefined;
  return URL.createObjectURL(file);
}

function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    const mq = typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia("(pointer: coarse)") : null;
    if (!mq) return;
    setCoarse(mq.matches);
    const on = () => setCoarse(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return coarse;
}

/* ---------------- the component ---------------- */

/**
 * Choosing files to send — a button, a drop zone or picture cards — and the list of chosen files with progress,
 * errors, retry and remove. Uploading stays in the app: it gets files through `onSelect` and sets each file's status.
 * Spec: docs/components/upload.md.
 */
export function Upload({
  label,
  hideLabel = false,
  hint,
  error,
  variant = "button",
  accept,
  maxSize,
  maxCount,
  multiple,
  camera = false,
  value,
  defaultValue,
  onValueChange,
  onSelect,
  onReject,
  onRetry,
  onRemove,
  disabled = false,
  required,
  name,
  className,
}: UploadProps) {
  const s = useStrings();
  const { locale } = useTheme();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const coarse = useCoarsePointer();
  const [inner, setInner] = useState<readonly UploadFile[]>(defaultValue ?? []);
  const files = value ?? inner;
  const [rejected, setRejected] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const [announce, setAnnounce] = useState("");
  const statuses = useRef(new Map<string, UploadStatus>());

  const many = multiple ?? maxCount !== 1;
  const full = maxCount !== undefined && maxCount !== 1 && files.length >= maxCount;
  const shownError = error || rejected || undefined;
  const invalid = !!shownError;

  // Announce status changes the app makes ("bai-tap.pdf: Đã tải lên").
  useEffect(() => {
    const seen = statuses.current;
    let message = "";
    for (const f of files) {
      const before = seen.get(f.id);
      if (before !== undefined && before !== f.status) {
        message = `${f.name}: ${statusText(f, s)}`;
      }
    }
    statuses.current = new Map(files.map((f) => [f.id, f.status]));
    if (message) setAnnounce(message);
  }, [files, s]);

  function update(next: UploadFile[]) {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  }

  function take(list: File[]) {
    if (disabled || list.length === 0) return;
    const rejections: UploadRejection[] = [];
    const accepted: File[] = [];
    const replace = maxCount === 1;
    const room = maxCount === undefined ? Infinity : replace ? 1 : Math.max(0, maxCount - files.length);
    for (const file of many ? list : list.slice(0, 1)) {
      if (!acceptsFile(file, accept)) rejections.push({ file, reason: "type" });
      else if (maxSize !== undefined && file.size > maxSize) rejections.push({ file, reason: "size" });
      else if (accepted.length >= room) rejections.push({ file, reason: "count" });
      else accepted.push(file);
    }
    setRejected(rejections.length ? rejections.map((r) => rejectionText(r, s, locale, maxSize, maxCount)).join(". ") : null);
    if (rejections.length) onReject?.(rejections);
    if (accepted.length === 0) return;
    onSelect?.(accepted);
    if (value === undefined) {
      const added = accepted.map<UploadFile>((file) => ({
        id: newId(),
        name: file.name,
        size: file.size,
        status: "done",
        file,
        thumbnail: previewOf(file),
      }));
      update(replace ? added : [...files, ...added]);
    }
  }

  function remove(file: UploadFile) {
    if (onRemove?.(file) === false) return;
    setRejected(null);
    update(files.filter((f) => f.id !== file.id));
  }

  const open = () => !disabled && input.current?.click();

  const dropHandlers = {
    onDragEnter: (e: DragEvent) => {
      if (disabled) return;
      e.preventDefault();
      depth.current++;
      setOver(true);
    },
    onDragOver: (e: DragEvent) => {
      if (disabled) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: () => {
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setOver(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      if (disabled) return;
      take(Array.from(e.dataTransfer?.files ?? []));
    },
  };

  const describedBy = [invalid ? `${id}-error` : hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;

  const cameraButton = camera && coarse && !full && (
    <Button
      type="button"
      variant="secondary"
      leading={<CameraIcon aria-hidden />}
      disabled={disabled}
      onClick={() => cameraInput.current?.click()}
    >
      {s.takePhoto}
    </Button>
  );

  let picker: ReactNode;
  if (variant === "dropzone") {
    picker = (
      <>
        {!full && (
          <button
            type="button"
            disabled={disabled}
            onClick={open}
            aria-describedby={describedBy}
            {...dropHandlers}
            className={cn(
              "flex w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed p-6 text-center",
              transitionColors,
              focusRing,
              over ? "border-accent bg-accent-soft" : invalid ? "border-danger bg-paper-card" : "border-rule-strong bg-paper-card hover:border-accent",
              "disabled:cursor-not-allowed disabled:opacity-45",
            )}
          >
            <CloudUploadIcon aria-hidden className={cn("mb-1 size-icon-lg", over ? "text-accent" : "text-ink-faint")} />
            <span className="text-label text-ink">{s.dropFiles}</span>
            <span className="text-small text-ink-faint">{s.orChooseFile}</span>
          </button>
        )}
        {cameraButton && <div className="mt-2">{cameraButton}</div>}
      </>
    );
  } else if (variant === "button") {
    picker =
      full && !cameraButton ? null : (
        <div className="flex flex-wrap gap-2" {...dropHandlers}>
          {!full && (
            <Button type="button" variant="secondary" leading={<UploadIcon aria-hidden />} disabled={disabled} onClick={open} aria-describedby={describedBy}>
              {s.upload}
            </Button>
          )}
          {cameraButton}
        </div>
      );
  }

  const list =
    variant === "picture-card" ? (
      <ul role="list" className="flex flex-wrap gap-2" {...dropHandlers}>
        {files.map((f) => (
          <PictureTile key={f.id} file={f} s={s} disabled={disabled} onRetry={onRetry} onRemove={() => remove(f)} />
        ))}
        {!full && (
          <li className="flex">
            <button
              type="button"
              disabled={disabled}
              onClick={open}
              aria-describedby={describedBy}
              className={cn(
                "flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed text-small text-ink-soft",
                transitionColors,
                focusRing,
                over ? "border-accent bg-accent-soft" : "border-rule-strong bg-paper-card hover:border-accent hover:text-ink",
                "disabled:cursor-not-allowed disabled:opacity-45",
              )}
            >
              <ImagePlusIcon aria-hidden className="size-icon" />
              {s.addFile}
            </button>
          </li>
        )}
        {cameraButton && <li className="flex items-center">{cameraButton}</li>}
      </ul>
    ) : files.length > 0 ? (
      <ul role="list" className="mt-2 flex flex-col">
        {files.map((f) => (
          <FileRow key={f.id} file={f} s={s} locale={locale} disabled={disabled} onRetry={onRetry} onRemove={() => remove(f)} />
        ))}
      </ul>
    ) : null;

  return (
    <div role="group" aria-labelledby={`${id}-label`} className={cn("flex min-w-0 flex-col", className)}>
      <span id={`${id}-label`} className={cn(fieldLabel, hideLabel ? "sr-only" : "mb-1.5")}>
        {label}
      </span>
      <input
        ref={input}
        type="file"
        hidden
        tabIndex={-1}
        accept={accept}
        multiple={many}
        name={name}
        required={required && files.length === 0}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => {
          take(Array.from(e.target.files ?? []));
          if (!name) e.target.value = "";
        }}
      />
      {camera && (
        <input
          ref={cameraInput}
          type="file"
          hidden
          tabIndex={-1}
          accept="image/*"
          capture="environment"
          disabled={disabled}
          aria-label={s.takePhoto}
          onChange={(e) => {
            take(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      )}
      {picker}
      {list}
      {!invalid && hint && (
        <p id={`${id}-hint`} className={cn(fieldHint, "mt-1.5")}>
          {hint}
        </p>
      )}
      <div aria-live="polite">
        {invalid && (
          <p id={`${id}-error`} className={cn(fieldError, "mt-1.5")}>
            {shownError}
          </p>
        )}
      </div>
      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
    </div>
  );
}

interface ItemProps {
  file: UploadFile;
  s: Strings;
  disabled: boolean;
  onRetry?: (file: UploadFile) => void;
  onRemove: () => void;
}

function statusText(file: UploadFile, s: Strings): string {
  return file.status === "done" ? s.uploaded : file.status === "error" ? (file.error ?? s.uploadFailed) : s.uploading;
}

/** The × on a picture tile: a 28 disc on the image, its hit area grown to 44. */
const tileRemoveClass = cn(
  "absolute end-1 top-1 grid size-7 cursor-pointer place-items-center rounded-full bg-paper-card text-ink shadow-1 outline-none",
  "before:absolute before:-inset-2 hover:bg-paper-shade disabled:cursor-not-allowed disabled:opacity-45",
  transitionColors,
  focusRing,
);

function RemoveButton({ file, s, disabled, onRemove, tile = false }: Pick<ItemProps, "file" | "s" | "disabled" | "onRemove"> & { tile?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={formatString(s.removeFile, { name: file.name })}
      onClick={onRemove}
      className={tile ? tileRemoveClass : fieldButton}
    >
      <CloseIcon aria-hidden className="size-icon" />
    </button>
  );
}

function FileRow({ file, s, locale, disabled, onRetry, onRemove }: ItemProps & { locale: Locale }) {
  const name =
    file.url && file.status === "done" ? (
      <a href={file.url} target="_blank" rel="noreferrer" className={cn("truncate text-accent underline-offset-2 hover:underline", focusRing, "rounded-sm")}>
        {file.name}
      </a>
    ) : (
      <span className="truncate">{file.name}</span>
    );
  return (
    <li className="flex min-h-hit items-center gap-3 border-b border-rule py-1.5 text-body last:border-b-0">
      <FileIcon aria-hidden className={cn("size-icon shrink-0", file.status === "error" ? "text-danger" : "text-ink-faint")} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 items-baseline gap-2">
          {name}
          {file.size !== undefined && file.status !== "error" && (
            <span className="shrink-0 text-small text-ink-faint tabular-nums">{formatFileSize(file.size, locale)}</span>
          )}
          {file.status === "done" && <span className="sr-only">{s.uploaded}</span>}
        </div>
        {file.status === "uploading" && (
          <Progress size="sm" value={file.progress ?? null} label={`${s.uploading} ${file.name}`} />
        )}
        {file.status === "error" && <span className="text-small text-danger">{file.error ?? s.uploadFailed}</span>}
      </div>
      {file.status === "error" && onRetry && (
        <button type="button" disabled={disabled} aria-label={`${s.retry} ${file.name}`} onClick={() => onRetry(file)} className={fieldButton}>
          <RetryIcon aria-hidden className="size-icon" />
        </button>
      )}
      <RemoveButton file={file} s={s} disabled={disabled} onRemove={onRemove} />
    </li>
  );
}

function PictureTile({ file, s, disabled, onRetry, onRemove }: ItemProps) {
  const src = file.thumbnail ?? (file.status === "done" ? file.url : undefined);
  return (
    <li className="relative flex size-24 shrink-0 overflow-hidden rounded-md border border-rule bg-paper-shade">
      {src ? (
        <img src={src} alt={file.name} className="size-full object-cover" />
      ) : (
        <span className="flex size-full flex-col items-center justify-center gap-1 p-2 text-center text-small text-ink-soft">
          <FileIcon aria-hidden className="size-icon shrink-0" />
          <span className="w-full truncate">{file.name}</span>
        </span>
      )}
      {file.status === "uploading" && (
        <span className="absolute inset-0 grid place-items-center bg-paper/70">
          <Progress type="circle" size="sm" value={file.progress ?? null} label={`${s.uploading} ${file.name}`} />
        </span>
      )}
      {file.status === "error" && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-paper/70 p-1 text-center">
          <span className="line-clamp-2 text-small text-danger">{file.error ?? s.uploadFailed}</span>
          {onRetry && (
            <button
              type="button"
              disabled={disabled}
              aria-label={`${s.retry} ${file.name}`}
              onClick={() => onRetry(file)}
              className={cn(fieldButton, "bg-paper-card")}
            >
              <RetryIcon aria-hidden className="size-icon" />
            </button>
          )}
        </span>
      )}
      {file.status === "done" && <span className="sr-only">{s.uploaded}</span>}
      <RemoveButton
        file={file}
        s={s}
        disabled={disabled}
        onRemove={onRemove}
        tile
      />
    </li>
  );
}
