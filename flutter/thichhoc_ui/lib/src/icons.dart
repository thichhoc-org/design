import 'package:flutter/widgets.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

/// The glyphs the widgets draw themselves (lucide, the same set as the web).
/// Pass any [IconData] to `leading`, `icon`… — these are only the defaults.
abstract final class ThIcons {
  /// Checkbox tick, selected menu option.
  static const IconData check = LucideIcons.check;

  /// Indeterminate checkbox.
  static const IconData minus = LucideIcons.minus;

  /// Close a dialog, banner or sheet.
  static const IconData close = LucideIcons.x;

  /// Opens a select menu.
  static const IconData chevronDown = LucideIcons.chevronDown;

  /// A row that opens another screen.
  static const IconData chevronRight = LucideIcons.chevronRight;

  /// A link that leaves the app.
  static const IconData external = LucideIcons.externalLink;

  /// Info banner.
  static const IconData info = LucideIcons.info;

  /// Success banner and toast.
  static const IconData success = LucideIcons.circleCheck;

  /// Warning banner.
  static const IconData warning = LucideIcons.triangleAlert;

  /// Danger banner, toast and error state.
  static const IconData danger = LucideIcons.circleAlert;

  /// Default empty-state glyph.
  static const IconData empty = LucideIcons.inbox;

  /// Avatar without a name.
  static const IconData user = LucideIcons.user;

  // Layout (#25)

  /// PageHeader's back link.
  static const IconData back = LucideIcons.chevronLeft;

  /// Collapse AppShell's side nav to icons.
  static const IconData navCollapse = LucideIcons.panelLeftClose;

  /// Expand AppShell's side nav.
  static const IconData navExpand = LucideIcons.panelLeftOpen;

  /// Copy button of copyable text.
  static const IconData copy = LucideIcons.copy;

  // Data entry I (#31)

  /// Clear button of a text field.
  static const IconData clear = LucideIcons.circleX;

  /// PasswordField: show the password.
  static const IconData eye = LucideIcons.eye;

  /// PasswordField: hide the password.
  static const IconData eyeOff = LucideIcons.eyeOff;

  /// SearchField's leading glyph.
  static const IconData search = LucideIcons.search;

  /// NumberField's increment stepper.
  static const IconData plus = LucideIcons.plus;

  /// Rating star (outline; the fill is painted).
  static const IconData star = LucideIcons.star;

  // Navigation (#30)

  /// Breadcrumb's collapsed pages, "more" menus.
  static const IconData more = LucideIcons.ellipsis;

  /// Tabs' add button.
  static const IconData add = LucideIcons.plus;

  /// BackToTop.
  static const IconData backToTop = LucideIcons.arrowUp;

  /// Previous page, scroll a tab list back.
  static const IconData chevronLeft = LucideIcons.chevronLeft;
  // Feedback (#35)

  /// Popconfirm's question mark.
  static const IconData help = LucideIcons.circleHelp;

  /// A failed Progress (a cross in a circle).
  static const IconData failed = LucideIcons.circleX;

  // Table (#26)

  /// Sorted ascending.
  static const IconData sortAscending = LucideIcons.arrowUp;

  /// Sorted descending.
  static const IconData sortDescending = LucideIcons.arrowDown;

  /// Sortable, not sorted.
  static const IconData sortable = LucideIcons.arrowUpDown;

  /// A column's filter menu.
  static const IconData filter = LucideIcons.listFilter;

  // The table's search field reuses [search] (Data entry I).

  // Data display II (#34)

  /// A Statistic's delta going up.
  static const IconData increase = LucideIcons.arrowUp;

  /// A Statistic's delta going down. (No change reuses [minus].)
  static const IconData decrease = LucideIcons.arrowDown;

  // Overlays and media (#34). Carousel and the gallery viewer step with
  // [chevronLeft] / [chevronRight]; the viewer closes with [close].

  /// An Image that failed to load.
  static const IconData imageOff = LucideIcons.imageOff;

  /// The expand badge of an Image that opens the viewer.
  static const IconData expand = LucideIcons.maximize2;

  /// Image viewer: zoom in.
  static const IconData zoomIn = LucideIcons.zoomIn;

  /// Image viewer: zoom out.
  static const IconData zoomOut = LucideIcons.zoomOut;

  /// Image viewer: rotate left.
  static const IconData rotateLeft = LucideIcons.rotateCcw;

  /// Image viewer: rotate right.
  static const IconData rotateRight = LucideIcons.rotateCw;

  /// Image viewer: back to fit, unrotated.
  static const IconData resetView = LucideIcons.scan;

  /// Carousel: pause autoplay.
  static const IconData pause = LucideIcons.pause;

  /// Carousel: resume autoplay.
  static const IconData play = LucideIcons.play;

  /// Refresh an expired QRCode.
  static const IconData refresh = LucideIcons.refreshCw;
  // Data entry II (#36)

  /// Date fields and the calendar button.
  static const IconData calendar = LucideIcons.calendar;

  /// Time fields.
  static const IconData clock = LucideIcons.clock;

  /// Upload button.
  static const IconData upload = LucideIcons.upload;

  /// Upload drop zone.
  static const IconData cloudUpload = LucideIcons.cloudUpload;

  /// A file row of an Upload.
  static const IconData file = LucideIcons.file;

  /// Upload's camera button.
  static const IconData camera = LucideIcons.camera;

  /// The add tile of a picture-card Upload.
  static const IconData imagePlus = LucideIcons.imagePlus;

  /// Retry a failed upload.
  static const IconData retry = LucideIcons.rotateCw;

  /// Drag handle of a draggable tree row.
  static const IconData grip = LucideIcons.gripVertical;
}
