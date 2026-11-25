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
  // Data entry II (#36): dates, times, select, cascader, transfer, upload
  /** Month names, January first (calendar headers, year view). */
  monthNames: readonly string[];
  /** Short month names for the month grid. */
  monthShort: readonly string[];
  /** Weekday names, Monday first (the week starts on Monday). */
  weekdayNames: readonly string[];
  /** Column heads of the day grid, Monday first. */
  weekdayShort: readonly string[];
  /** A day cell's accessible name: `{weekday}`, `{day}`, `{month}` (number), `{monthName}`, `{year}`. */
  dateLabel: string;
  /** The calendar header: `{month}` (number), `{monthName}`, `{year}`. */
  monthYear: string;
  /** A week picker's value: `{week}` (ISO week number), `{year}`. */
  weekValue: string;
  /** A quarter picker's value: `{quarter}`, `{year}`. */
  quarterValue: string;
  /** Head of the week-number column. */
  weekNumber: string;
  /** Calendar header button. */
  previousMonth: string;
  /** Calendar header button. */
  nextMonth: string;
  /** Calendar header button (month and quarter grids). */
  previousYear: string;
  /** Calendar header button (month and quarter grids). */
  nextYear: string;
  /** Calendar header button (year grid). */
  previousYears: string;
  /** Calendar header button (year grid). */
  nextYears: string;
  /** The header title, a button to the month grid. */
  chooseMonth: string;
  /** The header title, a button to the year grid. */
  chooseYear: string;
  /** The calendar button inside a date field. */
  openCalendar: string;
  /** Placeholder of a typed date. */
  datePlaceholder: string;
  /** A typed date that is not a date. */
  invalidDate: string;
  /** A typed date outside `min` / `max` or disabled. */
  dateUnavailable: string;
  /** Preset, and the calendar's jump-to-today button. */
  today: string;
  /** Preset. */
  yesterday: string;
  /** Range preset. */
  last7Days: string;
  /** Range preset. */
  last30Days: string;
  /** Range preset. */
  thisWeek: string;
  /** Range preset. */
  thisMonth: string;
  /** Names the preset list. */
  presets: string;
  /** Placeholder of a typed time. */
  timePlaceholder: string;
  /** A typed time that is not a time. */
  invalidTime: string;
  /** The clock button inside a time field. */
  chooseTime: string;
  /** Calendar view switch. */
  monthView: string;
  /** Calendar view switch. */
  yearView: string;
  /** A day cell with more events than it shows: `{count}` hidden. */
  moreEvents: string;
  /** Events in a day or month, read and shown as a count. */
  eventCount: string;
  /** Remove button of a chosen value's chip: `{label}`. */
  removeItem: string;
  /** Select's row that adds what was typed: `{label}`. */
  createOption: string;
  /** How many are chosen: `{count}`. */
  selectedCount: string;
  /** Cascader's way back up a level on phones. */
  back: string;
  /** Transfer's default left list title. */
  transferSource: string;
  /** Transfer's default right list title. */
  transferTarget: string;
  /** Transfer's move buttons: `{list}` is the destination title. */
  moveTo: string;
  /** Upload's button. */
  upload: string;
  /** Upload drop zone title. */
  dropFiles: string;
  /** Upload drop zone, under the title. */
  orChooseFile: string;
  /** Upload's camera button (phones). */
  takePhoto: string;
  /** The add tile of a picture-card Upload. */
  addFile: string;
  /** Retry a failed upload. */
  retry: string;
  /** Remove a file from an Upload: `{name}`. */
  removeFile: string;
  /** A file still uploading. */
  uploading: string;
  /** A file whose upload failed (without its own message). */
  uploadFailed: string;
  /** A file that finished uploading. */
  uploaded: string;
  /** A rejected file: `{name}`, `{max}` (formatted size). */
  fileTooLarge: string;
  /** A rejected file: `{name}`. */
  fileTypeRejected: string;
  /** Files over `maxCount`: `{max}`. */
  tooManyFiles: string;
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
    // Data entry II (#36)
    monthNames: ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"],
    monthShort: ["Th1", "Th2", "Th3", "Th4", "Th5", "Th6", "Th7", "Th8", "Th9", "Th10", "Th11", "Th12"],
    weekdayNames: ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"],
    weekdayShort: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"],
    dateLabel: "{weekday}, ngày {day} tháng {month} năm {year}",
    monthYear: "Tháng {month}, {year}",
    weekValue: "Tuần {week}, {year}",
    quarterValue: "Quý {quarter}/{year}",
    weekNumber: "Tuần",
    previousMonth: "Tháng trước",
    nextMonth: "Tháng sau",
    previousYear: "Năm trước",
    nextYear: "Năm sau",
    previousYears: "Các năm trước",
    nextYears: "Các năm sau",
    chooseMonth: "Chọn tháng",
    chooseYear: "Chọn năm",
    openCalendar: "Mở lịch",
    datePlaceholder: "dd/mm/yyyy",
    invalidDate: "Ngày chưa đúng, nhập theo dd/mm/yyyy",
    dateUnavailable: "Không chọn được ngày này",
    today: "Hôm nay",
    yesterday: "Hôm qua",
    last7Days: "7 ngày qua",
    last30Days: "30 ngày qua",
    thisWeek: "Tuần này",
    thisMonth: "Tháng này",
    presets: "Chọn nhanh",
    timePlaceholder: "hh:mm",
    invalidTime: "Giờ chưa đúng, nhập theo hh:mm",
    chooseTime: "Chọn giờ",
    monthView: "Tháng",
    yearView: "Năm",
    moreEvents: "+{count} nữa",
    eventCount: "{count} sự kiện",
    removeItem: "Bỏ {label}",
    createOption: "Thêm “{label}”",
    selectedCount: "Đã chọn {count}",
    back: "Quay lại",
    transferSource: "Chưa chọn",
    transferTarget: "Đã chọn",
    moveTo: "Chuyển sang “{list}”",
    upload: "Tải tệp lên",
    dropFiles: "Kéo thả tệp vào đây",
    orChooseFile: "hoặc bấm để chọn tệp",
    takePhoto: "Chụp ảnh",
    addFile: "Thêm ảnh",
    retry: "Thử lại",
    removeFile: "Xoá {name}",
    uploading: "Đang tải lên",
    uploadFailed: "Tải lên không thành công",
    uploaded: "Đã tải lên",
    fileTooLarge: "{name} lớn hơn {max}",
    fileTypeRejected: "{name}: không nhận loại tệp này",
    tooManyFiles: "Chỉ nhận tối đa {max} tệp",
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
    // Data entry II (#36)
    monthNames: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    monthShort: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    weekdayNames: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    weekdayShort: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    dateLabel: "{weekday}, {monthName} {day}, {year}",
    monthYear: "{monthName} {year}",
    weekValue: "Week {week}, {year}",
    quarterValue: "Q{quarter} {year}",
    weekNumber: "Wk",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    previousYear: "Previous year",
    nextYear: "Next year",
    previousYears: "Earlier years",
    nextYears: "Later years",
    chooseMonth: "Choose month",
    chooseYear: "Choose year",
    openCalendar: "Open calendar",
    datePlaceholder: "dd/mm/yyyy",
    invalidDate: "Not a valid date, use dd/mm/yyyy",
    dateUnavailable: "This date can't be chosen",
    today: "Today",
    yesterday: "Yesterday",
    last7Days: "Last 7 days",
    last30Days: "Last 30 days",
    thisWeek: "This week",
    thisMonth: "This month",
    presets: "Quick picks",
    timePlaceholder: "hh:mm",
    invalidTime: "Not a valid time, use hh:mm",
    chooseTime: "Choose time",
    monthView: "Month",
    yearView: "Year",
    moreEvents: "+{count} more",
    eventCount: "{count} events",
    removeItem: "Remove {label}",
    createOption: "Add “{label}”",
    selectedCount: "{count} selected",
    back: "Back",
    transferSource: "Available",
    transferTarget: "Chosen",
    moveTo: "Move to “{list}”",
    upload: "Upload a file",
    dropFiles: "Drop files here",
    orChooseFile: "or click to choose",
    takePhoto: "Take a photo",
    addFile: "Add image",
    retry: "Retry",
    removeFile: "Remove {name}",
    uploading: "Uploading",
    uploadFailed: "Upload failed",
    uploaded: "Uploaded",
    fileTooLarge: "{name} is larger than {max}",
    fileTypeRejected: "{name}: this file type isn't accepted",
    tooManyFiles: "At most {max} files",
  },
};

/** Fills `{name}` placeholders of a built-in string: `fill(s.ratingValue, { value: "3,5", max: 5 })`. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, k: string) => (k in values ? String(values[k]) : all));
}
