import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import 'nav_badge.dart';

/// One destination of a [ThBottomNav].
@immutable
class ThBottomNavItem {
  const ThBottomNavItem({
    required this.label,
    required this.icon,
    required this.onPressed,
    this.current = false,
    this.badge = 0,
    this.dot = false,
  });

  /// Short, one or two words: the caption under the icon.
  final String label;
  final IconData icon;

  /// null → disabled.
  final VoidCallback? onPressed;

  /// The screen being shown: selected for screen readers and drawn selected.
  final bool current;

  /// A count on the icon (`99+` above 99); 0 shows nothing.
  final int badge;

  /// A dot on the icon instead of a count: "something new".
  final bool dot;
}

/// The phone app's main destinations along the bottom of the screen: icons
/// on pills with captions. Put it last in a `Column` or in
/// `Scaffold.bottomNavigationBar`; it pads the bottom safe area itself.
/// [ThAppShell] draws its phone bar with it. Spec: docs/components/bottom-nav.md.
class ThBottomNav extends StatelessWidget {
  const ThBottomNav({required this.items, this.label, super.key});

  /// 3–5 destinations.
  final List<ThBottomNavItem> items;

  /// Name of the navigation for screen readers; null = the theme's
  /// `strings.mainNavigation`.
  final String? label;

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    final padding = MediaQuery.paddingOf(context);
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: label ?? context.th.strings.mainNavigation,
      child: Container(
        // the home indicator sits under the bar
        padding: EdgeInsets.only(bottom: padding.bottom, left: padding.left, right: padding.right),
        decoration: BoxDecoration(
          color: c.paperCard,
          border: Border(
            top: BorderSide(color: c.rule, width: Th.border),
          ),
        ),
        child: SizedBox(
          height: ThSize.bottomNavHeight,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [for (final item in items) Expanded(child: _BottomItem(item: item))],
          ),
        ),
      ),
    );
  }
}

class _BottomItem extends StatelessWidget {
  const _BottomItem({required this.item});

  final ThBottomNavItem item;

  /// The pill behind the icon.
  static const _pillWidth = Sp.x14;
  static const _pillHeight = Sp.x6 + Sp.x1;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Pressable(
      onPressed: item.onPressed,
      semantics: SemanticsProperties(
        button: true,
        selected: item.current,
        label: navItemLabel(th.strings, item.label, badge: item.badge, dot: item.dot),
      ),
      builder: (context, s) {
        final active = s.hovered || s.pressed;
        final fg = item.current ? c.accent : (active ? c.ink : c.inkSoft);
        return Opacity(
          opacity: s.enabled ? 1 : Th.disabledOpacity,
          child: FocusRing(
            visible: s.focused,
            radius: ThRadius.md,
            inside: true,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              spacing: Sp.x1,
              children: [
                AnimatedContainer(
                  duration: th.duration(ThMotion.durationFast),
                  width: _pillWidth,
                  height: _pillHeight,
                  decoration: BoxDecoration(
                    color: item.current ? c.accentSoft : (active ? c.paperShade : Th.transparent),
                    borderRadius: BorderRadius.circular(ThRadius.pill),
                  ),
                  child: Center(
                    child: NavIconWithBadge(
                      icon: Icon(item.icon, size: ThSize.icon, color: fg),
                      badge: item.badge,
                      dot: item.dot,
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: Sp.x1),
                  child: Text(
                    item.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: th.text.caption.copyWith(color: fg),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
