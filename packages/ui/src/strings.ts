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

  // Table (#26). `{name}` is filled in by the table.
  /** Body of a table with no rows. */
  tableEmpty: string;
  /** Title of a table whose data failed to load. */
  tableError: string;
  /** Retry button of the error state. */
  tableRetry: string;
  /** Default label of the table's search field. */
  tableSearch: string;
  /** Name of a row's checkbox or radio: `{row}` = the row's title. */
  tableSelectRow: string;
  /** Name of the header checkbox: every row on this page. */
  tableSelectPage: string;
  /** The offer after a full page is ticked: `{total}` rows in all. */
  tableSelectAll: string;
  /** Status when the page is ticked: `{count}` rows. */
  tableSelectedPage: string;
  /** Status when every row is: `{total}`. */
  tableSelectedAll: string;
  /** Clears the selection. */
  tableClearSelection: string;
  /** Name of a row's expand button: `{row}`. */
  tableRowDetails: string;
  /** Hidden header of the row actions column. */
  tableActions: string;
  /** Name of a column's filter menu button: `{column}`. */
  tableFilter: string;
  /** Last item of a filter menu. */
  tableClearFilter: string;
  /** Label of the sort field shown with cards. */
  tableSortBy: string;
  /** Sort field option: the app's own order. */
  tableSortNone: string;
  /** Sort direction, read after a column name. */
  tableSortAscending: string;
  tableSortDescending: string;
  /** Name of a column's resize handle: `{column}`. */
  tableResize: string;
  /** The rows shown of all: `{from}`, `{to}`, `{total}`. */
  tableRange: string;
  // Data display II (#34)
  /** A closable Tag's close button: `{label}` is the tag's text. */
  removeTag: string;
  /** AvatarGroup's overflow avatar: `{count}` people not shown. */
  morePeople: string;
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
  // Overlays and media (#34)
  /** Default name of a Carousel, and what it is (aria-roledescription). */
  carousel: string;
  /** What one slide is (aria-roledescription). */
  slide: string;
  /** Names a slide: `{index}` of `{total}`. */
  slidePosition: string;
  /** Carousel's previous arrow. */
  previousSlide: string;
  /** Carousel's next arrow. */
  nextSlide: string;
  /** A Carousel dot: `{index}`. */
  goToSlide: string;
  /** Stops a Carousel's autoplay. */
  pauseAutoplay: string;
  /** Resumes it. */
  playAutoplay: string;
  /** An Image that failed to load. */
  imageError: string;
  /** Names an Image that opens the viewer: `{alt}`. */
  openPreview: string;
  /** Image viewer toolbar. */
  zoomIn: string;
  /** Image viewer toolbar. */
  zoomOut: string;
  /** Image viewer toolbar. */
  rotateLeft: string;
  /** Image viewer toolbar. */
  rotateRight: string;
  /** Image viewer toolbar: back to fit, unrotated. */
  resetView: string;
  /** Gallery viewer's previous arrow. */
  previousImage: string;
  /** Gallery viewer's next arrow. */
  nextImage: string;
  /** Gallery viewer's counter: `{index}` of `{total}`. */
  imagePosition: string;
  /** Default name of a QRCode: `{value}`. */
  qrCode: string;
  /** An expired QRCode. */
  qrExpired: string;
  /** Refreshes an expired QRCode. */
  refresh: string;
  /** Ends a Tour early. */
  tourSkip: string;
  /** Tour's back button. */
  tourPrevious: string;
  /** Tour's next button. */
  tourNext: string;
  /** Tour's last button. */
  tourFinish: string;
  /** Tour's step counter: `{current}` of `{total}`. */
  tourProgress: string;
  // Form (#33). `{label}` is the field's label (or `formThisField`); `{row}` a FormList row's name.
  /** Validation: a required field left empty. */
  formRequired: string;
  /** Validation: text shorter than `{min}` characters. */
  formTooShort: string;
  /** Validation: text longer than `{max}` characters. */
  formTooLong: string;
  /** Validation: a number under `{min}`. */
  formMinValue: string;
  /** Validation: a number over `{max}`. */
  formMaxValue: string;
  /** Validation: fewer than `{min}` items chosen. */
  formMinItems: string;
  /** Validation: more than `{max}` items chosen. */
  formMaxItems: string;
  /** Validation: not an e-mail address. */
  formEmail: string;
  /** Validation: not a web link. */
  formUrl: string;
  /** Validation: not a number. */
  formNumber: string;
  /** Validation: not a whole number. */
  formInteger: string;
  /** Validation: does not match the field's pattern. */
  formPattern: string;
  /** Stands in for `{label}` when a field has none. */
  formThisField: string;
  /** Mark after an optional field's label (`requiredMark="optional"`). */
  formOptional: string;
  /** Shown while an async rule runs. */
  formValidating: string;
  /** Title of the error summary: `{count}` fields. */
  formErrorSummary: string;
  /** Name of a field's tooltip button. */
  formMoreInfo: string;
  /** Default name of a FormList row: `{index}` from 1. */
  formListRow: string;
  /** FormList's add button. */
  formListAdd: string;
  /** A row's remove button. */
  formListRemove: string;
  /** A row's move-up button. */
  formListMoveUp: string;
  /** A row's move-down button. */
  formListMoveDown: string;
  /** Announced after a row is added. */
  formListAdded: string;
  /** Announced after a row is removed. */
  formListRemoved: string;
  /** Announced after a row moves: `{index}` is its new position from 1. */
  formListMoved: string;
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
    tableEmpty: "Không có dữ liệu",
    tableError: "Không tải được dữ liệu",
    tableRetry: "Thử lại",
    tableSearch: "Tìm kiếm",
    tableSelectRow: "Chọn {row}",
    tableSelectPage: "Chọn mọi hàng trên trang",
    tableSelectAll: "Chọn tất cả {total} hàng",
    tableSelectedPage: "Đã chọn {count} hàng trên trang này.",
    tableSelectedAll: "Đã chọn tất cả {total} hàng.",
    tableClearSelection: "Bỏ chọn",
    tableRowDetails: "Chi tiết: {row}",
    tableActions: "Thao tác",
    tableFilter: "Lọc theo {column}",
    tableClearFilter: "Bỏ lọc",
    tableSortBy: "Sắp xếp theo",
    tableSortNone: "Mặc định",
    tableSortAscending: "tăng dần",
    tableSortDescending: "giảm dần",
    tableResize: "Đổi độ rộng cột {column}",
    tableRange: "{from}–{to} trong {total}",
    // Data display II (#34)
    removeTag: "Bỏ {label}",
    morePeople: "{count} người khác",
    noData: "Chưa có dữ liệu",
    increase: "Tăng",
    decrease: "Giảm",
    unchanged: "Không đổi",
    days: "{count} ngày",
    pending: "Đang tiếp diễn",
    // Overlays and media (#34)
    carousel: "Trình chiếu",
    slide: "Trang chiếu",
    slidePosition: "{index} trên {total}",
    previousSlide: "Trang trước",
    nextSlide: "Trang sau",
    goToSlide: "Đến trang {index}",
    pauseAutoplay: "Tạm dừng tự chạy",
    playAutoplay: "Tiếp tục tự chạy",
    imageError: "Không tải được ảnh",
    openPreview: "Xem ảnh lớn: {alt}",
    zoomIn: "Phóng to",
    zoomOut: "Thu nhỏ",
    rotateLeft: "Xoay trái",
    rotateRight: "Xoay phải",
    resetView: "Đặt lại",
    previousImage: "Ảnh trước",
    nextImage: "Ảnh sau",
    imagePosition: "Ảnh {index} trên {total}",
    qrCode: "Mã QR: {value}",
    qrExpired: "Mã QR đã hết hạn",
    refresh: "Làm mới",
    tourSkip: "Bỏ qua",
    tourPrevious: "Quay lại",
    tourNext: "Tiếp",
    tourFinish: "Xong",
    tourProgress: "Bước {current}/{total}",
    // Form (#33)
    formRequired: "{label} không được để trống",
    formTooShort: "{label} cần ít nhất {min} ký tự",
    formTooLong: "{label} chỉ được tối đa {max} ký tự",
    formMinValue: "{label} phải từ {min} trở lên",
    formMaxValue: "{label} không được lớn hơn {max}",
    formMinItems: "{label}: chọn ít nhất {min}",
    formMaxItems: "{label}: chọn tối đa {max}",
    formEmail: "{label} cần có dạng ten@vidu.com",
    formUrl: "{label} cần có dạng https://vidu.com",
    formNumber: "{label} phải là số",
    formInteger: "{label} phải là số nguyên",
    formPattern: "{label} chưa đúng định dạng",
    formThisField: "Mục này",
    formOptional: "(không bắt buộc)",
    formValidating: "Đang kiểm tra…",
    formErrorSummary: "Còn {count} mục cần sửa",
    formMoreInfo: "Giải thích thêm về {label}",
    formListRow: "dòng {index}",
    formListAdd: "Thêm dòng",
    formListRemove: "Xoá {row}",
    formListMoveUp: "Chuyển {row} lên",
    formListMoveDown: "Chuyển {row} xuống",
    formListAdded: "Đã thêm {row}",
    formListRemoved: "Đã xoá {row}",
    formListMoved: "Đã chuyển {row} đến vị trí {index}",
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
    tableEmpty: "No data",
    tableError: "Couldn't load the data",
    tableRetry: "Try again",
    tableSearch: "Search",
    tableSelectRow: "Select {row}",
    tableSelectPage: "Select all rows on this page",
    tableSelectAll: "Select all {total} rows",
    tableSelectedPage: "{count} rows on this page are selected.",
    tableSelectedAll: "All {total} rows are selected.",
    tableClearSelection: "Clear selection",
    tableRowDetails: "Details: {row}",
    tableActions: "Actions",
    tableFilter: "Filter by {column}",
    tableClearFilter: "Clear filter",
    tableSortBy: "Sort by",
    tableSortNone: "Default",
    tableSortAscending: "ascending",
    tableSortDescending: "descending",
    tableResize: "Resize column {column}",
    tableRange: "{from}–{to} of {total}",
    // Data display II (#34)
    removeTag: "Remove {label}",
    morePeople: "{count} more",
    noData: "No data yet",
    increase: "Up",
    decrease: "Down",
    unchanged: "No change",
    days: "{count} d",
    pending: "In progress",
    // Overlays and media (#34)
    carousel: "Carousel",
    slide: "Slide",
    slidePosition: "{index} of {total}",
    previousSlide: "Previous slide",
    nextSlide: "Next slide",
    goToSlide: "Go to slide {index}",
    pauseAutoplay: "Pause autoplay",
    playAutoplay: "Resume autoplay",
    imageError: "Couldn't load the image",
    openPreview: "View larger: {alt}",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    rotateLeft: "Rotate left",
    rotateRight: "Rotate right",
    resetView: "Reset view",
    previousImage: "Previous image",
    nextImage: "Next image",
    imagePosition: "Image {index} of {total}",
    qrCode: "QR code: {value}",
    qrExpired: "QR code expired",
    refresh: "Refresh",
    tourSkip: "Skip",
    tourPrevious: "Back",
    tourNext: "Next",
    tourFinish: "Done",
    tourProgress: "Step {current} of {total}",
    // Form (#33)
    formRequired: "{label} is required",
    formTooShort: "{label} needs at least {min} characters",
    formTooLong: "{label} can have at most {max} characters",
    formMinValue: "{label} must be {min} or more",
    formMaxValue: "{label} must be {max} or less",
    formMinItems: "{label}: choose at least {min}",
    formMaxItems: "{label}: choose at most {max}",
    formEmail: "{label} should look like name@example.com",
    formUrl: "{label} should look like https://example.com",
    formNumber: "{label} must be a number",
    formInteger: "{label} must be a whole number",
    formPattern: "{label} is not in the right format",
    formThisField: "This field",
    formOptional: "(optional)",
    formValidating: "Checking…",
    formErrorSummary: "{count} fields need fixing",
    formMoreInfo: "More about {label}",
    formListRow: "row {index}",
    formListAdd: "Add row",
    formListRemove: "Remove {row}",
    formListMoveUp: "Move {row} up",
    formListMoveDown: "Move {row} down",
    formListAdded: "Added {row}",
    formListRemoved: "Removed {row}",
    formListMoved: "Moved {row} to position {index}",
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

/** Fills a string's `{name}` placeholders: `formatString(strings.page, { page: 3 })` → "Trang 3". */
export function formatString(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
