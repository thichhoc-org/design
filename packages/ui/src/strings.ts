/*
 * The built-in strings components show or announce on their own (a close
 * button's name, a spinner's label…). Every one is also an overridable prop on
 * its component; this table is only the default, chosen by
 * `<ThemeProvider locale>`. Flutter keeps the same keys in `ThStrings`.
 */

/** Languages with a built-in string table. Vietnamese is the default. */
export type Locale = "vi" | "en";

export interface Strings {
  /** Close buttons of dialogs, sheets, banners and toasts. */
  close: string;
  /** Spinner label. */
  loading: string;
  /** Name of the toast region (F6 jumps to it). */
  notifications: string;
  /** Read after an external link's text. */
  externalLink: string;
  /** Copy button of copyable text. */
  copy: string;
  /** Copy button after a successful copy. */
  copied: string;
  /** Expands a clamped paragraph. */
  expand: string;
  /** Collapses it again. */
  collapse: string;
  /** Confirming button of `useDialog().confirm` / `alert`. */
  confirm: string;
  /** Cancelling button of `useDialog().confirm`. */
  cancel: string;
  /** Default Watermark text. */
  preview: string;
  // Navigation (#30). `{name}` placeholders are filled by `formatString`.
  /** Default name of BottomNav. */
  mainNavigation: string;
  /** Name of a Breadcrumb's `<nav>`. */
  breadcrumb: string;
  /** Breadcrumb's "⋯" button that lists the hidden pages. */
  showPath: string;
  /** Name of a Pagination's `<nav>`. */
  pagination: string;
  previousPage: string;
  nextPage: string;
  /** A page button's name: `{page}`. */
  page: string;
  /** Simple pagination, read as one: `{page}`, `{count}`. */
  pageOf: string;
  /** A page-size option: `{size}`. */
  pageSize: string;
  /** Name of the page-size menu. */
  pageSizeLabel: string;
  /** Label of the page jumper. */
  jumpTo: string;
  /** Rows on this page: `{from}`, `{to}`, `{total}`. */
  range: string;
  /** The loadMore button. */
  loadMore: string;
  /** Under the loadMore button: `{shown}`, `{total}`. */
  shown: string;
  /** Step statuses, read after each step's title. */
  stepWait: string;
  stepProcess: string;
  stepFinish: string;
  stepError: string;
  /** Name of an Anchor's `<nav>`. */
  toc: string;
  /** Tabs' "+" button. */
  addTab: string;
  /** A closable tab's close button: `{label}`. */
  closeTab: string;
  /** BackToTop's name. */
  backToTop: string;
  /** Read after a nav item with a count: `{count}`. */
  badgeCount: string;
  /** Read after a nav item with a dot. */
  badgeDot: string;
  // Feedback (#35)
  /** Name of the notification region (the stacked cards in a corner). */
  notificationRegion: string;
  /** Accessible name of a Progress without its own `label`. */
  progress: string;
  /** Default title and body of `<Result status="forbidden">` (403). */
  forbiddenTitle: string;
  forbiddenBody: string;
  /** Default title and body of `<Result status="notFound">` (404). */
  notFoundTitle: string;
  notFoundBody: string;
  /** Default title and body of `<Result status="serverError">` (500). */
  serverErrorTitle: string;
  serverErrorBody: string;
}

export const strings: Record<Locale, Strings> = {
  vi: {
    close: "Đóng",
    loading: "Đang tải",
    notifications: "Thông báo",
    externalLink: " (mở trong tab mới)",
    copy: "Sao chép",
    copied: "Đã sao chép",
    expand: "Xem thêm",
    collapse: "Thu gọn",
    confirm: "Đồng ý",
    cancel: "Huỷ",
    preview: "Bản xem thử",
    mainNavigation: "Điều hướng chính",
    breadcrumb: "Đường dẫn",
    showPath: "Hiện các trang trước",
    pagination: "Phân trang",
    previousPage: "Trang trước",
    nextPage: "Trang sau",
    page: "Trang {page}",
    pageOf: "Trang {page} / {count}",
    pageSize: "{size} / trang",
    pageSizeLabel: "Số mục mỗi trang",
    jumpTo: "Đến trang",
    range: "{from}–{to} trên {total}",
    loadMore: "Tải thêm",
    shown: "Đã hiện {shown} / {total}",
    stepWait: "Chưa bắt đầu",
    stepProcess: "Đang thực hiện",
    stepFinish: "Đã xong",
    stepError: "Có lỗi",
    toc: "Mục lục",
    addTab: "Thêm thẻ",
    closeTab: "Đóng {label}",
    backToTop: "Lên đầu trang",
    badgeCount: "{count} mới",
    badgeDot: "Có mục mới",
    // Feedback (#35)
    notificationRegion: "Bảng thông báo",
    progress: "Tiến độ",
    forbiddenTitle: "Bạn không có quyền xem trang này",
    forbiddenBody: "Hãy đăng nhập bằng tài khoản khác, hoặc nhờ người quản lý cấp quyền.",
    notFoundTitle: "Không tìm thấy trang",
    notFoundBody: "Trang này không tồn tại hoặc đã được chuyển đi.",
    serverErrorTitle: "Đã có lỗi xảy ra",
    serverErrorBody: "Máy chủ đang gặp sự cố. Thử lại sau ít phút.",
  },
  en: {
    close: "Close",
    loading: "Loading",
    notifications: "Notifications",
    externalLink: " (opens in a new tab)",
    copy: "Copy",
    copied: "Copied",
    expand: "Show more",
    collapse: "Show less",
    confirm: "OK",
    cancel: "Cancel",
    preview: "Preview",
    mainNavigation: "Main navigation",
    breadcrumb: "Breadcrumb",
    showPath: "Show earlier pages",
    pagination: "Pagination",
    previousPage: "Previous page",
    nextPage: "Next page",
    page: "Page {page}",
    pageOf: "Page {page} of {count}",
    pageSize: "{size} / page",
    pageSizeLabel: "Items per page",
    jumpTo: "Go to page",
    range: "{from}–{to} of {total}",
    loadMore: "Load more",
    shown: "Showing {shown} of {total}",
    stepWait: "Not started",
    stepProcess: "In progress",
    stepFinish: "Done",
    stepError: "Error",
    toc: "On this page",
    addTab: "Add tab",
    closeTab: "Close {label}",
    backToTop: "Back to top",
    badgeCount: "{count} new",
    badgeDot: "New items",
    // Feedback (#35)
    notificationRegion: "Notification panel",
    progress: "Progress",
    forbiddenTitle: "You don't have access to this page",
    forbiddenBody: "Sign in with another account, or ask an administrator for access.",
    notFoundTitle: "Page not found",
    notFoundBody: "This page doesn't exist or has moved.",
    serverErrorTitle: "Something went wrong",
    serverErrorBody: "The server is having trouble. Try again in a few minutes.",
  },
};

/** Fills a string's `{name}` placeholders: `formatString(strings.page, { page: 3 })` → "Trang 3". */
export function formatString(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
