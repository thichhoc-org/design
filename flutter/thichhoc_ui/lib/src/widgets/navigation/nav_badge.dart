import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../strings.dart';
import '../../theme.dart';
import '../../tokens.g.dart';

// The count bubble and the dot of navigation items (NavMenu, BottomNav,
// AppShell). Not exported: the items take `badge` / `dot`.

/// The bubble's text: the count, `99+` above 99.
String navBadgeText(int count) => count > 99 ? '99+' : '$count';

/// The item's accessible name: its label, then the badge ("Lớp học, 3 mới").
String navItemLabel(ThStrings s, String label, {int badge = 0, bool dot = false}) {
  if (badge > 0) return '$label, ${thFormat(s.badgeCount, {'count': navBadgeText(badge)})}';
  if (dot) return '$label, ${s.badgeDot}';
  return label;
}

/// A `danger` bubble with `on-accent` caption digits ([badge] > 0), or an 8
/// dot ([dot]); nothing otherwise. Hidden from screen readers: the item's
/// label carries it ([navItemLabel]).
class NavBadge extends StatelessWidget {
  const NavBadge({this.badge = 0, this.dot = false, super.key});

  final int badge;
  final bool dot;

  /// Diameter of the dot.
  static const dotSize = Sp.x2;

  bool get visible => badge > 0 || dot;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    if (badge > 0) {
      return ExcludeSemantics(
        child: Container(
          height: ThSize.icon,
          constraints: const BoxConstraints(minWidth: ThSize.icon),
          padding: const EdgeInsets.symmetric(horizontal: Sp.x1 + Sp.x1 / 2),
          alignment: Alignment.center,
          decoration: BoxDecoration(color: c.danger, borderRadius: BorderRadius.circular(ThRadius.pill)),
          child: Text(navBadgeText(badge), maxLines: 1, style: th.text.caption.copyWith(color: c.onAccent, height: 1)),
        ),
      );
    }
    if (dot) {
      return ExcludeSemantics(
        child: Container(
          width: dotSize,
          height: dotSize,
          decoration: BoxDecoration(color: c.danger, shape: BoxShape.circle),
        ),
      );
    }
    return const SizedBox.shrink();
  }
}

/// [icon] with the badge on its top-end corner.
class NavIconWithBadge extends StatelessWidget {
  const NavIconWithBadge({required this.icon, this.badge = 0, this.dot = false, super.key});

  final Widget icon;
  final int badge;
  final bool dot;

  @override
  Widget build(BuildContext context) {
    if (badge <= 0 && !dot) return icon;
    return Stack(
      clipBehavior: Clip.none,
      children: [
        icon,
        PositionedDirectional(
          top: badge > 0 ? -Sp.x2 : -Sp.x1 / 2,
          start: badge > 0 ? ThSize.icon / 2 + Sp.x1 / 2 : ThSize.icon - Sp.x1,
          child: NavBadge(badge: badge, dot: dot),
        ),
      ],
    );
  }
}
