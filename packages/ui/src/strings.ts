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
  },
};
