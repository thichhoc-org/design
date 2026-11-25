import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// [ThSpinner] sizes: sm = [ThSize.iconSm] (16), md = [ThSize.icon] (20).
enum ThSpinnerSize {
  /// Inline with small text, inside sm buttons.
  sm,

  /// Default, inside md/lg buttons.
  md,
}

/// An indeterminate progress ring.
///
/// Uses the ambient icon colour ("currentColor": the colour of the button or
/// text it sits in) unless [color] is given. Under reduced motion it stands
/// still. Announced as [semanticLabel] when given; otherwise decorative
/// (a loading button already says so).
class ThSpinner extends StatefulWidget {
  const ThSpinner({this.size = ThSpinnerSize.md, this.color, this.semanticLabel, super.key});

  final ThSpinnerSize size;
  final Color? color;
  final String? semanticLabel;

  @override
  State<ThSpinner> createState() => _ThSpinnerState();
}

class _ThSpinnerState extends State<ThSpinner> with SingleTickerProviderStateMixin {
  // One turn: three slow durations (~1 s), so the ring reads as calm, not busy.
  late final _turn = AnimationController(vsync: this, duration: ThMotion.durationSlow * 3);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (context.th.reduceMotion) {
      _turn.stop();
    } else if (!_turn.isAnimating) {
      _turn.repeat();
    }
  }

  @override
  void dispose() {
    _turn.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? IconTheme.of(context).color ?? context.th.colors.accent;
    final dimension = widget.size == ThSpinnerSize.sm ? ThSize.iconSm : ThSize.icon;
    final ring = SizedBox.square(
      dimension: dimension,
      child: RotationTransition(
        turns: _turn,
        child: CustomPaint(painter: _RingPainter(color)),
      ),
    );
    final label = widget.semanticLabel;
    if (label == null) return ExcludeSemantics(child: ring);
    return Semantics(label: label, liveRegion: true, child: ring);
  }
}

/// A faint full ring and a strong quarter-plus arc.
class _RingPainter extends CustomPainter {
  _RingPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    const w = Th.borderStrong;
    final rect = (Offset.zero & size).deflate(w / 2 + Th.border);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = w;
    canvas
      ..drawArc(rect, 0, 2 * math.pi, false, paint..color = color.withValues(alpha: .25))
      ..drawArc(rect, -math.pi / 2, math.pi * .6, false, paint..color = color);
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.color != color;
}
