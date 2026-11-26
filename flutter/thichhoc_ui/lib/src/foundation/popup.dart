import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../theme.dart';
import '../tokens.g.dart';
import 'metrics.dart';

/// Which side of its trigger a popup opens on (Tooltip, Popover, Tour); it
/// flips to the opposite side when there is no room. `start` and `end`
/// follow the text direction.
enum ThPopupSide {
  /// Above the trigger.
  top,

  /// Below the trigger.
  bottom,

  /// Before the trigger (left in left-to-right text).
  start,

  /// After the trigger (right in left-to-right text).
  end,
}

/// The values every anchored popup shares (Popconfirm, Popover, Tour).
abstract final class ThPopup {
  /// The widest a popup card grows: 80 units.
  static const maxWidth = Sp.x10 * 8;

  /// Space between the trigger and the popup.
  static const gap = Sp.x2;
}

/// [context]'s box in the coordinates of [ancestor] (the navigator's overlay
/// when null): the anchor a popup is placed against.
Rect thAnchorRect(BuildContext context, {RenderObject? ancestor}) {
  final box = context.findRenderObject()! as RenderBox;
  final to = ancestor ?? Navigator.of(context).overlay!.context.findRenderObject();
  return MatrixUtils.transformRect(box.getTransformTo(to), Offset.zero & box.size);
}

/// Where a popup of size [child] goes next to [anchor] inside [area], kept a
/// gutter (plus the [safe] insets) from the edges: on [side], or on the
/// opposite side when [side] has no room and the other has.
Offset thPlacePopup({
  required Rect anchor,
  required Size child,
  required Size area,
  required ThPopupSide side,
  EdgeInsets safe = EdgeInsets.zero,
  TextDirection direction = TextDirection.ltr,
  double gap = ThPopup.gap,
}) {
  final minX = safe.left + ThSpace.gutter;
  final maxX = area.width - safe.right - ThSpace.gutter - child.width;
  final minY = safe.top + ThSpace.gutter;
  final maxY = area.height - safe.bottom - ThSpace.gutter - child.height;
  double clampX(double x) => x.clamp(minX, maxX < minX ? minX : maxX);
  double clampY(double y) => y.clamp(minY, maxY < minY ? minY : maxY);

  if (side == ThPopupSide.top || side == ThPopupSide.bottom) {
    final x = clampX(anchor.center.dx - child.width / 2);
    final above = anchor.top - gap - child.height;
    final below = anchor.bottom + gap;
    final fitsAbove = above >= minY;
    final fitsBelow = below <= maxY;
    final up = side == ThPopupSide.top ? (fitsAbove || !fitsBelow) : (!fitsBelow && fitsAbove);
    return Offset(x, up ? above : below);
  }
  final y = clampY(anchor.center.dy - child.height / 2);
  final left = anchor.left - gap - child.width;
  final right = anchor.right + gap;
  final fitsLeft = left >= minX;
  final fitsRight = right <= maxX;
  final wantsLeft = (side == ThPopupSide.start) == (direction == TextDirection.ltr);
  final goLeft = wantsLeft ? (fitsLeft || !fitsRight) : (!fitsRight && fitsLeft);
  return Offset(goLeft ? left : right, y);
}

/// Lays one popup out next to [anchor] with [thPlacePopup], at most
/// [maxWidth] wide and never wider than the screen minus its gutters.
class ThPopupLayout extends SingleChildLayoutDelegate {
  ThPopupLayout({
    required this.anchor,
    required this.side,
    this.safe = EdgeInsets.zero,
    this.direction = TextDirection.ltr,
    this.maxWidth = ThPopup.maxWidth,
  });

  final Rect anchor;
  final ThPopupSide side;
  final EdgeInsets safe;
  final TextDirection direction;
  final double maxWidth;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) {
    final room = constraints.biggest.width - 2 * ThSpace.gutter - safe.horizontal;
    final height = constraints.biggest.height - 2 * ThSpace.gutter - safe.vertical;
    return BoxConstraints(maxWidth: room.clamp(0, maxWidth), maxHeight: height < 0 ? 0 : height);
  }

  @override
  Offset getPositionForChild(Size size, Size childSize) =>
      thPlacePopup(anchor: anchor, child: childSize, area: size, side: side, safe: safe, direction: direction);

  @override
  bool shouldRelayout(ThPopupLayout old) =>
      old.anchor != anchor ||
      old.side != side ||
      old.safe != safe ||
      old.direction != direction ||
      old.maxWidth != maxWidth;
}

/// The card every anchored popup draws: paper-card, a rule border, elevation
/// 2 (light only), radius lg, 4 units of padding.
class ThPopupSurface extends StatelessWidget {
  const ThPopupSurface({required this.child, this.padding = const EdgeInsets.all(Sp.x4), super.key});

  final Widget child;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: c.paperCard,
        borderRadius: BorderRadius.circular(ThRadius.lg),
        border: Border.all(color: c.rule, width: Th.border),
        boxShadow: thShadow(2, dark: th.isDark),
      ),
      child: child,
    );
  }
}

/// Opens [builder]'s popup as a route anchored to [context]'s box: a
/// transparent barrier that closes it on a tap outside (and Esc), fading and
/// scaling in from 95 %. [wrap] may add layers around the placed popup, given
/// the anchor in the overlay's coordinates (the hover popover's pointer
/// regions).
Future<T?> showThPopup<T>(
  BuildContext context, {
  required ThPopupSide side,
  required WidgetBuilder builder,
  double maxWidth = ThPopup.maxWidth,
  bool barrierDismissible = true,
  Widget Function(BuildContext context, Rect anchor, Widget placed)? wrap,
}) {
  final th = context.th;
  final anchor = thAnchorRect(context);
  final direction = Directionality.maybeOf(context) ?? TextDirection.ltr;
  return showGeneralDialog<T>(
    context: context,
    barrierDismissible: barrierDismissible,
    barrierLabel: th.strings.close,
    barrierColor: Th.transparent,
    transitionDuration: th.duration(ThMotion.durationFast),
    pageBuilder: (context, _, _) {
      final placed = CustomSingleChildLayout(
        delegate: ThPopupLayout(
          anchor: anchor,
          side: side,
          safe: MediaQuery.paddingOf(context),
          direction: direction,
          maxWidth: maxWidth,
        ),
        child: m.Material(type: m.MaterialType.transparency, child: builder(context)),
      );
      return wrap == null ? placed : wrap(context, anchor, placed);
    },
    transitionBuilder: (context, animation, _, child) {
      final a = CurvedAnimation(parent: animation, curve: ThMotion.easeEnter, reverseCurve: ThMotion.easeExit);
      return FadeTransition(
        opacity: a,
        child: ScaleTransition(scale: Tween(begin: .95, end: 1.0).animate(a), child: child),
      );
    },
  );
}
