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
/// text it sits in) unless [color] is given. Under reduced motion it rests
/// as a still arc.
class ThSpinner extends StatefulWidget {
  const ThSpinner({this.size = ThSpinnerSize.md, this.color, this.label = localized, super.key});

  /// The default [label]: the theme's `strings.loading` ("Đang tải").
  static const localized = '\u0000th.loading';

  final ThSpinnerSize size;
  final Color? color;

  /// What is loading, read by screen readers. Pass null when the spinner sits
  /// inside a control that already announces its busy state (a loading
  /// [ThButton]): it is then decorative.
  final String? label;

  @override
  State<ThSpinner> createState() => _ThSpinnerState();
}

class _ThSpinnerState extends State<ThSpinner> with SingleTickerProviderStateMixin {
  // One turn per two and a half slow durations, the same as @thichhoc/ui.
  late final _turn = AnimationController(vsync: this, duration: ThMotion.durationSlow * 2.5);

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
    final label = widget.label == ThSpinner.localized ? context.th.strings.loading : widget.label;
    if (label == null) return ExcludeSemantics(child: ring);
    return Semantics(label: label, liveRegion: true, child: ring);
  }
}

/// The left and top quarters of a ring in [color]; the other half is empty
/// (the CSS ring: `border-current border-r-transparent border-b-transparent`).
class _RingPainter extends CustomPainter {
  _RingPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    const w = Th.borderStrong;
    final rect = (Offset.zero & size).deflate(w / 2);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = w
      ..color = color;
    // From the lower-left diagonal, over the top, to the upper-right one.
    canvas.drawArc(rect, math.pi * .75, math.pi, false, paint);
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.color != color;
}
