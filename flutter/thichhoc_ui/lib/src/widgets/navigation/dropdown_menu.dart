import 'package:flutter/widgets.dart';

import 'menu_host.dart';

/// An entry of a [ThDropdownMenu]: [ThDropdownMenuItem],
/// [ThDropdownMenuGroup] or [ThDropdownMenuDivider].
sealed class ThDropdownMenuEntry {
  const ThDropdownMenuEntry();
}

/// A command of a [ThDropdownMenu].
@immutable
class ThDropdownMenuItem extends ThDropdownMenuEntry {
  const ThDropdownMenuItem({
    required this.label,
    required this.onPressed,
    this.icon,
    this.shortcut,
    this.danger = false,
    this.checked,
  });

  final String label;

  /// null → disabled (shown at 45 %, cannot be picked). The menu closes
  /// before it is called.
  final VoidCallback? onPressed;
  final IconData? icon;

  /// Key hint shown at the end, e.g. "⌘D".
  final String? shortcut;

  /// A destructive command: danger text and icon.
  final bool danger;

  /// Non-null makes it a checkable item (a tick at the end when true).
  final bool? checked;
}

/// A caption heading over a few items.
@immutable
class ThDropdownMenuGroup extends ThDropdownMenuEntry {
  const ThDropdownMenuGroup({required this.label, required this.items});

  final String label;
  final List<ThDropdownMenuItem> items;
}

/// A hairline between sets of items.
class ThDropdownMenuDivider extends ThDropdownMenuEntry {
  const ThDropdownMenuDivider();
}

/// What opens a [ThDropdownMenu].
enum ThDropdownOpenOn {
  /// The trigger's own press (it calls `menu.toggle`). The default.
  click,

  /// Pointer hover over the trigger, as well as its press.
  hover,

  /// A secondary click or a long press, at the pointer.
  context,
}

/// Which side of the trigger the menu opens on; it flips when there is no
/// room.
enum ThDropdownSide {
  /// Under the trigger. The default.
  bottom,

  /// Above the trigger.
  top,
}

/// How the menu lines up with the trigger.
enum ThDropdownAlign {
  /// Start edges together. The default.
  start,

  /// End edges together.
  end,
}

/// Opens and closes a [ThDropdownMenu]; passed to its `builder`.
abstract interface class ThDropdownMenuController {
  /// Whether the menu is showing.
  bool get isOpen;

  /// Shows the menu and moves focus to its first item.
  void open();

  /// Hides the menu and returns focus to where it was.
  void close();

  /// [open] or [close].
  void toggle();
}

/// A short list of commands that opens from a trigger: a "⋯" button, a
/// split button's arrow, a long press. [builder] returns the trigger and calls
/// `menu.toggle` from its `onPressed`:
///
/// ```dart
/// ThDropdownMenu(
///   items: [ThDropdownMenuItem(label: 'Đổi tên', onPressed: rename)],
///   builder: (context, menu) => ThIconButton(icon: ThIcons.more, label: 'Thêm', onPressed: menu.toggle),
/// )
/// ```
///
/// Focus moves to the first item on open; ↑↓ move, Enter / Space activate,
/// Esc or a tap outside closes and focus returns to the trigger.
/// Spec: docs/components/dropdown-menu.md.
class ThDropdownMenu extends StatelessWidget {
  const ThDropdownMenu({
    required this.items,
    required this.builder,
    this.openOn = ThDropdownOpenOn.click,
    this.side = ThDropdownSide.bottom,
    this.align = ThDropdownAlign.start,
    this.label,
    super.key,
  });

  final List<ThDropdownMenuEntry> items;

  /// Builds the trigger.
  final Widget Function(BuildContext context, ThDropdownMenuController menu) builder;
  final ThDropdownOpenOn openOn;
  final ThDropdownSide side;
  final ThDropdownAlign align;

  /// Name of the menu for screen readers.
  final String? label;

  @override
  Widget build(BuildContext context) => MenuHost(
    entries: items,
    builder: builder,
    openOn: openOn,
    placement: switch (side) {
      ThDropdownSide.bottom => MenuPlacement.bottom,
      ThDropdownSide.top => MenuPlacement.top,
    },
    alignEnd: align == ThDropdownAlign.end,
    label: label,
  );
}
