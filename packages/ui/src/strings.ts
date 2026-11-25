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
