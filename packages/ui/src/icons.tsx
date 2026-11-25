/*
 * The few glyphs the components draw themselves (lucide, the same set the
 * Flutter package uses). Apps pass their own icons through `leading`,
 * `trailing` and `icon` props.
 */
export {
  Check as CheckIcon,
  ChevronDown as ChevronDownIcon,
  ChevronRight as ChevronRightIcon,
  CircleAlert as CircleAlertIcon,
  CircleCheck as CircleCheckIcon,
  Copy as CopyIcon,
  ExternalLink as ExternalLinkIcon,
  Inbox as InboxIcon,
  Info as InfoIcon,
  Minus as MinusIcon,
  TriangleAlert as TriangleAlertIcon,
  X as CloseIcon,
} from "lucide-react";

// Layout (#25): PageHeader's back link, AppShell's side-nav toggle.
export { ChevronLeft as ChevronLeftIcon, PanelLeftClose as PanelLeftCloseIcon, PanelLeftOpen as PanelLeftOpenIcon } from "lucide-react";

// Data entry I (#31): clear, password toggle, search, steppers, rating.
export { CircleX as ClearIcon, Eye as EyeIcon, EyeOff as EyeOffIcon, Plus as PlusIcon, Search as SearchIcon, Star as StarIcon } from "lucide-react";
// Navigation (#30): Breadcrumb's "⋯", Tabs' "+", BackToTop, Pagination's next.
// PlusIcon (Tabs' "+") is exported in the Data entry I block above.
export { ArrowUp as ArrowUpIcon, Ellipsis as EllipsisIcon } from "lucide-react";
// Feedback (#35): Popconfirm's question mark.
export { CircleQuestionMark as CircleHelpIcon, CircleX as CircleXIcon } from "lucide-react";
// Table (#26): sort direction and the filter menu. ArrowUpIcon (Navigation) and SearchIcon (Data entry I)
// are exported above and reused.
export { ArrowDown as ArrowDownIcon, ArrowUpDown as ArrowUpDownIcon, ListFilter as FilterIcon } from "lucide-react";
// Overlays and media (#34): Carousel's pause/play, Image's error and viewer tools, QRCode's refresh.
export {
  ImageOff as ImageOffIcon,
  Maximize2 as ExpandIcon,
  Pause as PauseIcon,
  Play as PlayIcon,
  RefreshCw as RefreshIcon,
  RotateCcw as RotateLeftIcon,
  RotateCw as RotateRightIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
} from "lucide-react";
// Data entry II (#36): date and time fields, upload, retry, tree drag handle.
export {
  Calendar as CalendarIcon,
  Camera as CameraIcon,
  Clock as ClockIcon,
  CloudUpload as CloudUploadIcon,
  File as FileIcon,
  GripVertical as GripIcon,
  ImagePlus as ImagePlusIcon,
  RotateCw as RetryIcon,
  Upload as UploadIcon,
} from "lucide-react";
