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
  // Data entry I (#31)
  /** Clear buttons of text fields. */
  clear: string;
  /** Describes a field with a counter: `{max}` is the limit. */
  maxLength: string;
  /** PasswordField toggle while hidden. */
  showPassword: string;
  /** PasswordField toggle while shown. */
  hidePassword: string;
  /** Names the strength meter. */
  passwordStrength: string;
  /** Strength level. */
  strengthWeak: string;
  /** Strength level. */
  strengthFair: string;
  /** Strength level. */
  strengthGood: string;
  /** Strength level. */
  strengthStrong: string;
  /** Default SearchField label. */
  search: string;
  /** Heading of SearchField's recent searches. */
  recentSearches: string;
  /** NumberField's + stepper. */
  increment: string;
  /** NumberField's − stepper. */
  decrement: string;
  /** Read after a `currency` NumberField's value. */
  currencyUnit: string;
  /** Autocomplete and Mentions with nothing matching. */
  noResults: string;
  /** Announced after typing in Autocomplete: `{count}` options. */
  resultCount: string;
  /** CheckboxGroup's parent checkbox. */
  selectAll: string;
  /** Rating's value text: `{value}` of `{max}`. */
  ratingValue: string;
  /** Names a range slider's first thumb, after the label. */
  rangeStart: string;
  /** Names a range slider's second thumb, after the label. */
  rangeEnd: string;
  /** ColorPicker's free colour row. */
  customColor: string;
  /** ColorPicker's hex field. */
  hexColor: string;
  /** ColorPicker's hex field error. */
  invalidColor: string;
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
  // Data display II (#34)
  /** Read with a CountBadge's number: `{count}` (already capped, e.g. "99+"). */
  newCount: string;
  /** Read with a CountBadge dot. */
  newDot: string;
  /** A closable Tag's close button: `{label}` is the tag's text. */
  removeTag: string;
  /** AvatarGroup's overflow avatar: `{count}` people not shown. */
  morePeople: string;
  /** List's load-more button. */
  loadMore: string;
  /** List's default empty state. */
  noData: string;
  /** Statistic's delta, going up. */
  increase: string;
  /** Statistic's delta, going down. */
  decrease: string;
  /** Statistic's delta of zero. */
  unchanged: string;
  /** Countdown's day count: `{count}` days. */
  days: string;
  /** Timeline's pending item. */
  pending: string;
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
    // Data entry I (#31)
    clear: "Xoá nội dung",
    maxLength: "Tối đa {max} ký tự",
    showPassword: "Hiện mật khẩu",
    hidePassword: "Ẩn mật khẩu",
    passwordStrength: "Độ mạnh mật khẩu",
    strengthWeak: "Yếu",
    strengthFair: "Trung bình",
    strengthGood: "Khá",
    strengthStrong: "Mạnh",
    search: "Tìm kiếm",
    recentSearches: "Tìm gần đây",
    increment: "Tăng",
    decrement: "Giảm",
    currencyUnit: "đồng",
    noResults: "Không có kết quả",
    resultCount: "{count} kết quả",
    selectAll: "Chọn tất cả",
    ratingValue: "{value} trên {max} sao",
    rangeStart: "từ",
    rangeEnd: "đến",
    customColor: "Màu khác",
    hexColor: "Mã màu",
    invalidColor: "Mã màu chưa đúng",
    // Feedback (#35)
    notificationRegion: "Bảng thông báo",
    progress: "Tiến độ",
    forbiddenTitle: "Bạn không có quyền xem trang này",
    forbiddenBody: "Hãy đăng nhập bằng tài khoản khác, hoặc nhờ người quản lý cấp quyền.",
    notFoundTitle: "Không tìm thấy trang",
    notFoundBody: "Trang này không tồn tại hoặc đã được chuyển đi.",
    serverErrorTitle: "Đã có lỗi xảy ra",
    serverErrorBody: "Máy chủ đang gặp sự cố. Thử lại sau ít phút.",
    // Data display II (#34)
    newCount: "{count} mục mới",
    newDot: "Có mục mới",
    removeTag: "Bỏ {label}",
    morePeople: "{count} người khác",
    loadMore: "Tải thêm",
    noData: "Chưa có dữ liệu",
    increase: "Tăng",
    decrease: "Giảm",
    unchanged: "Không đổi",
    days: "{count} ngày",
    pending: "Đang tiếp diễn",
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
    // Data entry I (#31)
    clear: "Clear",
    maxLength: "At most {max} characters",
    showPassword: "Show password",
    hidePassword: "Hide password",
    passwordStrength: "Password strength",
    strengthWeak: "Weak",
    strengthFair: "Fair",
    strengthGood: "Good",
    strengthStrong: "Strong",
    search: "Search",
    recentSearches: "Recent searches",
    increment: "Increase",
    decrement: "Decrease",
    currencyUnit: "dong",
    noResults: "No results",
    resultCount: "{count} results",
    selectAll: "Select all",
    ratingValue: "{value} of {max} stars",
    rangeStart: "from",
    rangeEnd: "to",
    customColor: "Custom colour",
    hexColor: "Hex colour",
    invalidColor: "Not a valid hex colour",
    // Feedback (#35)
    notificationRegion: "Notification panel",
    progress: "Progress",
    forbiddenTitle: "You don't have access to this page",
    forbiddenBody: "Sign in with another account, or ask an administrator for access.",
    notFoundTitle: "Page not found",
    notFoundBody: "This page doesn't exist or has moved.",
    serverErrorTitle: "Something went wrong",
    serverErrorBody: "The server is having trouble. Try again in a few minutes.",
    // Data display II (#34)
    newCount: "{count} new",
    newDot: "New",
    removeTag: "Remove {label}",
    morePeople: "{count} more",
    loadMore: "Load more",
    noData: "No data yet",
    increase: "Up",
    decrease: "Down",
    unchanged: "No change",
    days: "{count} d",
    pending: "In progress",
  },
};

/** Fills `{name}` placeholders of a built-in string: `fill(s.ratingValue, { value: "3,5", max: 5 })`. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, k: string) => (k in values ? String(values[k]) : all));
}
