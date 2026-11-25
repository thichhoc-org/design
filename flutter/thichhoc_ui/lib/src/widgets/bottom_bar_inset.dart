import 'package:flutter/widgets.dart';

import '../tokens.g.dart';
import 'layout/app_shell.dart';

/// Tells floating overlays (toasts) that a bar of [height] is fixed to the
/// bottom of the screen below this point, so they stay clear of it.
///
/// `ThAppShell` with `nav` is recognised on its own (its bottom bar shows
/// below `lg`); wrap a screen in this for any other bottom bar, or pass 0
/// to opt out.
class ThBottomBarInset extends InheritedWidget {
  const ThBottomBarInset({required this.height, required super.child, super.key});

  /// Height of the bar, without the bottom safe area (the bar pads that
  /// itself), e.g. [ThSize.bottomNavHeight].
  final double height;

  /// The room a floating overlay opened from [context] leaves at the bottom
  /// for a bottom bar: the nearest [ThBottomBarInset]'s height, else
  /// [ThSize.bottomNavHeight] inside a `ThAppShell` with navigation below
  /// `lg`, else 0. Does not register a dependency (read once, on show).
  static double of(BuildContext context) {
    final inset = context.getInheritedWidgetOfExactType<ThBottomBarInset>();
    if (inset != null) return inset.height;
    final shell = context.findAncestorWidgetOfExactType<ThAppShell>();
    final width = MediaQuery.maybeSizeOf(context)?.width ?? double.infinity;
    if (shell != null && shell.nav.isNotEmpty && width < ThBreakpoint.lg) return ThSize.bottomNavHeight;
    return 0;
  }

  @override
  bool updateShouldNotify(ThBottomBarInset old) => old.height != height;
}
