// @thichhoc-org/ui — React components of the thichhoc design system.
// The contract (names, variants, states) is docs/components/README.md; each component has its own spec beside it.

export { Avatar, avatarTone, initials, type AvatarProps, type AvatarSize } from "./avatar.js";
export { Badge, type BadgeEmphasis, type BadgeProps, type BadgeTone } from "./badge.js";
export { Banner, type BannerProps, type BannerTone } from "./banner.js";
export { Button, buttonClass, type ButtonProps, type ButtonSize, type ButtonVariant } from "./button.js";
export { Card, type CardPadding, type CardProps, type CardTone } from "./card.js";
export { Checkbox, type CheckboxProps } from "./checkbox.js";
export { cn } from "./cn.js";
export { Dialog, DialogClose, type DialogProps } from "./dialog.js";
export { EmptyState, type EmptyStateProps, type EmptyStateTone } from "./empty-state.js";
export {
  IconButton,
  iconButtonClass,
  type IconButtonProps,
  type IconButtonSize,
  type IconButtonVariant,
} from "./icon-button.js";
export { ListRow, type ListRowProps } from "./list-row.js";
export {
  RadioGroup,
  type RadioGroupLayout,
  type RadioGroupProps,
  type RadioGroupSize,
  type RadioOption,
} from "./radio-group.js";
export {
  SegmentedControl,
  type SegmentedControlProps,
  type SegmentedControlSize,
  type SegmentedOption,
} from "./segmented-control.js";
export { Select, type SelectOption, type SelectProps } from "./select.js";
export { Sheet, type SheetProps, type SheetSide } from "./sheet.js";
export { Skeleton, type SkeletonProps, type SkeletonShape } from "./skeleton.js";
export { Spinner, type SpinnerProps, type SpinnerSize } from "./spinner.js";
export { Switch, type SwitchProps } from "./switch.js";
export { Tabs, type TabItem, type TabsProps, type TabsVariant } from "./tabs.js";
export { TextField, type TextFieldProps, type TextFieldType } from "./text-field.js";
export { TextLink, type TextLinkProps, type TextLinkTone } from "./text-link.js";
export {
  toast,
  ToastProvider,
  TOAST_TIMEOUT,
  useToast,
  type ToastAction,
  type ToastOptions,
  type ToastProviderProps,
  type ToastTone,
} from "./toast.js";

// Layout (#25)
export {
  AppShell,
  type AppShellNavItem,
  type AppShellProps,
} from "./app-shell.js";
export { frameClass, gapClass, pageGutter, type FrameWidth, type Gap } from "./frame.js";
export {
  Grid,
  GRID_COLUMNS,
  GridItem,
  resolveSpan,
  type GridBreakpoint,
  type GridGutter,
  type GridItemProps,
  type GridProps,
  type GridSpan,
} from "./grid.js";
export { Masonry, type MasonryProps } from "./masonry.js";
export { PageHeader, type PageHeaderBack, type PageHeaderProps } from "./page-header.js";
export { Space, type SpaceAlign, type SpaceDirection, type SpaceProps } from "./space.js";
export { Splitter, type SplitterOrientation, type SplitterProps } from "./splitter.js";
export {
  Cluster,
  Stack,
  type ClusterAlign,
  type ClusterJustify,
  type ClusterProps,
  type StackAlign,
  type StackProps,
} from "./stack.js";
// Foundations (#28): theme and app providers, built-in strings, icon, typography, divider, affix, watermark, utilities.
export { Affix, type AffixProps } from "./affix.js";
export {
  AppProvider,
  useDialog,
  type AlertOptions,
  type AppProviderProps,
  type ConfirmOptions,
  type DialogApi,
} from "./app-provider.js";
export { Divider, type DividerLabelAlign, type DividerOrientation, type DividerProps } from "./divider.js";
export { Icon, type IconComponent, type IconProps, type IconSize, type IconTone } from "./icon.js";
export { strings, type Locale, type Strings } from "./strings.js";
export {
  ThemeProvider,
  themeAttributes,
  useStrings,
  useTheme,
  type Density,
  type ReducedMotion,
  type Scheme,
  type Theme,
  type ThemeProviderProps,
  type ThemeSettings,
} from "./theme-provider.js";
export {
  Heading,
  Paragraph,
  Text,
  type CopyableOptions,
  type HeadingLevel,
  type HeadingProps,
  type HeadingSize,
  type ParagraphProps,
  type TextProps,
  type TextSize,
  type TextTone,
} from "./typography.js";
export {
  ClientOnly,
  FocusTrap,
  Portal,
  useIsClient,
  VisuallyHidden,
  type ClientOnlyProps,
  type FocusTrapProps,
  type PortalProps,
  type VisuallyHiddenProps,
} from "./utilities.js";
export { Watermark, type WatermarkProps } from "./watermark.js";
// Data entry I (#31): field sizes and variants, password, search, code, number, checkbox group, rating, slider,
// autocomplete, mentions, colour, and the accent-insensitive text matching they share.
export { Autocomplete, type AutocompleteOption, type AutocompleteProps } from "./autocomplete.js";
export { CheckboxGroup, type CheckboxGroupProps, type CheckboxOption } from "./checkbox-group.js";
export { CodeInput, normalizeCode, type CodeInputProps } from "./code-input.js";
export { ColorPicker, colorPresets, type ColorPickerProps, type ColorPreset } from "./color-picker.js";
export { type FieldSize, type FieldVariant } from "./field.js";
export { Mentions, type MentionOption, type MentionsProps } from "./mentions.js";
export { NumberField, type NumberFieldProps } from "./number-field.js";
export { PasswordField, passwordStrength, type PasswordFieldProps, type PasswordStrength } from "./password-field.js";
export { Rating, type RatingProps, type RatingSize } from "./rating.js";
export { SearchField, type SearchFieldProps } from "./search-field.js";
export {
  Slider,
  type SliderMark,
  type SliderOrientation,
  type SliderProps,
  type SliderShowValue,
  type SliderValue,
} from "./slider.js";
export { foldText, matchRanges, textMatches, type MatchRange } from "./text-match.js";

// Navigation (#30): nav menu, dropdown menu, breadcrumb, pagination, steps, anchor, float button, bottom nav.
export { Anchor, type AnchorItem, type AnchorProps } from "./anchor.js";
export { BottomNav, type BottomNavItem, type BottomNavProps } from "./bottom-nav.js";
export { Breadcrumb, type BreadcrumbCollapse, type BreadcrumbItem, type BreadcrumbProps } from "./breadcrumb.js";
export {
  DropdownMenu,
  type DropdownMenuAlign,
  type DropdownMenuDivider,
  type DropdownMenuEntry,
  type DropdownMenuGroup,
  type DropdownMenuItem,
  type DropdownMenuOpenOn,
  type DropdownMenuProps,
  type DropdownMenuSide,
} from "./dropdown-menu.js";
export {
  BackToTop,
  FloatButton,
  FloatButtonGroup,
  type BackToTopProps,
  type FloatButtonGroupProps,
  type FloatButtonProps,
  type FloatButtonVariant,
} from "./float-button.js";
export { NavMenu, type NavMenuItem, type NavMenuOrientation, type NavMenuProps } from "./nav-menu.js";
export { type NavBadgeProps } from "./nav-badge.js";
export {
  pageItems,
  Pagination,
  type PageItem,
  type PaginationProps,
  type PaginationSize,
  type PaginationVariant,
} from "./pagination.js";
export { Steps, type StepItem, type StepsOrientation, type StepsProps, type StepStatus, type StepsVariant } from "./steps.js";
export { type TabsPanelMount } from "./tabs.js";
export { formatString } from "./strings.js";
// Exam (#20): the shared focus ring, motion and hit-area classes, for domain packages built on these components
// (@thichhoc-org/exam-react) so their own controls look and behave like ours.
export { focusRing, focusRingInset, focusRingWithin, hitPad, hitPadY, transitionColors } from "./classes.js";
// Feedback (#35): notification, popconfirm, progress, result; Banner, Toast, Dialog, Sheet, Skeleton, Spinner extended.
export { bannerDismissals } from "./banner.js";
export { type DialogSize, type DialogTone } from "./dialog.js";
export { RESULT_ILLUSTRATION_SIZE, resultIllustrations } from "./illustrations.g.js";
export {
  notification,
  NOTIFICATION_DURATION,
  NotificationProvider,
  useNotification,
  type NotificationAction,
  type NotificationOptions,
  type NotificationProviderProps,
  type NotificationTone,
} from "./notification.js";
export { Popconfirm, type PopconfirmProps, type PopconfirmSide } from "./popconfirm.js";
export { Progress, type ProgressProps, type ProgressSize, type ProgressStatus, type ProgressType } from "./progress.js";
export { Result, type ResultProps, type ResultStatus } from "./result.js";
export { type SheetSize } from "./sheet.js";
export { type SkeletonPreset } from "./skeleton.js";
export { type ToastPromiseMessages } from "./toast.js";
// Data display I (#26): Table.
export {
  Table,
  type TableAlign,
  type TableColumn,
  type TableExpandable,
  type TableFilter,
  type TableFilterOption,
  type TableLayout,
  type TablePage,
  type TableProps,
  type TableSelection,
} from "./table.js";
export { cellValue, filterRows, sortRows, type TableCellValue, type TableSort, type TableValueColumn } from "./table-utils.js";
// Data display II (#34): count badge, tag, avatar group, accordion, description list, list, statistic, countdown,
// timeline; Card, ListRow and EmptyState extended.
export { Accordion, type AccordionItem, type AccordionProps, type AccordionVariant } from "./accordion.js";
export { AvatarGroup, type AvatarGroupItem, type AvatarGroupProps } from "./avatar.js";
export { CountBadge, countText, type CountBadgeOverlap, type CountBadgeProps, type CountBadgeTone } from "./count-badge.js";
export {
  DescriptionList,
  type DescriptionItem,
  type DescriptionLayout,
  type DescriptionListProps,
} from "./description-list.js";
export { type EmptyStateIllustration } from "./empty-state.js";
export { emptyStateIllustrations } from "./illustrations.g.js";
export { List, type ListGrid, type ListProps } from "./list.js";
export {
  Countdown,
  formatCountdown,
  formatStatistic,
  Statistic,
  type CountdownProps,
  type StatisticPositive,
  type StatisticProps,
  type StatisticSize,
} from "./statistic.js";
export { Tag, type TagProps, type TagTone } from "./tag.js";
export { Timeline, type TimelineItem, type TimelineMode, type TimelineProps, type TimelineTone } from "./timeline.js";
// Overlays and media (#34): tooltip, popover, tour, carousel, image, QR code, and the popup surface they share with
// Popconfirm.
export { Carousel, CAROUSEL_INTERVAL, type CarouselProps } from "./carousel.js";
export {
  Image,
  ImageGallery,
  ImagePreview,
  type ImageFit,
  type ImageGalleryProps,
  type ImageItem,
  type ImagePreviewProps,
  type ImageProps,
} from "./image.js";
export { useReducedMotion } from "./motion.js";
export { Popover, type PopoverProps, type PopoverTrigger } from "./popover.js";
export { popupSurfaceClass, TOOLTIP_DELAY, type PopupSide } from "./popup.js";
export {
  downloadQrCode,
  QR_COLORS,
  qrCodePng,
  qrCodeSvg,
  qrLogoModules,
  qrMatrix,
  type DownloadQrCodeOptions,
} from "./qr.js";
export { QRCode, type QRCodeProps, type QRCodeStatus } from "./qr-code.js";
export { Tooltip, type TooltipProps } from "./tooltip.js";
export { Tour, type TourProps, type TourStep, type TourTarget } from "./tour.js";
// Form (#33): layout, validation, dynamic rows. State decision: docs/architecture.md ("Forms").
export {
  Form,
  FormActions,
  FormErrorSummary,
  FormField,
  useForm,
  useFormInstance,
  useFormState,
  useWatch,
  type FormActionsProps,
  type FormErrorSummaryProps,
  type FormFieldProps,
  type FormFieldRenderProps,
  type FormLayout,
  type FormProps,
  type FormRequiredMark,
} from "./form.js";
export { FormList, type FormListProps, type FormListRow } from "./form-list.js";
export {
  checkRules,
  isEmpty,
  type FormError,
  type FormInstance,
  type FormSnapshot,
  type FormValues,
  type Rule,
  type RuleResult,
  type ValidateOn,
} from "./form-store.js";
// Data entry II (#36): tree, tree select, upload
export { Tree, type TreeCheckState, type TreeItem, type TreeMove, type TreeProps, type TreeSelectionMode } from "./tree.js";
export {
  TreeSelect,
  type TreeSelectCheckedStrategy,
  type TreeSelectMultipleProps,
  type TreeSelectProps,
  type TreeSelectSingleProps,
} from "./tree-select.js";
export {
  acceptsFile,
  formatFileSize,
  Upload,
  type UploadFile,
  type UploadProps,
  type UploadRejection,
  type UploadRejectReason,
  type UploadStatus,
  type UploadVariant,
} from "./upload.js";
// Data entry II (#36): date and time pickers, the calendar, and their plain-date helpers.
export {
  Calendar,
  type CalendarEvent,
  type CalendarEventTone,
  type CalendarProps,
  type CalendarView,
} from "./calendar.js";
export { DatePicker, DateRangePicker, type DatePickerProps, type DatePreset, type DateRangePickerProps } from "./date-picker.js";
export {
  formatDate,
  isoWeek,
  parseDate,
  parseTime,
  startOf,
  toIsoDate,
  type DatePickerType,
  type DatePresetKey,
  type DateRange,
  type TimeRange,
} from "./dates.js";
export { TimePicker, TimeRangePicker, timeSlots, type TimePickerProps, type TimeRangePickerProps } from "./time-picker.js";
// Data entry II (#36): select extensions, cascader, transfer
export { Cascader, type CascaderOption, type CascaderProps } from "./cascader.js";
export {
  type ClearableSingleSelectProps,
  type MultipleSelectProps,
  type PlainSingleSelectProps,
  type SingleSelectProps,
} from "./select.js";
export { Transfer, type TransferOption, type TransferProps } from "./transfer.js";
