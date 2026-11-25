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

// Navigation (#30): Breadcrumb's "⋯", Tabs' "+", BackToTop, Pagination's next.
export {
  ArrowUp as ArrowUpIcon,
  Ellipsis as EllipsisIcon,
  Plus as PlusIcon,
} from "lucide-react";
// Feedback (#35): Popconfirm's question mark.
export { CircleQuestionMark as CircleHelpIcon, CircleX as CircleXIcon } from "lucide-react";
