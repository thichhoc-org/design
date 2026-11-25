import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../theme.dart';

/// Where the [ThDivider.label] sits on the line.
enum ThDividerLabelAlign {
  /// Near the start edge.
  start,

  /// Centred (default).
  center,

  /// Near the end edge.
  end,
}

/// A hairline in `rule` between groups of content. Horizontal by default
/// (with [Sp.x4] above and below); `vertical` separates items in a row and
/// takes the row's height. [dashed] for a softer break or a cut line;
/// [label] puts text on a horizontal line ("hoặc").
class ThDivider extends StatelessWidget {
  const ThDivider({
    this.axis = Axis.horizontal,
    this.dashed = false,
    this.label,
    this.labelAlign = ThDividerLabelAlign.center,
    super.key,
  });

  /// [Axis.vertical] is React's `orientation="vertical"`.
  final Axis axis;
  final bool dashed;

  /// Text on the line. Horizontal only.
  final String? label;
  final ThDividerLabelAlign labelAlign;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final color = th.colors.rule;
    Widget line(Axis a) => CustomPaint(
      painter: _Line(color: color, axis: a, dashed: dashed),
      size: a == Axis.horizontal ? const Size(double.infinity, Th.border) : const Size(Th.border, double.infinity),
    );
    if (axis == Axis.vertical) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: Sp.x2),
        child: SizedBox(width: Th.border, child: line(Axis.vertical)),
      );
    }
    final text = label;
    if (text == null) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: Sp.x4),
        child: SizedBox(height: Th.border, width: double.infinity, child: line(Axis.horizontal)),
      );
    }
    Widget side(bool short) => short
        ? SizedBox(width: Sp.x4, height: Th.border, child: line(Axis.horizontal))
        : Expanded(
            child: SizedBox(height: Th.border, child: line(Axis.horizontal)),
          );
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: Sp.x4),
      child: Row(
        spacing: Sp.x3,
        children: [
          side(labelAlign == ThDividerLabelAlign.start),
          Flexible(
            flex: 0,
            child: Text(
              text,
              style: th.text.small.copyWith(color: th.colors.inkFaint),
              textAlign: TextAlign.center,
            ),
          ),
          side(labelAlign == ThDividerLabelAlign.end),
        ],
      ),
    );
  }
}

class _Line extends CustomPainter {
  _Line({required this.color, required this.axis, required this.dashed});

  final Color color;
  final Axis axis;
  final bool dashed;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = Th.border;
    final horizontal = axis == Axis.horizontal;
    final length = horizontal ? size.width : size.height;
    final mid = (horizontal ? size.height : size.width) / 2;
    Offset at(double d) => horizontal ? Offset(d, mid) : Offset(mid, d);
    if (!dashed) {
      canvas.drawLine(at(0), at(length), paint);
      return;
    }
    // Dashes of one space unit with gaps of the same, as CSS draws a 1 px
    // dashed border at roughly this rhythm.
    for (var d = 0.0; d < length; d += Sp.x1 * 2) {
      canvas.drawLine(at(d), at((d + Sp.x1).clamp(0, length)), paint);
    }
  }

  @override
  bool shouldRepaint(_Line old) => old.color != color || old.axis != axis || old.dashed != dashed;
}
