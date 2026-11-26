import 'package:flutter/foundation.dart';

/// Languages with a built-in string table. Vietnamese is the default.
enum ThLocale {
  /// Tiếng Việt (default).
  vi,

  /// English.
  en,
}

/// The strings widgets show or announce on their own (a close button's
/// name, a spinner's label…). Every one is also an overridable parameter on
/// its widget; this table is only the default, chosen by the theme's locale
/// (`ThTheme.light(locale: …)`, [ThThemeScope]) and read with
/// `context.th.strings`. React keeps the same keys in `strings.ts`.
@immutable
class ThStrings {
  /// A full table; usually [vi] or [en] with [copyWith].
  const ThStrings({
    required this.close,
    required this.loading,
    required this.busy,
    required this.notifications,
    required this.externalLink,
    required this.copy,
    required this.copied,
    required this.expand,
    required this.collapse,
    required this.confirm,
    required this.cancel,
    required this.preview,
    // Data entry I (#31)
    required this.clear,
    required this.maxLength,
    required this.showPassword,
    required this.hidePassword,
    required this.passwordStrength,
    required this.strengthWeak,
    required this.strengthFair,
    required this.strengthGood,
    required this.strengthStrong,
    required this.search,
    required this.recentSearches,
    required this.increment,
    required this.decrement,
    required this.currencyUnit,
    required this.noResults,
    required this.resultCount,
    required this.selectAll,
    required this.ratingValue,
    required this.rangeStart,
    required this.rangeEnd,
    required this.customColor,
    required this.hexColor,
    required this.invalidColor,
    // Navigation (#30)
    required this.mainNavigation,
    required this.breadcrumb,
    required this.showPath,
    required this.pagination,
    required this.previousPage,
    required this.nextPage,
    required this.page,
    required this.pageOf,
    required this.pageSize,
    required this.pageSizeLabel,
    required this.jumpTo,
    required this.range,
    required this.loadMore,
    required this.shown,
    required this.stepWait,
    required this.stepProcess,
    required this.stepFinish,
    required this.stepError,
    required this.toc,
    required this.addTab,
    required this.closeTab,
    required this.backToTop,
    required this.badgeCount,
    required this.badgeDot,
    // Feedback (#35)
    required this.notificationRegion,
    required this.progress,
    required this.forbiddenTitle,
    required this.forbiddenBody,
    required this.notFoundTitle,
    required this.notFoundBody,
    required this.serverErrorTitle,
    required this.serverErrorBody,
    // Table (#26)
    required this.tableEmpty,
    required this.tableError,
    required this.tableRetry,
    required this.tableSearch,
    required this.tableSelectRow,
    required this.tableSelectPage,
    required this.tableSelectAll,
    required this.tableSelectedPage,
    required this.tableSelectedAll,
    required this.tableClearSelection,
    required this.tableRowDetails,
    required this.tableActions,
    required this.tableFilter,
    required this.tableClearFilter,
    required this.tableSortBy,
    required this.tableSortNone,
    required this.tableSortAscending,
    required this.tableSortDescending,
    required this.tableResize,
    required this.tableRange,
    // Data display II (#34)
    required this.removeTag,
    required this.morePeople,
    required this.noData,
    required this.increase,
    required this.decrease,
    required this.unchanged,
    required this.days,
    required this.pending,
    // Overlays and media (#34)
    required this.carousel,
    required this.slide,
    required this.slidePosition,
    required this.previousSlide,
    required this.nextSlide,
    required this.goToSlide,
    required this.pauseAutoplay,
    required this.playAutoplay,
    required this.imageError,
    required this.openPreview,
    required this.zoomIn,
    required this.zoomOut,
    required this.rotateLeft,
    required this.rotateRight,
    required this.resetView,
    required this.previousImage,
    required this.nextImage,
    required this.imagePosition,
    required this.qrCode,
    required this.qrExpired,
    required this.refresh,
    required this.tourSkip,
    required this.tourPrevious,
    required this.tourNext,
    required this.tourFinish,
    required this.tourProgress,
    // Form (#33)
    required this.formRequired,
    required this.formTooShort,
    required this.formTooLong,
    required this.formMinValue,
    required this.formMaxValue,
    required this.formMinItems,
    required this.formMaxItems,
    required this.formEmail,
    required this.formUrl,
    required this.formNumber,
    required this.formInteger,
    required this.formPattern,
    required this.formThisField,
    required this.formOptional,
    required this.formValidating,
    required this.formErrorSummary,
    required this.formMoreInfo,
    required this.formListRow,
    required this.formListAdd,
    required this.formListRemove,
    required this.formListMoveUp,
    required this.formListMoveDown,
    required this.formListAdded,
    required this.formListRemoved,
    required this.formListMoved,
    // Data entry II (#36)
    required this.monthNames,
    required this.monthShort,
    required this.weekdayNames,
    required this.weekdayShort,
    required this.dateLabel,
    required this.monthYear,
    required this.weekValue,
    required this.quarterValue,
    required this.weekNumber,
    required this.previousMonth,
    required this.nextMonth,
    required this.previousYear,
    required this.nextYear,
    required this.previousYears,
    required this.nextYears,
    required this.chooseMonth,
    required this.chooseYear,
    required this.openCalendar,
    required this.datePlaceholder,
    required this.invalidDate,
    required this.dateUnavailable,
    required this.today,
    required this.yesterday,
    required this.last7Days,
    required this.last30Days,
    required this.thisWeek,
    required this.thisMonth,
    required this.presets,
    required this.timePlaceholder,
    required this.invalidTime,
    required this.chooseTime,
    required this.monthView,
    required this.yearView,
    required this.moreEvents,
    required this.eventCount,
    required this.removeItem,
    required this.createOption,
    required this.selectedCount,
    required this.back,
    required this.transferSource,
    required this.transferTarget,
    required this.moveTo,
    required this.upload,
    required this.dropFiles,
    required this.orChooseFile,
    required this.takePhoto,
    required this.addFile,
    required this.retry,
    required this.removeFile,
    required this.uploading,
    required this.uploadFailed,
    required this.uploaded,
    required this.fileTooLarge,
    required this.fileTypeRejected,
    required this.tooManyFiles,
  });

  /// Close buttons of dialogs, sheets, banners and toasts; dialog barriers.
  final String close;

  /// Spinner label.
  final String loading;

  /// Read after a loading button's label (Flutter only: the web marks it
  /// `aria-busy`).
  final String busy;

  /// Name of the toast region.
  final String notifications;

  /// Hint of an external link.
  final String externalLink;

  /// Copy button of copyable text.
  final String copy;

  /// Copy button after a successful copy.
  final String copied;

  /// Expands a clamped paragraph.
  final String expand;

  /// Collapses it again.
  final String collapse;

  /// Confirming button of `ThDialog.confirm` / `ThDialog.alert`.
  final String confirm;

  /// Cancelling button of `ThDialog.confirm`.
  final String cancel;

  /// Default watermark text.
  final String preview;

  // Data entry I (#31)

  /// Clear buttons of text fields.
  final String clear;

  /// Describes a field with a counter: `{max}` is the limit.
  final String maxLength;

  /// PasswordField toggle while hidden.
  final String showPassword;

  /// PasswordField toggle while shown.
  final String hidePassword;

  /// Names the strength meter.
  final String passwordStrength;

  /// Strength level.
  final String strengthWeak;

  /// Strength level.
  final String strengthFair;

  /// Strength level.
  final String strengthGood;

  /// Strength level.
  final String strengthStrong;

  /// Default SearchField label.
  final String search;

  /// Heading of SearchField's recent searches.
  final String recentSearches;

  /// NumberField's + stepper.
  final String increment;

  /// NumberField's − stepper.
  final String decrement;

  /// Read after a `currency` NumberField's value.
  final String currencyUnit;

  /// Autocomplete and Mentions with nothing matching.
  final String noResults;

  /// Announced after typing in Autocomplete: `{count}` options.
  final String resultCount;

  /// CheckboxGroup's parent checkbox.
  final String selectAll;

  /// Rating's value text: `{value}` of `{max}`.
  final String ratingValue;

  /// Names a range slider's first thumb, after the label.
  final String rangeStart;

  /// Names a range slider's second thumb, after the label.
  final String rangeEnd;

  /// ColorPicker's free colour row.
  final String customColor;

  /// ColorPicker's hex field.
  final String hexColor;

  /// ColorPicker's hex field error.
  final String invalidColor;
  // Navigation (#30). `{name}` placeholders are filled by [thFormat].

  /// Default name of ThBottomNav.
  final String mainNavigation;

  /// Name of a ThBreadcrumb.
  final String breadcrumb;

  /// ThBreadcrumb's "⋯" button that lists the hidden pages.
  final String showPath;

  /// Name of a ThPagination.
  final String pagination;

  /// Previous-page button.
  final String previousPage;

  /// Next-page button.
  final String nextPage;

  /// A page button's name: `{page}`.
  final String page;

  /// Simple pagination, read as one: `{page}`, `{count}`.
  final String pageOf;

  /// A page-size option: `{size}`.
  final String pageSize;

  /// Name of the page-size menu.
  final String pageSizeLabel;

  /// Label of the page jumper.
  final String jumpTo;

  /// Rows on this page: `{from}`, `{to}`, `{total}`.
  final String range;

  /// The loadMore button.
  final String loadMore;

  /// Under the loadMore button: `{shown}`, `{total}`.
  final String shown;

  /// Step status, read after its title.
  final String stepWait;

  /// Step status, read after its title.
  final String stepProcess;

  /// Step status, read after its title.
  final String stepFinish;

  /// Step status, read after its title.
  final String stepError;

  /// Name of a ThAnchor.
  final String toc;

  /// ThTabs' "+" button.
  final String addTab;

  /// A closable tab's close action: `{label}`.
  final String closeTab;

  /// ThBackToTop's name.
  final String backToTop;

  /// Read after a nav item with a count: `{count}`.
  final String badgeCount;

  /// Read after a nav item with a dot.
  final String badgeDot;
  // Feedback (#35)
  /// Name of the notification region (the stacked cards).
  final String notificationRegion;

  /// Accessible name of a [ThProgress] without its own label.
  final String progress;

  /// Default title of a 403 [ThResult].
  final String forbiddenTitle;

  /// Default body of a 403 [ThResult].
  final String forbiddenBody;

  /// Default title of a 404 [ThResult].
  final String notFoundTitle;

  /// Default body of a 404 [ThResult].
  final String notFoundBody;

  /// Default title of a 500 [ThResult].
  final String serverErrorTitle;

  /// Default body of a 500 [ThResult].
  final String serverErrorBody;

  // Table (#26). `{name}` slots are filled in by the table.

  /// Body of a table with no rows.
  final String tableEmpty;

  /// Title of a table whose data failed to load.
  final String tableError;

  /// Retry button of the table's error state.
  final String tableRetry;

  /// Default label of the table's search field.
  final String tableSearch;

  /// Name of a row's checkbox or radio: `{row}` = the row's title.
  final String tableSelectRow;

  /// Name of the select-all box: every row on this page.
  final String tableSelectPage;

  /// The offer after a full page is ticked: `{total}` rows in all.
  final String tableSelectAll;

  /// Status when the page is ticked: `{count}` rows.
  final String tableSelectedPage;

  /// Status when every row is: `{total}`.
  final String tableSelectedAll;

  /// Clears the selection.
  final String tableClearSelection;

  /// Name of a row's expand button: `{row}`.
  final String tableRowDetails;

  /// Header of the row actions column (read, not shown).
  final String tableActions;

  /// Name of a column's filter button: `{column}`.
  final String tableFilter;

  /// Last item of a filter menu.
  final String tableClearFilter;

  /// Label of the sort field shown with cards.
  final String tableSortBy;

  /// Sort field option: the app's own order.
  final String tableSortNone;

  /// Sort direction, read after a column name.
  final String tableSortAscending;

  /// Sort direction, read after a column name.
  final String tableSortDescending;

  /// Name of a column's resize handle: `{column}`.
  final String tableResize;

  /// The rows shown of all: `{from}`, `{to}`, `{total}`.
  final String tableRange;
  // Data entry II (#36)

  /// Month names, January first (calendar headers, year view).
  final List<String> monthNames;

  /// Short month names for the month grid.
  final List<String> monthShort;

  /// Weekday names, Monday first (the week starts on Monday).
  final List<String> weekdayNames;

  /// Column heads of the day grid, Monday first.
  final List<String> weekdayShort;

  /// A day cell's accessible name: `{weekday}`, `{day}`, `{month}` (number), `{monthName}`, `{year}`.
  final String dateLabel;

  /// The calendar header: `{month}` (number), `{monthName}`, `{year}`.
  final String monthYear;

  /// A week picker's value: `{week}` (ISO week number), `{year}`.
  final String weekValue;

  /// A quarter picker's value: `{quarter}`, `{year}`.
  final String quarterValue;

  /// Head of the week-number column.
  final String weekNumber;

  /// Calendar header button.
  final String previousMonth;

  /// Calendar header button.
  final String nextMonth;

  /// Calendar header button (month and quarter grids).
  final String previousYear;

  /// Calendar header button (month and quarter grids).
  final String nextYear;

  /// Calendar header button (year grid).
  final String previousYears;

  /// Calendar header button (year grid).
  final String nextYears;

  /// The header title, a button to the month grid.
  final String chooseMonth;

  /// The header title, a button to the year grid.
  final String chooseYear;

  /// The calendar button inside a date field.
  final String openCalendar;

  /// Placeholder of a typed date.
  final String datePlaceholder;

  /// A typed date that is not a date.
  final String invalidDate;

  /// A typed date outside `min` / `max` or disabled.
  final String dateUnavailable;

  /// Preset, and the calendar's jump-to-today button.
  final String today;

  /// Preset.
  final String yesterday;

  /// Range preset.
  final String last7Days;

  /// Range preset.
  final String last30Days;

  /// Range preset.
  final String thisWeek;

  /// Range preset.
  final String thisMonth;

  /// Names the preset list.
  final String presets;

  /// Placeholder of a typed time.
  final String timePlaceholder;

  /// A typed time that is not a time.
  final String invalidTime;

  /// The clock button inside a time field.
  final String chooseTime;

  /// Calendar view switch.
  final String monthView;

  /// Calendar view switch.
  final String yearView;

  /// A day cell with more events than it shows: `{count}` hidden.
  final String moreEvents;

  /// Events in a day or month, read and shown as a count.
  final String eventCount;

  /// Remove button of a chosen value's chip: `{label}`.
  final String removeItem;

  /// Select's row that adds what was typed: `{label}`.
  final String createOption;

  /// How many are chosen: `{count}`.
  final String selectedCount;

  /// Cascader's way back up a level on phones.
  final String back;

  /// Transfer's default left list title.
  final String transferSource;

  /// Transfer's default right list title.
  final String transferTarget;

  /// Transfer's move buttons: `{list}` is the destination title.
  final String moveTo;

  /// Upload's button.
  final String upload;

  /// Upload drop zone title.
  final String dropFiles;

  /// Upload drop zone, under the title.
  final String orChooseFile;

  /// Upload's camera button (phones).
  final String takePhoto;

  /// The add tile of a picture-card Upload.
  final String addFile;

  /// Retry a failed upload.
  final String retry;

  /// Remove a file from an Upload: `{name}`.
  final String removeFile;

  /// A file still uploading.
  final String uploading;

  /// A file whose upload failed (without its own message).
  final String uploadFailed;

  /// A file that finished uploading.
  final String uploaded;

  /// A rejected file: `{name}`, `{max}` (formatted size).
  final String fileTooLarge;

  /// A rejected file: `{name}`.
  final String fileTypeRejected;

  /// Files over `maxCount`: `{max}`.
  final String tooManyFiles;

  // Data display II (#34)

  /// A closable tag's close button: `{label}` is the tag's text.
  final String removeTag;

  /// AvatarGroup's overflow avatar: `{count}` people not shown.
  final String morePeople;

  /// ThList's default empty state.
  final String noData;

  /// ThStatistic's delta, going up.
  final String increase;

  /// ThStatistic's delta, going down.
  final String decrease;

  /// ThStatistic's delta of zero.
  final String unchanged;

  /// ThCountdown's day count: `{count}` days.
  final String days;

  /// ThTimeline's pending item.
  final String pending;

  // Overlays and media (#34)

  /// Default name of a [ThCarousel], and what it is (aria-roledescription).
  final String carousel;

  /// What one slide is (aria-roledescription).
  final String slide;

  /// Names a slide: `{index}` of `{total}`.
  final String slidePosition;

  /// [ThCarousel]'s previous arrow.
  final String previousSlide;

  /// [ThCarousel]'s next arrow.
  final String nextSlide;

  /// A [ThCarousel] dot: `{index}`.
  final String goToSlide;

  /// Stops a [ThCarousel]'s autoplay.
  final String pauseAutoplay;

  /// Resumes it.
  final String playAutoplay;

  /// An [ThImage] that failed to load.
  final String imageError;

  /// Names an [ThImage] that opens the viewer: `{alt}`.
  final String openPreview;

  /// [ThImage] viewer toolbar.
  final String zoomIn;

  /// [ThImage] viewer toolbar.
  final String zoomOut;

  /// [ThImage] viewer toolbar.
  final String rotateLeft;

  /// [ThImage] viewer toolbar.
  final String rotateRight;

  /// [ThImage] viewer toolbar: back to fit, unrotated.
  final String resetView;

  /// Gallery viewer's previous arrow.
  final String previousImage;

  /// Gallery viewer's next arrow.
  final String nextImage;

  /// Gallery viewer's counter: `{index}` of `{total}`.
  final String imagePosition;

  /// Default name of a [ThQRCode]: `{value}`.
  final String qrCode;

  /// An expired [ThQRCode].
  final String qrExpired;

  /// Refreshes an expired [ThQRCode].
  final String refresh;

  /// Ends a [ThTour] early.
  final String tourSkip;

  /// [ThTour]'s back button.
  final String tourPrevious;

  /// [ThTour]'s next button.
  final String tourNext;

  /// [ThTour]'s last button.
  final String tourFinish;

  /// [ThTour]'s step counter: `{current}` of `{total}`.
  final String tourProgress;
  // Form (#33). `{label}` is the field's label (or [formThisField]); `{row}` a [ThFormList] row's name.

  /// Validation: a required field left empty.
  final String formRequired;

  /// Validation: text shorter than `{min}` characters.
  final String formTooShort;

  /// Validation: text longer than `{max}` characters.
  final String formTooLong;

  /// Validation: a number under `{min}`.
  final String formMinValue;

  /// Validation: a number over `{max}`.
  final String formMaxValue;

  /// Validation: fewer than `{min}` items chosen.
  final String formMinItems;

  /// Validation: more than `{max}` items chosen.
  final String formMaxItems;

  /// Validation: not an e-mail address.
  final String formEmail;

  /// Validation: not a web link.
  final String formUrl;

  /// Validation: not a number.
  final String formNumber;

  /// Validation: not a whole number.
  final String formInteger;

  /// Validation: does not match the field's pattern.
  final String formPattern;

  /// Stands in for `{label}` when a field has none.
  final String formThisField;

  /// Mark after an optional field's label ([ThRequiredMark.optional]).
  final String formOptional;

  /// Shown while an async rule runs.
  final String formValidating;

  /// Title of the error summary: `{count}` fields.
  final String formErrorSummary;

  /// Name of a field's tooltip button: `{label}`.
  final String formMoreInfo;

  /// Default name of a [ThFormList] row: `{index}` from 1.
  final String formListRow;

  /// [ThFormList]'s add button.
  final String formListAdd;

  /// A row's remove button: `{row}`.
  final String formListRemove;

  /// A row's move-up button.
  final String formListMoveUp;

  /// A row's move-down button.
  final String formListMoveDown;

  /// Announced after a row is added.
  final String formListAdded;

  /// Announced after a row is removed.
  final String formListRemoved;

  /// Announced after a row moves: `{index}` is its new position from 1.
  final String formListMoved;

  /// Tiếng Việt.
  static const vi = ThStrings(
    close: 'Đóng',
    loading: 'Đang tải',
    busy: 'Đang xử lý',
    notifications: 'Thông báo',
    externalLink: 'Mở ngoài ứng dụng',
    copy: 'Sao chép',
    copied: 'Đã sao chép',
    expand: 'Xem thêm',
    collapse: 'Thu gọn',
    confirm: 'Đồng ý',
    cancel: 'Huỷ',
    preview: 'Bản xem thử',
    clear: 'Xoá nội dung',
    maxLength: 'Tối đa {max} ký tự',
    showPassword: 'Hiện mật khẩu',
    hidePassword: 'Ẩn mật khẩu',
    passwordStrength: 'Độ mạnh mật khẩu',
    strengthWeak: 'Yếu',
    strengthFair: 'Trung bình',
    strengthGood: 'Khá',
    strengthStrong: 'Mạnh',
    search: 'Tìm kiếm',
    recentSearches: 'Tìm gần đây',
    increment: 'Tăng',
    decrement: 'Giảm',
    currencyUnit: 'đồng',
    noResults: 'Không có kết quả',
    resultCount: '{count} kết quả',
    selectAll: 'Chọn tất cả',
    ratingValue: '{value} trên {max} sao',
    rangeStart: 'từ',
    rangeEnd: 'đến',
    customColor: 'Màu khác',
    hexColor: 'Mã màu',
    invalidColor: 'Mã màu chưa đúng',
    mainNavigation: 'Điều hướng chính',
    breadcrumb: 'Đường dẫn',
    showPath: 'Hiện các trang trước',
    pagination: 'Phân trang',
    previousPage: 'Trang trước',
    nextPage: 'Trang sau',
    page: 'Trang {page}',
    pageOf: 'Trang {page} / {count}',
    pageSize: '{size} / trang',
    pageSizeLabel: 'Số mục mỗi trang',
    jumpTo: 'Đến trang',
    range: '{from}–{to} trên {total}',
    loadMore: 'Tải thêm',
    shown: 'Đã hiện {shown} / {total}',
    stepWait: 'Chưa bắt đầu',
    stepProcess: 'Đang thực hiện',
    stepFinish: 'Đã xong',
    stepError: 'Có lỗi',
    toc: 'Mục lục',
    addTab: 'Thêm thẻ',
    closeTab: 'Đóng {label}',
    backToTop: 'Lên đầu trang',
    badgeCount: '{count} mới',
    badgeDot: 'Có mục mới',
    // Feedback (#35)
    notificationRegion: 'Bảng thông báo',
    progress: 'Tiến độ',
    forbiddenTitle: 'Bạn không có quyền xem trang này',
    forbiddenBody: 'Hãy đăng nhập bằng tài khoản khác, hoặc nhờ người quản lý cấp quyền.',
    notFoundTitle: 'Không tìm thấy trang',
    notFoundBody: 'Trang này không tồn tại hoặc đã được chuyển đi.',
    serverErrorTitle: 'Đã có lỗi xảy ra',
    serverErrorBody: 'Máy chủ đang gặp sự cố. Thử lại sau ít phút.',
    tableEmpty: 'Không có dữ liệu',
    tableError: 'Không tải được dữ liệu',
    tableRetry: 'Thử lại',
    tableSearch: 'Tìm kiếm',
    tableSelectRow: 'Chọn {row}',
    tableSelectPage: 'Chọn mọi hàng trên trang',
    tableSelectAll: 'Chọn tất cả {total} hàng',
    tableSelectedPage: 'Đã chọn {count} hàng trên trang này.',
    tableSelectedAll: 'Đã chọn tất cả {total} hàng.',
    tableClearSelection: 'Bỏ chọn',
    tableRowDetails: 'Chi tiết: {row}',
    tableActions: 'Thao tác',
    tableFilter: 'Lọc theo {column}',
    tableClearFilter: 'Bỏ lọc',
    tableSortBy: 'Sắp xếp theo',
    tableSortNone: 'Mặc định',
    tableSortAscending: 'tăng dần',
    tableSortDescending: 'giảm dần',
    tableResize: 'Đổi độ rộng cột {column}',
    tableRange: '{from}–{to} trong {total}',
    // Data display II (#34)
    removeTag: 'Bỏ {label}',
    morePeople: '{count} người khác',
    noData: 'Chưa có dữ liệu',
    increase: 'Tăng',
    decrease: 'Giảm',
    unchanged: 'Không đổi',
    days: '{count} ngày',
    pending: 'Đang tiếp diễn',
    // Overlays and media (#34)
    carousel: 'Trình chiếu',
    slide: 'Trang chiếu',
    slidePosition: '{index} trên {total}',
    previousSlide: 'Trang trước',
    nextSlide: 'Trang sau',
    goToSlide: 'Đến trang {index}',
    pauseAutoplay: 'Tạm dừng tự chạy',
    playAutoplay: 'Tiếp tục tự chạy',
    imageError: 'Không tải được ảnh',
    openPreview: 'Xem ảnh lớn: {alt}',
    zoomIn: 'Phóng to',
    zoomOut: 'Thu nhỏ',
    rotateLeft: 'Xoay trái',
    rotateRight: 'Xoay phải',
    resetView: 'Đặt lại',
    previousImage: 'Ảnh trước',
    nextImage: 'Ảnh sau',
    imagePosition: 'Ảnh {index} trên {total}',
    qrCode: 'Mã QR: {value}',
    qrExpired: 'Mã QR đã hết hạn',
    refresh: 'Làm mới',
    tourSkip: 'Bỏ qua',
    tourPrevious: 'Quay lại',
    tourNext: 'Tiếp',
    tourFinish: 'Xong',
    tourProgress: 'Bước {current}/{total}',
    // Form (#33)
    formRequired: '{label} không được để trống',
    formTooShort: '{label} cần ít nhất {min} ký tự',
    formTooLong: '{label} chỉ được tối đa {max} ký tự',
    formMinValue: '{label} phải từ {min} trở lên',
    formMaxValue: '{label} không được lớn hơn {max}',
    formMinItems: '{label}: chọn ít nhất {min}',
    formMaxItems: '{label}: chọn tối đa {max}',
    formEmail: '{label} cần có dạng ten@vidu.com',
    formUrl: '{label} cần có dạng https://vidu.com',
    formNumber: '{label} phải là số',
    formInteger: '{label} phải là số nguyên',
    formPattern: '{label} chưa đúng định dạng',
    formThisField: 'Mục này',
    formOptional: '(không bắt buộc)',
    formValidating: 'Đang kiểm tra…',
    formErrorSummary: 'Còn {count} mục cần sửa',
    formMoreInfo: 'Giải thích thêm về {label}',
    formListRow: 'dòng {index}',
    formListAdd: 'Thêm dòng',
    formListRemove: 'Xoá {row}',
    formListMoveUp: 'Chuyển {row} lên',
    formListMoveDown: 'Chuyển {row} xuống',
    formListAdded: 'Đã thêm {row}',
    formListRemoved: 'Đã xoá {row}',
    formListMoved: 'Đã chuyển {row} đến vị trí {index}',
    // Data entry II (#36)
    monthNames: ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'],
    monthShort: ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'],
    weekdayNames: ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'],
    weekdayShort: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
    dateLabel: '{weekday}, ngày {day} tháng {month} năm {year}',
    monthYear: 'Tháng {month}, {year}',
    weekValue: 'Tuần {week}, {year}',
    quarterValue: 'Quý {quarter}/{year}',
    weekNumber: 'Tuần',
    previousMonth: 'Tháng trước',
    nextMonth: 'Tháng sau',
    previousYear: 'Năm trước',
    nextYear: 'Năm sau',
    previousYears: 'Các năm trước',
    nextYears: 'Các năm sau',
    chooseMonth: 'Chọn tháng',
    chooseYear: 'Chọn năm',
    openCalendar: 'Mở lịch',
    datePlaceholder: 'dd/mm/yyyy',
    invalidDate: 'Ngày chưa đúng, nhập theo dd/mm/yyyy',
    dateUnavailable: 'Không chọn được ngày này',
    today: 'Hôm nay',
    yesterday: 'Hôm qua',
    last7Days: '7 ngày qua',
    last30Days: '30 ngày qua',
    thisWeek: 'Tuần này',
    thisMonth: 'Tháng này',
    presets: 'Chọn nhanh',
    timePlaceholder: 'hh:mm',
    invalidTime: 'Giờ chưa đúng, nhập theo hh:mm',
    chooseTime: 'Chọn giờ',
    monthView: 'Tháng',
    yearView: 'Năm',
    moreEvents: '+{count} nữa',
    eventCount: '{count} sự kiện',
    removeItem: 'Bỏ {label}',
    createOption: 'Thêm “{label}”',
    selectedCount: 'Đã chọn {count}',
    back: 'Quay lại',
    transferSource: 'Chưa chọn',
    transferTarget: 'Đã chọn',
    moveTo: 'Chuyển sang “{list}”',
    upload: 'Tải tệp lên',
    dropFiles: 'Kéo thả tệp vào đây',
    orChooseFile: 'hoặc bấm để chọn tệp',
    takePhoto: 'Chụp ảnh',
    addFile: 'Thêm ảnh',
    retry: 'Thử lại',
    removeFile: 'Xoá {name}',
    uploading: 'Đang tải lên',
    uploadFailed: 'Tải lên không thành công',
    uploaded: 'Đã tải lên',
    fileTooLarge: '{name} lớn hơn {max}',
    fileTypeRejected: '{name}: không nhận loại tệp này',
    tooManyFiles: 'Chỉ nhận tối đa {max} tệp',
  );

  /// English.
  static const en = ThStrings(
    close: 'Close',
    loading: 'Loading',
    busy: 'Working',
    notifications: 'Notifications',
    externalLink: 'Opens outside the app',
    copy: 'Copy',
    copied: 'Copied',
    expand: 'Show more',
    collapse: 'Show less',
    confirm: 'OK',
    cancel: 'Cancel',
    preview: 'Preview',
    clear: 'Clear',
    maxLength: 'At most {max} characters',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    passwordStrength: 'Password strength',
    strengthWeak: 'Weak',
    strengthFair: 'Fair',
    strengthGood: 'Good',
    strengthStrong: 'Strong',
    search: 'Search',
    recentSearches: 'Recent searches',
    increment: 'Increase',
    decrement: 'Decrease',
    currencyUnit: 'dong',
    noResults: 'No results',
    resultCount: '{count} results',
    selectAll: 'Select all',
    ratingValue: '{value} of {max} stars',
    rangeStart: 'from',
    rangeEnd: 'to',
    customColor: 'Custom colour',
    hexColor: 'Hex colour',
    invalidColor: 'Not a valid hex colour',
    mainNavigation: 'Main navigation',
    breadcrumb: 'Breadcrumb',
    showPath: 'Show earlier pages',
    pagination: 'Pagination',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    page: 'Page {page}',
    pageOf: 'Page {page} of {count}',
    pageSize: '{size} / page',
    pageSizeLabel: 'Items per page',
    jumpTo: 'Go to page',
    range: '{from}–{to} of {total}',
    loadMore: 'Load more',
    shown: 'Showing {shown} of {total}',
    stepWait: 'Not started',
    stepProcess: 'In progress',
    stepFinish: 'Done',
    stepError: 'Error',
    toc: 'On this page',
    addTab: 'Add tab',
    closeTab: 'Close {label}',
    backToTop: 'Back to top',
    badgeCount: '{count} new',
    badgeDot: 'New items',
    // Feedback (#35)
    notificationRegion: 'Notification panel',
    progress: 'Progress',
    forbiddenTitle: 'You don\'t have access to this page',
    forbiddenBody: 'Sign in with another account, or ask an administrator for access.',
    notFoundTitle: 'Page not found',
    notFoundBody: 'This page doesn\'t exist or has moved.',
    serverErrorTitle: 'Something went wrong',
    serverErrorBody: 'The server is having trouble. Try again in a few minutes.',
    tableEmpty: 'No data',
    tableError: 'Couldn\'t load the data',
    tableRetry: 'Try again',
    tableSearch: 'Search',
    tableSelectRow: 'Select {row}',
    tableSelectPage: 'Select all rows on this page',
    tableSelectAll: 'Select all {total} rows',
    tableSelectedPage: '{count} rows on this page are selected.',
    tableSelectedAll: 'All {total} rows are selected.',
    tableClearSelection: 'Clear selection',
    tableRowDetails: 'Details: {row}',
    tableActions: 'Actions',
    tableFilter: 'Filter by {column}',
    tableClearFilter: 'Clear filter',
    tableSortBy: 'Sort by',
    tableSortNone: 'Default',
    tableSortAscending: 'ascending',
    tableSortDescending: 'descending',
    tableResize: 'Resize column {column}',
    tableRange: '{from}–{to} of {total}',
    // Data display II (#34)
    removeTag: 'Remove {label}',
    morePeople: '{count} more',
    noData: 'No data yet',
    increase: 'Up',
    decrease: 'Down',
    unchanged: 'No change',
    days: '{count} d',
    pending: 'In progress',
    // Overlays and media (#34)
    carousel: 'Carousel',
    slide: 'Slide',
    slidePosition: '{index} of {total}',
    previousSlide: 'Previous slide',
    nextSlide: 'Next slide',
    goToSlide: 'Go to slide {index}',
    pauseAutoplay: 'Pause autoplay',
    playAutoplay: 'Resume autoplay',
    imageError: 'Couldn\'t load the image',
    openPreview: 'View larger: {alt}',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    rotateLeft: 'Rotate left',
    rotateRight: 'Rotate right',
    resetView: 'Reset view',
    previousImage: 'Previous image',
    nextImage: 'Next image',
    imagePosition: 'Image {index} of {total}',
    qrCode: 'QR code: {value}',
    qrExpired: 'QR code expired',
    refresh: 'Refresh',
    tourSkip: 'Skip',
    tourPrevious: 'Back',
    tourNext: 'Next',
    tourFinish: 'Done',
    tourProgress: 'Step {current} of {total}',
    // Form (#33)
    formRequired: '{label} is required',
    formTooShort: '{label} needs at least {min} characters',
    formTooLong: '{label} can have at most {max} characters',
    formMinValue: '{label} must be {min} or more',
    formMaxValue: '{label} must be {max} or less',
    formMinItems: '{label}: choose at least {min}',
    formMaxItems: '{label}: choose at most {max}',
    formEmail: '{label} should look like name@example.com',
    formUrl: '{label} should look like https://example.com',
    formNumber: '{label} must be a number',
    formInteger: '{label} must be a whole number',
    formPattern: '{label} is not in the right format',
    formThisField: 'This field',
    formOptional: '(optional)',
    formValidating: 'Checking…',
    formErrorSummary: '{count} fields need fixing',
    formMoreInfo: 'More about {label}',
    formListRow: 'row {index}',
    formListAdd: 'Add row',
    formListRemove: 'Remove {row}',
    formListMoveUp: 'Move {row} up',
    formListMoveDown: 'Move {row} down',
    formListAdded: 'Added {row}',
    formListRemoved: 'Removed {row}',
    formListMoved: 'Moved {row} to position {index}',
    // Data entry II (#36)
    monthNames: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    monthShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    weekdayNames: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    weekdayShort: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
    dateLabel: '{weekday}, {monthName} {day}, {year}',
    monthYear: '{monthName} {year}',
    weekValue: 'Week {week}, {year}',
    quarterValue: 'Q{quarter} {year}',
    weekNumber: 'Wk',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    previousYear: 'Previous year',
    nextYear: 'Next year',
    previousYears: 'Earlier years',
    nextYears: 'Later years',
    chooseMonth: 'Choose month',
    chooseYear: 'Choose year',
    openCalendar: 'Open calendar',
    datePlaceholder: 'dd/mm/yyyy',
    invalidDate: 'Not a valid date, use dd/mm/yyyy',
    dateUnavailable: 'This date can\'t be chosen',
    today: 'Today',
    yesterday: 'Yesterday',
    last7Days: 'Last 7 days',
    last30Days: 'Last 30 days',
    thisWeek: 'This week',
    thisMonth: 'This month',
    presets: 'Quick picks',
    timePlaceholder: 'hh:mm',
    invalidTime: 'Not a valid time, use hh:mm',
    chooseTime: 'Choose time',
    monthView: 'Month',
    yearView: 'Year',
    moreEvents: '+{count} more',
    eventCount: '{count} events',
    removeItem: 'Remove {label}',
    createOption: 'Add “{label}”',
    selectedCount: '{count} selected',
    back: 'Back',
    transferSource: 'Available',
    transferTarget: 'Chosen',
    moveTo: 'Move to “{list}”',
    upload: 'Upload a file',
    dropFiles: 'Drop files here',
    orChooseFile: 'or click to choose',
    takePhoto: 'Take a photo',
    addFile: 'Add image',
    retry: 'Retry',
    removeFile: 'Remove {name}',
    uploading: 'Uploading',
    uploadFailed: 'Upload failed',
    uploaded: 'Uploaded',
    fileTooLarge: '{name} is larger than {max}',
    fileTypeRejected: '{name}: this file type isn\'t accepted',
    tooManyFiles: 'At most {max} files',
  );

  /// The built-in table for [locale].
  static ThStrings of(ThLocale locale) => switch (locale) {
    ThLocale.vi => vi,
    ThLocale.en => en,
  };

  /// This table with single strings replaced.
  ThStrings copyWith({
    String? close,
    String? loading,
    String? busy,
    String? notifications,
    String? externalLink,
    String? copy,
    String? copied,
    String? expand,
    String? collapse,
    String? confirm,
    String? cancel,
    String? preview,
    String? clear,
    String? maxLength,
    String? showPassword,
    String? hidePassword,
    String? passwordStrength,
    String? strengthWeak,
    String? strengthFair,
    String? strengthGood,
    String? strengthStrong,
    String? search,
    String? recentSearches,
    String? increment,
    String? decrement,
    String? currencyUnit,
    String? noResults,
    String? resultCount,
    String? selectAll,
    String? ratingValue,
    String? rangeStart,
    String? rangeEnd,
    String? customColor,
    String? hexColor,
    String? invalidColor,
    String? mainNavigation,
    String? breadcrumb,
    String? showPath,
    String? pagination,
    String? previousPage,
    String? nextPage,
    String? page,
    String? pageOf,
    String? pageSize,
    String? pageSizeLabel,
    String? jumpTo,
    String? range,
    String? loadMore,
    String? shown,
    String? stepWait,
    String? stepProcess,
    String? stepFinish,
    String? stepError,
    String? toc,
    String? addTab,
    String? closeTab,
    String? backToTop,
    String? badgeCount,
    String? badgeDot,
    // Feedback (#35)
    String? notificationRegion,
    String? progress,
    String? forbiddenTitle,
    String? forbiddenBody,
    String? notFoundTitle,
    String? notFoundBody,
    String? serverErrorTitle,
    String? serverErrorBody,
    String? tableEmpty,
    String? tableError,
    String? tableRetry,
    String? tableSearch,
    String? tableSelectRow,
    String? tableSelectPage,
    String? tableSelectAll,
    String? tableSelectedPage,
    String? tableSelectedAll,
    String? tableClearSelection,
    String? tableRowDetails,
    String? tableActions,
    String? tableFilter,
    String? tableClearFilter,
    String? tableSortBy,
    String? tableSortNone,
    String? tableSortAscending,
    String? tableSortDescending,
    String? tableResize,
    String? tableRange,
    // Data display II (#34)
    String? removeTag,
    String? morePeople,
    String? noData,
    String? increase,
    String? decrease,
    String? unchanged,
    String? days,
    String? pending,
    // Overlays and media (#34)
    String? carousel,
    String? slide,
    String? slidePosition,
    String? previousSlide,
    String? nextSlide,
    String? goToSlide,
    String? pauseAutoplay,
    String? playAutoplay,
    String? imageError,
    String? openPreview,
    String? zoomIn,
    String? zoomOut,
    String? rotateLeft,
    String? rotateRight,
    String? resetView,
    String? previousImage,
    String? nextImage,
    String? imagePosition,
    String? qrCode,
    String? qrExpired,
    String? refresh,
    String? tourSkip,
    String? tourPrevious,
    String? tourNext,
    String? tourFinish,
    String? tourProgress,
    // Form (#33)
    String? formRequired,
    String? formTooShort,
    String? formTooLong,
    String? formMinValue,
    String? formMaxValue,
    String? formMinItems,
    String? formMaxItems,
    String? formEmail,
    String? formUrl,
    String? formNumber,
    String? formInteger,
    String? formPattern,
    String? formThisField,
    String? formOptional,
    String? formValidating,
    String? formErrorSummary,
    String? formMoreInfo,
    String? formListRow,
    String? formListAdd,
    String? formListRemove,
    String? formListMoveUp,
    String? formListMoveDown,
    String? formListAdded,
    String? formListRemoved,
    String? formListMoved,
    // Data entry II (#36)
    List<String>? monthNames,
    List<String>? monthShort,
    List<String>? weekdayNames,
    List<String>? weekdayShort,
    String? dateLabel,
    String? monthYear,
    String? weekValue,
    String? quarterValue,
    String? weekNumber,
    String? previousMonth,
    String? nextMonth,
    String? previousYear,
    String? nextYear,
    String? previousYears,
    String? nextYears,
    String? chooseMonth,
    String? chooseYear,
    String? openCalendar,
    String? datePlaceholder,
    String? invalidDate,
    String? dateUnavailable,
    String? today,
    String? yesterday,
    String? last7Days,
    String? last30Days,
    String? thisWeek,
    String? thisMonth,
    String? presets,
    String? timePlaceholder,
    String? invalidTime,
    String? chooseTime,
    String? monthView,
    String? yearView,
    String? moreEvents,
    String? eventCount,
    String? removeItem,
    String? createOption,
    String? selectedCount,
    String? back,
    String? transferSource,
    String? transferTarget,
    String? moveTo,
    String? upload,
    String? dropFiles,
    String? orChooseFile,
    String? takePhoto,
    String? addFile,
    String? retry,
    String? removeFile,
    String? uploading,
    String? uploadFailed,
    String? uploaded,
    String? fileTooLarge,
    String? fileTypeRejected,
    String? tooManyFiles,
  }) => ThStrings(
    close: close ?? this.close,
    loading: loading ?? this.loading,
    busy: busy ?? this.busy,
    notifications: notifications ?? this.notifications,
    externalLink: externalLink ?? this.externalLink,
    copy: copy ?? this.copy,
    copied: copied ?? this.copied,
    expand: expand ?? this.expand,
    collapse: collapse ?? this.collapse,
    confirm: confirm ?? this.confirm,
    cancel: cancel ?? this.cancel,
    preview: preview ?? this.preview,
    clear: clear ?? this.clear,
    maxLength: maxLength ?? this.maxLength,
    showPassword: showPassword ?? this.showPassword,
    hidePassword: hidePassword ?? this.hidePassword,
    passwordStrength: passwordStrength ?? this.passwordStrength,
    strengthWeak: strengthWeak ?? this.strengthWeak,
    strengthFair: strengthFair ?? this.strengthFair,
    strengthGood: strengthGood ?? this.strengthGood,
    strengthStrong: strengthStrong ?? this.strengthStrong,
    search: search ?? this.search,
    recentSearches: recentSearches ?? this.recentSearches,
    increment: increment ?? this.increment,
    decrement: decrement ?? this.decrement,
    currencyUnit: currencyUnit ?? this.currencyUnit,
    noResults: noResults ?? this.noResults,
    resultCount: resultCount ?? this.resultCount,
    selectAll: selectAll ?? this.selectAll,
    ratingValue: ratingValue ?? this.ratingValue,
    rangeStart: rangeStart ?? this.rangeStart,
    rangeEnd: rangeEnd ?? this.rangeEnd,
    customColor: customColor ?? this.customColor,
    hexColor: hexColor ?? this.hexColor,
    invalidColor: invalidColor ?? this.invalidColor,
    mainNavigation: mainNavigation ?? this.mainNavigation,
    breadcrumb: breadcrumb ?? this.breadcrumb,
    showPath: showPath ?? this.showPath,
    pagination: pagination ?? this.pagination,
    previousPage: previousPage ?? this.previousPage,
    nextPage: nextPage ?? this.nextPage,
    page: page ?? this.page,
    pageOf: pageOf ?? this.pageOf,
    pageSize: pageSize ?? this.pageSize,
    pageSizeLabel: pageSizeLabel ?? this.pageSizeLabel,
    jumpTo: jumpTo ?? this.jumpTo,
    range: range ?? this.range,
    loadMore: loadMore ?? this.loadMore,
    shown: shown ?? this.shown,
    stepWait: stepWait ?? this.stepWait,
    stepProcess: stepProcess ?? this.stepProcess,
    stepFinish: stepFinish ?? this.stepFinish,
    stepError: stepError ?? this.stepError,
    toc: toc ?? this.toc,
    addTab: addTab ?? this.addTab,
    closeTab: closeTab ?? this.closeTab,
    backToTop: backToTop ?? this.backToTop,
    badgeCount: badgeCount ?? this.badgeCount,
    badgeDot: badgeDot ?? this.badgeDot,
    // Feedback (#35)
    notificationRegion: notificationRegion ?? this.notificationRegion,
    progress: progress ?? this.progress,
    forbiddenTitle: forbiddenTitle ?? this.forbiddenTitle,
    forbiddenBody: forbiddenBody ?? this.forbiddenBody,
    notFoundTitle: notFoundTitle ?? this.notFoundTitle,
    notFoundBody: notFoundBody ?? this.notFoundBody,
    serverErrorTitle: serverErrorTitle ?? this.serverErrorTitle,
    serverErrorBody: serverErrorBody ?? this.serverErrorBody,
    tableEmpty: tableEmpty ?? this.tableEmpty,
    tableError: tableError ?? this.tableError,
    tableRetry: tableRetry ?? this.tableRetry,
    tableSearch: tableSearch ?? this.tableSearch,
    tableSelectRow: tableSelectRow ?? this.tableSelectRow,
    tableSelectPage: tableSelectPage ?? this.tableSelectPage,
    tableSelectAll: tableSelectAll ?? this.tableSelectAll,
    tableSelectedPage: tableSelectedPage ?? this.tableSelectedPage,
    tableSelectedAll: tableSelectedAll ?? this.tableSelectedAll,
    tableClearSelection: tableClearSelection ?? this.tableClearSelection,
    tableRowDetails: tableRowDetails ?? this.tableRowDetails,
    tableActions: tableActions ?? this.tableActions,
    tableFilter: tableFilter ?? this.tableFilter,
    tableClearFilter: tableClearFilter ?? this.tableClearFilter,
    tableSortBy: tableSortBy ?? this.tableSortBy,
    tableSortNone: tableSortNone ?? this.tableSortNone,
    tableSortAscending: tableSortAscending ?? this.tableSortAscending,
    tableSortDescending: tableSortDescending ?? this.tableSortDescending,
    tableResize: tableResize ?? this.tableResize,
    tableRange: tableRange ?? this.tableRange,
    // Data display II (#34)
    removeTag: removeTag ?? this.removeTag,
    morePeople: morePeople ?? this.morePeople,
    noData: noData ?? this.noData,
    increase: increase ?? this.increase,
    decrease: decrease ?? this.decrease,
    unchanged: unchanged ?? this.unchanged,
    days: days ?? this.days,
    pending: pending ?? this.pending,
    // Overlays and media (#34)
    carousel: carousel ?? this.carousel,
    slide: slide ?? this.slide,
    slidePosition: slidePosition ?? this.slidePosition,
    previousSlide: previousSlide ?? this.previousSlide,
    nextSlide: nextSlide ?? this.nextSlide,
    goToSlide: goToSlide ?? this.goToSlide,
    pauseAutoplay: pauseAutoplay ?? this.pauseAutoplay,
    playAutoplay: playAutoplay ?? this.playAutoplay,
    imageError: imageError ?? this.imageError,
    openPreview: openPreview ?? this.openPreview,
    zoomIn: zoomIn ?? this.zoomIn,
    zoomOut: zoomOut ?? this.zoomOut,
    rotateLeft: rotateLeft ?? this.rotateLeft,
    rotateRight: rotateRight ?? this.rotateRight,
    resetView: resetView ?? this.resetView,
    previousImage: previousImage ?? this.previousImage,
    nextImage: nextImage ?? this.nextImage,
    imagePosition: imagePosition ?? this.imagePosition,
    qrCode: qrCode ?? this.qrCode,
    qrExpired: qrExpired ?? this.qrExpired,
    refresh: refresh ?? this.refresh,
    tourSkip: tourSkip ?? this.tourSkip,
    tourPrevious: tourPrevious ?? this.tourPrevious,
    tourNext: tourNext ?? this.tourNext,
    tourFinish: tourFinish ?? this.tourFinish,
    tourProgress: tourProgress ?? this.tourProgress,
    // Form (#33)
    formRequired: formRequired ?? this.formRequired,
    formTooShort: formTooShort ?? this.formTooShort,
    formTooLong: formTooLong ?? this.formTooLong,
    formMinValue: formMinValue ?? this.formMinValue,
    formMaxValue: formMaxValue ?? this.formMaxValue,
    formMinItems: formMinItems ?? this.formMinItems,
    formMaxItems: formMaxItems ?? this.formMaxItems,
    formEmail: formEmail ?? this.formEmail,
    formUrl: formUrl ?? this.formUrl,
    formNumber: formNumber ?? this.formNumber,
    formInteger: formInteger ?? this.formInteger,
    formPattern: formPattern ?? this.formPattern,
    formThisField: formThisField ?? this.formThisField,
    formOptional: formOptional ?? this.formOptional,
    formValidating: formValidating ?? this.formValidating,
    formErrorSummary: formErrorSummary ?? this.formErrorSummary,
    formMoreInfo: formMoreInfo ?? this.formMoreInfo,
    formListRow: formListRow ?? this.formListRow,
    formListAdd: formListAdd ?? this.formListAdd,
    formListRemove: formListRemove ?? this.formListRemove,
    formListMoveUp: formListMoveUp ?? this.formListMoveUp,
    formListMoveDown: formListMoveDown ?? this.formListMoveDown,
    formListAdded: formListAdded ?? this.formListAdded,
    formListRemoved: formListRemoved ?? this.formListRemoved,
    formListMoved: formListMoved ?? this.formListMoved,
    // Data entry II (#36)
    monthNames: monthNames ?? this.monthNames,
    monthShort: monthShort ?? this.monthShort,
    weekdayNames: weekdayNames ?? this.weekdayNames,
    weekdayShort: weekdayShort ?? this.weekdayShort,
    dateLabel: dateLabel ?? this.dateLabel,
    monthYear: monthYear ?? this.monthYear,
    weekValue: weekValue ?? this.weekValue,
    quarterValue: quarterValue ?? this.quarterValue,
    weekNumber: weekNumber ?? this.weekNumber,
    previousMonth: previousMonth ?? this.previousMonth,
    nextMonth: nextMonth ?? this.nextMonth,
    previousYear: previousYear ?? this.previousYear,
    nextYear: nextYear ?? this.nextYear,
    previousYears: previousYears ?? this.previousYears,
    nextYears: nextYears ?? this.nextYears,
    chooseMonth: chooseMonth ?? this.chooseMonth,
    chooseYear: chooseYear ?? this.chooseYear,
    openCalendar: openCalendar ?? this.openCalendar,
    datePlaceholder: datePlaceholder ?? this.datePlaceholder,
    invalidDate: invalidDate ?? this.invalidDate,
    dateUnavailable: dateUnavailable ?? this.dateUnavailable,
    today: today ?? this.today,
    yesterday: yesterday ?? this.yesterday,
    last7Days: last7Days ?? this.last7Days,
    last30Days: last30Days ?? this.last30Days,
    thisWeek: thisWeek ?? this.thisWeek,
    thisMonth: thisMonth ?? this.thisMonth,
    presets: presets ?? this.presets,
    timePlaceholder: timePlaceholder ?? this.timePlaceholder,
    invalidTime: invalidTime ?? this.invalidTime,
    chooseTime: chooseTime ?? this.chooseTime,
    monthView: monthView ?? this.monthView,
    yearView: yearView ?? this.yearView,
    moreEvents: moreEvents ?? this.moreEvents,
    eventCount: eventCount ?? this.eventCount,
    removeItem: removeItem ?? this.removeItem,
    createOption: createOption ?? this.createOption,
    selectedCount: selectedCount ?? this.selectedCount,
    back: back ?? this.back,
    transferSource: transferSource ?? this.transferSource,
    transferTarget: transferTarget ?? this.transferTarget,
    moveTo: moveTo ?? this.moveTo,
    upload: upload ?? this.upload,
    dropFiles: dropFiles ?? this.dropFiles,
    orChooseFile: orChooseFile ?? this.orChooseFile,
    takePhoto: takePhoto ?? this.takePhoto,
    addFile: addFile ?? this.addFile,
    retry: retry ?? this.retry,
    removeFile: removeFile ?? this.removeFile,
    uploading: uploading ?? this.uploading,
    uploadFailed: uploadFailed ?? this.uploadFailed,
    uploaded: uploaded ?? this.uploaded,
    fileTooLarge: fileTooLarge ?? this.fileTooLarge,
    fileTypeRejected: fileTypeRejected ?? this.fileTypeRejected,
    tooManyFiles: tooManyFiles ?? this.tooManyFiles,
  );
}

/// Fills a string's `{name}` placeholders:
/// `thFormat(context.th.strings.page, {'page': 3})` → "Trang 3".
String thFormat(String template, Map<String, Object> values) => template.replaceAllMapped(
  RegExp(r'\{(\w+)\}'),
  (m) => values.containsKey(m[1]) ? '${values[m[1]]}' : m[0]!,
);
