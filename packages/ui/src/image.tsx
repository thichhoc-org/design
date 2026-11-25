"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { focusRing } from "./classes.js";
import { cn } from "./cn.js";
import { useControllable } from "./controllable.js";
import { IconButton } from "./icon-button.js";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  ExpandIcon,
  ImageOffIcon,
  RotateLeftIcon,
  RotateRightIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "./icons.js";
import { useReducedMotion } from "./motion.js";
import { Skeleton } from "./skeleton.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

export type ImageFit = "cover" | "contain";

/** One picture of a gallery or a viewer. */
export interface ImageItem {
  src: string;
  /** Required; names the viewer too. */
  alt: string;
}

export interface ImageProps {
  src: string;
  /** Required. `""` marks a decorative image (not with `preview`). */
  alt: string;
  width?: number;
  height?: number;
  /** Width / height: reserves the box before the image arrives. */
  ratio?: number;
  fit?: ImageFit;
  /** `true`: the ground shimmers while loading (default). A string: a low-res image shown blurred meanwhile. */
  placeholder?: boolean | string;
  /** Shown when `src` fails; without it, an icon and "Không tải được ảnh". */
  fallback?: string;
  /** Click / Enter opens the viewer (zoom, rotate). */
  preview?: boolean;
  /** Layout only. */
  className?: string;
}

type Status = "loading" | "loaded" | "error";

/** Load state of an <img>, reset when `src` changes; an image already in the cache counts as loaded at once. */
function useLoad(src: string) {
  const ref = useRef<HTMLImageElement>(null);
  const [status, setStatus] = useState<Status>("loading");
  useLayoutEffect(() => {
    const img = ref.current;
    setStatus(img?.complete && img.naturalWidth > 0 ? "loaded" : "loading");
  }, [src]);
  return { ref, status, onLoad: () => setStatus("loaded"), onError: () => setStatus("error") };
}

/** The picture in its box: placeholder, image, fallback. Shared by Image and the gallery thumbnails. */
function Picture({ src, alt, fit = "cover", placeholder = true, fallback, ratio, width, height, className }: ImageProps) {
  const t = useStrings();
  const main = useLoad(src);
  const failed = main.status === "error";
  const showFallback = failed && fallback !== undefined;
  const style: CSSProperties = { width, height, aspectRatio: ratio };
  return (
    <span className={cn("relative inline-flex overflow-hidden rounded-md bg-paper-shade align-top", className)} style={style}>
      {main.status === "loading" && placeholder === true && (
        <Skeleton shape="block" className="absolute inset-0 size-full rounded-none" />
      )}
      {main.status === "loading" && typeof placeholder === "string" && (
        <img src={placeholder} alt="" aria-hidden className={cn("absolute inset-0 size-full scale-110 blur-md", fit === "cover" ? "object-cover" : "object-contain")} />
      )}
      {failed && !showFallback ? (
        <span role="img" aria-label={alt ? `${alt}: ${t.imageError}` : t.imageError} className="flex size-full min-h-[calc(var(--space-unit)*24)] flex-col items-center justify-center gap-1 p-2 text-center text-small text-ink-soft">
          <ImageOffIcon aria-hidden className="size-icon-lg" />
          <span aria-hidden>{t.imageError}</span>
        </span>
      ) : (
        <img
          ref={main.ref}
          src={showFallback ? fallback : src}
          alt={alt}
          width={width}
          height={height}
          onLoad={main.onLoad}
          onError={showFallback ? undefined : main.onError}
          className={cn(
            "size-full transition-opacity duration-(--duration-base) ease-standard",
            fit === "cover" ? "object-cover" : "object-contain",
            main.status === "loading" && "opacity-0",
          )}
        />
      )}
    </span>
  );
}

/** A button around a picture that opens the viewer, with an expand badge on hover / focus. */
function PreviewButton({ alt, onOpen, children, className }: { alt: string; onOpen: () => void; children: ReactNode; className?: string }) {
  const t = useStrings();
  return (
    <button
      type="button"
      aria-label={formatString(t.openPreview, { alt })}
      onClick={onOpen}
      className={cn("group relative inline-flex cursor-zoom-in rounded-md align-top", focusRing, className)}
    >
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute right-2 bottom-2 grid size-control-sm place-items-center rounded-pill bg-paper-card text-ink opacity-0 shadow-1 transition-opacity duration-(--duration-fast) ease-standard group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <ExpandIcon className="size-icon-sm" />
      </span>
    </button>
  );
}

/**
 * A picture with a placeholder while it loads, a fallback when it fails and an optional viewer.
 * Spec: docs/components/image.md.
 */
export function Image(props: ImageProps) {
  const [open, setOpen] = useState(false);
  if (!props.preview) return <Picture {...props} />;
  return (
    <>
      <PreviewButton alt={props.alt} onOpen={() => setOpen(true)} className={props.className}>
        <Picture {...props} className={undefined} />
      </PreviewButton>
      <ImagePreview images={[{ src: props.src, alt: props.alt }]} open={open} onOpenChange={setOpen} />
    </>
  );
}

export interface ImageGalleryProps {
  images: ImageItem[];
  /** Layout only. */
  className?: string;
}

/** A wrapping grid of square thumbnails; each opens the viewer at itself, which then steps through all of them. */
export function ImageGallery({ images, className }: ImageGalleryProps) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  return (
    <>
      <ul className={cn("grid grid-cols-[repeat(auto-fill,minmax(calc(var(--space-unit)*24),1fr))] gap-2", className)}>
        {images.map((img, i) => (
          <li key={`${img.src}-${i}`} className="flex">
            <PreviewButton
              alt={img.alt}
              className="w-full"
              onOpen={() => {
                setIndex(i);
                setOpen(true);
              }}
            >
              <Picture src={img.src} alt={img.alt} ratio={1} className="w-full" />
            </PreviewButton>
          </li>
        ))}
      </ul>
      <ImagePreview images={images} index={index} onIndexChange={setIndex} open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Zoom steps ×1.5 between 1 and 4. */
const ZOOM_STEP = 1.5;
const ZOOM_MAX = 4;

export interface ImagePreviewProps {
  images: ImageItem[];
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The full-screen viewer on its own: zoom, rotate, reset and, for several images, previous / next. */
export function ImagePreview({ images, index: indexProp, defaultIndex = 0, onIndexChange, open, onOpenChange }: ImagePreviewProps) {
  const t = useStrings();
  const reduced = useReducedMotion();
  const [current, setCurrent] = useControllable(indexProp, defaultIndex, onIndexChange);
  const count = images.length;
  const index = Math.min(Math.max(current, 0), Math.max(count - 1, 0));
  const image = images[index];
  const [scale, setScale] = useState(1);
  const [turns, setTurns] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const reset = () => {
    setScale(1);
    setTurns(0);
    setPan({ x: 0, y: 0 });
  };
  useEffect(reset, [index, open]);

  const zoom = (factor: number) => {
    const next = Math.min(Math.max(scale * factor, 1), ZOOM_MAX);
    setScale(next);
    if (next === 1) setPan({ x: 0, y: 0 });
  };
  const step = (by: number) => count > 1 && setCurrent((index + by + count) % count);

  if (!image) return null;
  const tool = (label: string, icon: ReactNode, onClick: () => void, disabled = false) => (
    <IconButton variant="secondary" icon={icon} label={label} onClick={onClick} disabled={disabled} />
  );

  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-50 bg-scrim/90 transition-opacity duration-(--duration-base) ease-standard data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <BaseDialog.Popup
          className="fixed inset-0 z-50 flex flex-col font-body outline-none transition-opacity duration-(--duration-base) ease-standard data-ending-style:opacity-0 data-starting-style:opacity-0"
          onKeyDown={(e) => {
            const actions: Record<string, () => void> = {
              "+": () => zoom(ZOOM_STEP),
              "=": () => zoom(ZOOM_STEP),
              "-": () => zoom(1 / ZOOM_STEP),
              r: () => setTurns(turns + 1),
              R: () => setTurns(turns + 1),
              "0": reset,
              ArrowLeft: () => step(-1),
              ArrowRight: () => step(1),
            };
            const action = actions[e.key];
            if (!action) return;
            e.preventDefault();
            action();
          }}
        >
          <BaseDialog.Title className="sr-only">{image.alt}</BaseDialog.Title>
          <div className="flex justify-end p-(--space-gutter) pt-[max(var(--space-gutter),env(safe-area-inset-top))]">
            <BaseDialog.Close render={<IconButton variant="secondary" icon={<CloseIcon />} label={t.close} />} />
          </div>
          <div
            className={cn("relative min-h-0 flex-1 touch-none overflow-hidden", scale > 1 && (dragging ? "cursor-grabbing" : "cursor-grab"))}
            onWheel={(e) => zoom(e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP)}
            onPointerDown={(e) => {
              if (scale === 1) return;
              e.currentTarget.setPointerCapture?.(e.pointerId);
              drag.current = { x: pan.x, y: pan.y, px: e.clientX, py: e.clientY };
              setDragging(true);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (d) setPan({ x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py });
            }}
            onPointerUp={() => {
              drag.current = null;
              setDragging(false);
            }}
          >
            <img
              key={image.src}
              src={image.src}
              alt={image.alt}
              draggable={false}
              className={cn(
                "absolute inset-0 m-auto max-h-full max-w-full object-contain select-none",
                !dragging && !reduced && "transition-transform duration-(--duration-base) ease-standard",
              )}
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale}) rotate(${turns * 90}deg)` }}
            />
            {count > 1 && (
              <>
                <IconButton
                  className="absolute top-1/2 left-(--space-gutter) -translate-y-1/2"
                  variant="secondary"
                  icon={<ChevronLeftIcon />}
                  label={t.previousImage}
                  onClick={() => step(-1)}
                />
                <IconButton
                  className="absolute top-1/2 right-(--space-gutter) -translate-y-1/2"
                  variant="secondary"
                  icon={<ChevronRightIcon />}
                  label={t.nextImage}
                  onClick={() => step(1)}
                />
              </>
            )}
          </div>
          <div className="flex flex-col items-center gap-2 p-(--space-gutter) pb-[max(var(--space-gutter),env(safe-area-inset-bottom))]">
            {count > 1 && (
              <span aria-live="polite" className="rounded-pill bg-paper-card px-3 py-1 text-small text-ink">
                {formatString(t.imagePosition, { index: index + 1, total: count })}
              </span>
            )}
            <div role="toolbar" aria-label={image.alt} className="flex flex-wrap justify-center gap-2">
              {tool(t.zoomOut, <ZoomOutIcon />, () => zoom(1 / ZOOM_STEP), scale <= 1)}
              {tool(t.zoomIn, <ZoomInIcon />, () => zoom(ZOOM_STEP), scale >= ZOOM_MAX)}
              {tool(t.rotateLeft, <RotateLeftIcon />, () => setTurns(turns - 1))}
              {tool(t.rotateRight, <RotateRightIcon />, () => setTurns(turns + 1))}
              {tool(t.resetView, <ExpandIcon />, reset, scale === 1 && turns === 0)}
            </div>
          </div>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
