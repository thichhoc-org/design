import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// [ThProgress] shapes.
enum ThProgressType {
  /// A bar with the value at its end.
  line,

  /// A ring with the value in the centre.
  circle,

  /// A 270° gauge, open at the bottom.
  dashboard,
}

/// [ThProgress] sizes: line height 4 · 8 · 12, circle diameter 40 · 80 · 120.
enum ThProgressSize {
  /// Thin line, 40 ring.
  sm,

  /// The default.
  md,

  /// Thick line, 120 ring.
  lg,
}

/// [ThProgress] fill colours. [success] and [danger] show a check / cross
/// instead of the value.
enum ThProgressStatus {
  /// Accent.
  normal,

  /// Done.
  success,

  /// Needs attention (nearly out of quota).
  warning,

  /// Failed.
  danger,
}

/// How far a task is — React's `Progress`. Spec: docs/components/progress.md.
///
/// [value] runs from 0 to [max] (100 by default — the same scale as the
/// web, not 0–1); null is **indeterminate**: a sliding bar / a turning arc,
/// still under reduced motion. [steps] splits a line into segments.
class ThProgress extends StatefulWidget {
  const ThProgress({
    this.value,
    this.max = 100,
    this.type = ThProgressType.line,
    this.size = ThProgressSize.md,
    this.status = ThProgressStatus.normal,
    this.steps,
    this.label,
    this.showValue = true,
    this.valueText,
    super.key,
  }) : assert(max > 0),
       assert(steps == null || steps > 0);

  /// 0…[max]; null = indeterminate.
  final double? value;
  final double max;
  final ThProgressType type;
  final ThProgressSize size;
  final ThProgressStatus status;

  /// Line only: that many segments, filled by `round(value / max × steps)`.
  final int? steps;

  /// Accessible name ("Tải tệp lên"); null = the theme's `strings.progress`.
  final String? label;

  /// Show the value text (or the status icon). Never when indeterminate.
  final bool showValue;

  /// Replaces "45%", on screen and for screen readers ("3/5 bài").
  final String? valueText;

  @override
  State<ThProgress> createState() => _ThProgressState();
}

class _ThProgressState extends State<ThProgress> with SingleTickerProviderStateMixin {
  late final _loop = AnimationController(vsync: this);

  bool get _indeterminate => widget.value == null;

  void _syncLoop() {
    final still = context.th.reduceMotion;
    if (!_indeterminate || still) {
      _loop
        ..stop()
        ..value = 0;
      return;
    }
    // The line sweeps in five slow durations, the arc turns in two and a
    // half: the same timings as @thichhoc-org/ui.
    final period = ThMotion.durationSlow * (widget.type == ThProgressType.line ? 5 : 2.5);
    if (_loop.duration != period || !_loop.isAnimating) {
      _loop
        ..duration = period
        ..repeat();
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncLoop();
  }

  @override
  void didUpdateWidget(ThProgress old) {
    super.didUpdateWidget(old);
    _syncLoop();
  }

  @override
  void dispose() {
    _loop.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final fill = switch (widget.status) {
      ThProgressStatus.normal => c.accent,
      ThProgressStatus.success => c.success,
      ThProgressStatus.warning => c.warning,
      ThProgressStatus.danger => c.danger,
    };
    final raw = widget.value;
    final fraction = raw == null ? null : (raw / widget.max).clamp(0.0, 1.0);
    final text = fraction == null ? null : widget.valueText ?? '${(fraction * 100).round()}%';
    final statusIcon = switch (widget.status) {
      ThProgressStatus.success => ThIcons.success,
      ThProgressStatus.danger => ThIcons.failed,
      _ => null,
    };
    final showValue = widget.showValue && fraction != null;

    Widget animated(Widget Function(double? f) build) {
      if (fraction == null) return build(null);
      return TweenAnimationBuilder<double>(
        tween: Tween(end: fraction),
        duration: th.duration(ThMotion.durationBase),
        curve: ThMotion.easeStandard,
        builder: (context, f, _) => build(f),
      );
    }

    final Widget visual;
    if (widget.type == ThProgressType.line) {
      final thickness = switch (widget.size) {
        ThProgressSize.sm => Sp.x1,
        ThProgressSize.md => Sp.x2,
        ThProgressSize.lg => Sp.x3,
      };
      final valueStyle = (widget.size == ThProgressSize.lg ? th.text.label : th.text.small).copyWith(
        color: c.inkSoft,
        fontFeatures: const [FontFeature.tabularFigures()],
      );
      final iconSize = widget.size == ThProgressSize.lg ? ThSize.icon : ThSize.iconSm;
      final steps = widget.steps;
      final bar = animated(
        (f) => steps != null && f != null
            ? Row(
                spacing: Sp.x1,
                children: [
                  for (var i = 0; i < steps; i++)
                    Expanded(
                      child: Container(
                        height: thickness,
                        decoration: BoxDecoration(
                          color: i < (f * steps).round() ? fill : c.rule,
                          borderRadius: BorderRadius.circular(ThRadius.pill),
                        ),
                      ),
                    ),
                ],
              )
            : SizedBox(
                height: thickness,
                child: AnimatedBuilder(
                  animation: _loop,
                  builder: (context, _) => CustomPaint(
                    painter: _LinePainter(
                      track: c.rule,
                      fill: fill,
                      fraction: f,
                      phase: th.reduceMotion ? null : _loop.value,
                    ),
                  ),
                ),
              ),
      );
      visual = Row(
        spacing: Sp.x3,
        children: [
          Expanded(child: bar),
          if (showValue)
            if (statusIcon != null && widget.valueText == null)
              Icon(statusIcon, size: iconSize, color: fill)
            else
              Text(text!, style: valueStyle),
        ],
      );
    } else {
      final diameter = switch (widget.size) {
        ThProgressSize.sm => Sp.x10,
        ThProgressSize.md => Sp.x10 * 2,
        ThProgressSize.lg => Sp.x10 * 3,
      };
      final (TextStyle style, double iconSize) = switch (widget.size) {
        ThProgressSize.sm => (th.text.caption.copyWith(color: c.ink), ThSize.iconSm),
        ThProgressSize.md => (th.text.label, ThSize.iconLg),
        ThProgressSize.lg => (th.text.title, Sp.x10),
      };
      final dashboard = widget.type == ThProgressType.dashboard;
      visual = SizedBox.square(
        dimension: diameter,
        child: animated(
          (f) => AnimatedBuilder(
            animation: _loop,
            builder: (context, child) => CustomPaint(
              painter: _ArcPainter(
                track: c.rule,
                fill: fill,
                fraction: f,
                phase: _loop.value,
                stroke: diameter / 10,
                sweep: dashboard ? math.pi * 1.5 : math.pi * 2,
              ),
              child: child,
            ),
            child: showValue
                ? Center(
                    child: statusIcon != null && widget.valueText == null
                        ? Icon(statusIcon, size: iconSize, color: fill)
                        : Text(text!, style: style.copyWith(fontFeatures: const [FontFeature.tabularFigures()])),
                  )
                : null,
          ),
        ),
      );
    }

    return Semantics(
      container: true,
      label: widget.label ?? th.strings.progress,
      value: text,
      child: ExcludeSemantics(child: visual),
    );
  }
}

/// The line: a pill track and a pill fill; indeterminate ([fraction] null),
/// a 40 % bar sliding across at [phase].
class _LinePainter extends CustomPainter {
  _LinePainter({required this.track, required this.fill, required this.fraction, required this.phase});

  final Color track;
  final Color fill;
  final double? fraction;

  /// Where the indeterminate bar is (0–1); null rests it at the start.
  final double? phase;

  /// The sliding bar's share of the track.
  static const _bar = .4;

  @override
  void paint(Canvas canvas, Size size) {
    final r = Radius.circular(size.height / 2);
    final whole = Offset.zero & size;
    canvas.drawRRect(RRect.fromRectAndRadius(whole, r), Paint()..color = track);
    final double from;
    final double to;
    if (fraction case final f?) {
      from = 0;
      to = f;
    } else {
      final start = phase == null ? 0.0 : -_bar + (1 + _bar) * ThMotion.easeStandard.transform(phase!);
      from = start.clamp(0.0, 1.0);
      to = (start + _bar).clamp(0.0, 1.0);
    }
    if (to <= from) return;
    canvas.save();
    canvas.clipRRect(RRect.fromRectAndRadius(whole, r));
    final rect = Rect.fromLTWH(size.width * from, 0, size.width * (to - from), size.height);
    canvas.drawRRect(RRect.fromRectAndRadius(rect, r), Paint()..color = fill);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_LinePainter old) =>
      old.track != track || old.fill != fill || old.fraction != fraction || old.phase != phase;
}

/// The ring or the gauge ([sweep] < a full turn: open at the bottom); with
/// [fraction] null, a quarter arc turning at [phase].
class _ArcPainter extends CustomPainter {
  _ArcPainter({
    required this.track,
    required this.fill,
    required this.fraction,
    required this.phase,
    required this.stroke,
    required this.sweep,
  });

  final Color track;
  final Color fill;
  final double? fraction;
  final double phase;
  final double stroke;
  final double sweep;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = (Offset.zero & size).deflate(stroke / 2);
    // A full ring starts at 12 o'clock; the gauge's gap is centred at 6.
    final start = sweep >= math.pi * 2 ? -math.pi / 2 : math.pi / 2 + (math.pi * 2 - sweep) / 2;
    Paint pen(Color color) => Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round
      ..color = color;
    canvas.drawArc(rect, start, sweep, false, pen(track));
    if (fraction case final f?) {
      if (f > 0) canvas.drawArc(rect, start, sweep * f, false, pen(fill));
    } else {
      canvas.drawArc(rect, start + math.pi * 2 * phase, sweep / 4, false, pen(fill));
    }
  }

  @override
  bool shouldRepaint(_ArcPainter old) =>
      old.track != track ||
      old.fill != fill ||
      old.fraction != fraction ||
      old.phase != phase ||
      old.stroke != stroke ||
      old.sweep != sweep;
}
