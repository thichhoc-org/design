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
  );
}
