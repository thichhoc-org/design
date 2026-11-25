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

  /// The table's search field.
  static const IconData search = LucideIcons.search;
}
