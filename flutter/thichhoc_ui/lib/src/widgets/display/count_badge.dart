import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../strings.dart';
import '../../theme.dart';
import '../../tokens.g.dart';

/// [ThCountBadge] colours (solid, as Badge's solid emphasis).
enum ThCountBadgeTone {
  /// `danger` / `on-accent`: unread, needs attention. The default.
  danger,

  /// `accent` / `on-accent`.
  accent,

  /// `ink` / `paper`: a plain count.
  neutral,
}

/// Where a [ThCountBadge] sits on its anchor.
enum ThCountBadgeOverlap {
  /// Centred on the anchor's top-end corner. The default.
  rect,

  /// Pulled in by 14.6 % of the anchor's size, onto a round anchor's outline
  /// (avatars).
  circle,
}

/// A number or a dot pinned to the corner of an icon, an avatar or a button —
/// React's `CountBadge`. Spec: docs/components/count-badge.md.
///
/// Hidden when [count] is 0 (unless [showZero]) or null (unless [dot]).
/// Above [max] it shows `{max}+`. Without a [child] it sits inline.
class ThCountBadge extends StatelessWidget {
  const ThCountBadge({
    this.count,
    this.max = 99,
    this.dot = false,
    this.showZero = false,
    this.tone = ThCountBadgeTone.danger,
    this.overlap = ThCountBadgeOverlap.rect,
    this.label,
    this.child,
    super.key,
  });

  final int? count;

  /// Above it the pill shows `{max}+`.
  final int max;

  /// A dot instead of the number.
  final bool dot;

  /// Keep a `0` pill.
  final bool showZero;
  final ThCountBadgeTone tone;
  final ThCountBadgeOverlap overlap;

  /// What a screen reader hears ("3 tin nhắn chưa đọc"); defaults to the
  /// theme's `badgeCount` / `badgeDot`.
  final String? label;

  /// The anchor.
  final Widget? child;

  /// Diameter of the dot: 2.5 units.
  static const dotSize = Sp.x2 + Sp.x1 / 2;

  /// The pill's text for [count] and [max].
  static String text(int count, {int max = 99}) => count > max ? '$max+' : '$count';

  bool get _visible {
    final n = count;
    if (n != null && (n > 0 || (n == 0 && showZero))) return true;
    return dot;
  }

  bool get _showsNumber {
    final n = count;
    return n != null && (n > 0 || (n == 0 && showZero));
  }

  @override
  Widget build(BuildContext context) {
    final anchor = child;
    if (!_visible) return anchor ?? const SizedBox.shrink();
    final th = context.th;
    final c = th.colors;
    final (Color bg, Color fg) = switch (tone) {
      ThCountBadgeTone.danger => (c.danger, c.onAccent),
      ThCountBadgeTone.accent => (c.accent, c.onAccent),
      ThCountBadgeTone.neutral => (c.ink, c.paper),
    };
    final number = _showsNumber;
    final shown = number ? text(count!, max: max) : null;
    final spoken = label ?? (number ? thFormat(th.strings.badgeCount, {'count': shown!}) : th.strings.badgeDot);

    // The 2-wide paper ring keeps the indicator off the anchor in both schemes.
    final indicator = Container(
      padding: const EdgeInsets.all(Th.borderStrong),
      decoration: BoxDecoration(color: c.paper, borderRadius: BorderRadius.circular(ThRadius.pill)),
      child: number
          ? Container(
              height: ThSize.icon,
              constraints: const BoxConstraints(minWidth: ThSize.icon),
              padding: const EdgeInsets.symmetric(horizontal: Sp.x1 + Sp.x1 / 2),
              alignment: Alignment.center,
              decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(ThRadius.pill)),
              child: Text(
                shown!,
                maxLines: 1,
                textScaler: TextScaler.noScaling,
                style: th.text.caption.copyWith(
                  color: fg,
                  height: 1,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            )
          : Container(
              width: dotSize,
              height: dotSize,
              decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
            ),
    );

    if (anchor == null) {
      return Semantics(
        label: spoken,
        child: ExcludeSemantics(child: indicator),
      );
    }
    // 1 - 2 × 0.146: the point on a circle's outline at 45°.
    const inset = 0.708;
    final at = overlap == ThCountBadgeOverlap.rect
        ? AlignmentDirectional.topEnd
        : const AlignmentDirectional(inset, -inset);
    return MergeSemantics(
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          anchor,
          Positioned.fill(
            child: Align(
              alignment: at,
              // A zero-size box on the corner, the indicator centred on it.
              child: SizedBox.shrink(
                child: OverflowBox(
                  maxWidth: double.infinity,
                  maxHeight: double.infinity,
                  child: Semantics(
                    label: spoken,
                    child: ExcludeSemantics(child: indicator),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
