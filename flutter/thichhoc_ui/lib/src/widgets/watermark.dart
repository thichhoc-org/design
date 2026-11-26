import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../theme.dart';
import '../tokens.g.dart';

/// Tile angle: diagonal enough to read as a mark, flat enough to read at all
/// (the same −30° as @thichhoc-org/ui).
const double _angle = -30 * math.pi / 180;

/// Repeats a short text diagonally over [child]: "Bản xem thử" on exam
/// previews and drafts. The mark ignores pointers and is excluded from
/// semantics; screen readers hear [text] once, before the content.
class ThWatermark extends StatelessWidget {
  const ThWatermark({required this.child, this.text, super.key});

  final Widget child;

  /// Defaults to the theme's `strings.preview` ("Bản xem thử").
  final String? text;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final label = text ?? th.strings.preview;
    final style = ThText.h3.style(color: th.colors.rule);
    return Semantics(
      label: label,
      container: true,
      child: Stack(
        // The mark covers exactly what the child covers.
        fit: StackFit.passthrough,
        children: [
          child,
          Positioned.fill(
            child: IgnorePointer(
              child: ExcludeSemantics(
                child: ClipRect(
                  child: CustomPaint(
                    painter: _Tiles(label: label, style: style, direction: Directionality.of(context)),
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

class _Tiles extends CustomPainter {
  _Tiles({required this.label, required this.style, required this.direction});

  final String label;
  final TextStyle style;
  final TextDirection direction;

  @override
  void paint(Canvas canvas, Size size) {
    final text = TextPainter(
      text: TextSpan(text: label, style: style),
      textDirection: direction,
    )..layout();
    // One line of text plus as much again of air, both ways.
    final size0 = style.fontSize ?? ThText.h3.size;
    final w = text.width + size0 * 4;
    final h = text.height * 4;
    // Rotate about the centre and tile far enough to cover the corners.
    final reach = math.sqrt(size.width * size.width + size.height * size.height);
    canvas
      ..save()
      ..translate(size.width / 2, size.height / 2)
      ..rotate(_angle);
    for (var y = -reach / 2; y < reach / 2; y += h) {
      for (var x = -reach / 2; x < reach / 2; x += w) {
        text.paint(canvas, Offset(x + (w - text.width) / 2, y + (h - text.height) / 2));
      }
    }
    canvas.restore();
    text.dispose();
  }

  @override
  bool shouldRepaint(_Tiles old) => old.label != label || old.style != style || old.direction != direction;
}
