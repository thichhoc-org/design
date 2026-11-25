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
  },
};

/** Fills `{name}` placeholders of a built-in string: `fill(s.ratingValue, { value: "3,5", max: 5 })`. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, k: string) => (k in values ? String(values[k]) : all));
}
