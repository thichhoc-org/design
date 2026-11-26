import 'dart:async';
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
///
/// [ThSpinner.overlay] covers a container while it loads: the [child] stays
/// laid out under a paper veil with a spinner in the centre, and ignores
/// input. [delay] shows the spinner only if it is still needed after that
/// long — pass [ThMotion.durationSlow] so a fast load never flashes.
class ThSpinner extends StatefulWidget {
  const ThSpinner({
    this.size = ThSpinnerSize.md,
    this.color,
    this.label = localized,
    this.delay = Duration.zero,
    super.key,
  }) : child = null,
       spinning = true;

  /// Overlay mode: [child] under a veil and a spinner while [spinning].
  const ThSpinner.overlay({
    required Widget this.child,
    this.spinning = true,
    this.delay = Duration.zero,
    this.label = localized,
    super.key,
  }) : size = ThSpinnerSize.md,
       color = null;

  /// The default [label]: the theme's `strings.loading` ("Đang tải").
  static const localized = '\u0000th.loading';

  final ThSpinnerSize size;
  final Color? color;

  /// What is loading, read by screen readers. Pass null when the spinner sits
  /// inside a control that already announces its busy state (a loading
  /// [ThButton]): it is then decorative.
  final String? label;

  /// Show the ring only after this long (and, in overlay mode, only if
  /// still [spinning] by then).
  final Duration delay;

  /// Overlay mode: the content being loaded.
  final Widget? child;

  /// Overlay mode: cover [child]. Always true for a plain spinner.
  final bool spinning;

  @override
  State<ThSpinner> createState() => _ThSpinnerState();
}

class _ThSpinnerState extends State<ThSpinner> with SingleTickerProviderStateMixin {
  // One turn per two and a half slow durations, the same as @thichhoc-org/ui.
  late final _turn = AnimationController(vsync: this, duration: ThMotion.durationSlow * 2.5);
  Timer? _delay;
  late bool _shown = widget.delay <= Duration.zero;

  @override
  void initState() {
    super.initState();
    _arm();
  }

  /// Starts the delay when the spinner is needed but not yet shown.
  void _arm() {
    _delay?.cancel();
    if (!widget.spinning) {
      _shown = widget.delay <= Duration.zero;
      return;
    }
    if (_shown) return;
    _delay = Timer(widget.delay, () {
      if (!mounted) return;
      setState(() => _shown = true);
      _syncMotion();
    });
  }

  bool get _visible => widget.spinning && _shown;

  void _syncMotion() {
    if (context.th.reduceMotion || !_visible) {
      _turn.stop();
    } else if (!_turn.isAnimating) {
      _turn.repeat();
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncMotion();
  }

  @override
  void didUpdateWidget(ThSpinner old) {
    super.didUpdateWidget(old);
    if (old.spinning != widget.spinning) {
      if (!widget.spinning) _shown = false;
      _arm();
    }
    _syncMotion();
  }

  @override
  void dispose() {
    _delay?.cancel();
    _turn.dispose();
    super.dispose();
  }

  Widget _ring(BuildContext context, {required Color color, required ThSpinnerSize size, required String? label}) {
    final dimension = size == ThSpinnerSize.sm ? ThSize.iconSm : ThSize.icon;
    final ring = SizedBox.square(
      dimension: dimension,
      child: RotationTransition(
        turns: _turn,
        child: CustomPaint(painter: _RingPainter(color)),
      ),
    );
    if (label == null) return ExcludeSemantics(child: ring);
    return Semantics(label: label, liveRegion: true, child: ring);
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final label = widget.label == ThSpinner.localized ? th.strings.loading : widget.label;
    final content = widget.child;
    if (content == null) {
      final dimension = widget.size == ThSpinnerSize.sm ? ThSize.iconSm : ThSize.icon;
      if (!_shown) return SizedBox.square(dimension: dimension);
      final color = widget.color ?? IconTheme.of(context).color ?? th.colors.accent;
      return _ring(context, color: color, size: widget.size, label: label);
    }
    final spinning = widget.spinning;
    return Stack(
      children: [
        // Busy content: laid out, untouchable and out of the focus order.
        AbsorbPointer(
          absorbing: spinning,
          child: ExcludeFocus(excluding: spinning, child: content),
        ),
        if (_visible)
          Positioned.fill(
            child: ColoredBox(
              color: th.colors.paper.withValues(alpha: Th.veilOpacity),
              child: Center(child: _ring(context, color: th.colors.accent, size: ThSpinnerSize.md, label: label)),
            ),
          ),
      ],
    );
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
