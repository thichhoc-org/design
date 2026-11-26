import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// When a [ThSlider] shows the value bubble over its thumb. React
/// `showValue`.
enum ThSliderValue {
  /// While dragging or keyboard-focused. The default.
  auto,

  /// Always.
  always,

  /// Never (the header still shows the value).
  never,
}

/// A tick on a [ThSlider]'s track, with an optional label written under it.
@immutable
class ThSliderMark {
  const ThSliderMark(this.value, {this.label});

  final double value;
  final String? label;
}

/// Pick a number — or, with [ThSlider.range], a range — by dragging along a
/// track. Keyboard: arrows step, Page Up / Page Down take [largeStep],
/// Home / End go to the bounds. Each thumb is drawn at 20 with a 44 hit area
/// and is its own adjustable semantics node. Spec: docs/components/slider.md.
class ThSlider extends StatefulWidget {
  /// One thumb.
  const ThSlider({
    required this.label,
    required double this.value,
    required this.onChanged,
    this.onChangeEnd,
    this.min = 0,
    this.max = 100,
    this.step = 1,
    this.largeStep,
    this.marks = const [],
    this.showValue = ThSliderValue.auto,
    this.format,
    this.axis = Axis.horizontal,
    this.length = _defaultLength,
    this.hideLabel = false,
    this.hint,
    this.error,
    super.key,
  }) : values = null,
       onRangeChanged = null,
       onRangeChangeEnd = null,
       assert(max > min, 'max must be above min'),
       assert(step > 0, 'step must be positive');

  /// Two thumbs that cannot cross. [onChanged] and [onChangeEnd] receive the
  /// pair.
  const ThSlider.range({
    required this.label,
    required (double, double) this.values,
    required ValueChanged<(double, double)>? onChanged,
    ValueChanged<(double, double)>? onChangeEnd,
    this.min = 0,
    this.max = 100,
    this.step = 1,
    this.largeStep,
    this.marks = const [],
    this.showValue = ThSliderValue.auto,
    this.format,
    this.axis = Axis.horizontal,
    this.length = _defaultLength,
    this.hideLabel = false,
    this.hint,
    this.error,
    super.key,
  }) : value = null,
       onChanged = null,
       onChangeEnd = null,
       onRangeChanged = onChanged,
       onRangeChangeEnd = onChangeEnd,
       assert(max > min, 'max must be above min'),
       assert(step > 0, 'step must be positive');

  /// Height of a vertical slider: 160 (40 units).
  static const double _defaultLength = Sp.x10 * 4;

  /// Visible above the track and the accessible name.
  final String label;

  /// The single thumb's value; null for a range.
  final double? value;

  /// The range's values; null for a single thumb.
  final (double, double)? values;

  /// While dragging. null (and no range callback) → disabled.
  final ValueChanged<double>? onChanged;

  /// On release / key up: save here.
  final ValueChanged<double>? onChangeEnd;

  /// The range's [onChanged].
  final ValueChanged<(double, double)>? onRangeChanged;

  /// The range's [onChangeEnd].
  final ValueChanged<(double, double)>? onRangeChangeEnd;

  final double min;
  final double max;
  final double step;

  /// Page Up / Page Down; defaults to `step × 10`.
  final double? largeStep;
  final List<ThSliderMark> marks;
  final ThSliderValue showValue;

  /// Text of the bubble, the header value and the semantics value.
  final String Function(double value)? format;

  /// [Axis.vertical] puts [min] at the bottom.
  final Axis axis;

  /// Height of a vertical slider; ignored when horizontal.
  final double length;

  /// Keep [label] as the accessible name only.
  final bool hideLabel;

  /// Helper text under the slider.
  final String? hint;

  /// Replaces [hint], shows in danger and is announced.
  final String? error;

  bool get _range => values != null;
  bool get _enabled => _range ? onRangeChanged != null : onChanged != null;

  @override
  State<ThSlider> createState() => _ThSliderState();
}

class _ThSliderState extends State<ThSlider> {
  final _nodes = [FocusNode(debugLabel: 'ThSlider start'), FocusNode(debugLabel: 'ThSlider end')];
  final _focused = [false, false];
  int? _dragging;

  @override
  void dispose() {
    for (final n in _nodes) {
      n.dispose();
    }
    super.dispose();
  }

  List<double> get _vals => widget._range ? [widget.values!.$1, widget.values!.$2] : [widget.value!];

  /// What the last change reported, until the parent rebuilds with it: a
  /// commit right after a change (tap up) must not report the old value.
  List<double>? _reported;

  List<double> get _latest => _reported ?? _vals;

  @override
  void didUpdateWidget(ThSlider old) {
    super.didUpdateWidget(old);
    _reported = null;
  }

  double _snap(double v) {
    final w = widget;
    final snapped = w.min + ((v - w.min) / w.step).round() * w.step;
    // Rounding noise from the float step (0.1 × 3).
    final fixed = double.parse(snapped.toStringAsFixed(10));
    return fixed.clamp(w.min, w.max).toDouble();
  }

  /// Sets thumb [i] to [v] (snapped, kept from crossing the other thumb).
  void _set(int i, double v, {bool commit = false}) {
    var next = _snap(v);
    final vals = _latest;
    if (widget._range) {
      next = i == 0 ? math.min(next, vals[1]) : math.max(next, vals[0]);
      final pair = i == 0 ? (next, vals[1]) : (vals[0], next);
      _reported = [pair.$1, pair.$2];
      if (next != vals[i]) widget.onRangeChanged?.call(pair);
      if (commit) widget.onRangeChangeEnd?.call(pair);
    } else {
      _reported = [next];
      if (next != vals[0]) widget.onChanged?.call(next);
      if (commit) widget.onChangeEnd?.call(next);
    }
  }

  void _commit() {
    final vals = _latest;
    if (widget._range) {
      widget.onRangeChangeEnd?.call((vals[0], vals[1]));
    } else {
      widget.onChangeEnd?.call(vals[0]);
    }
  }

  String _fmt(double v) {
    if (widget.format case final f?) return f(v);
    final decimals = widget.step == widget.step.roundToDouble()
        ? 0
        : math.min(4, '${widget.step}'.split('.').last.length);
    final s = v.toStringAsFixed(decimals);
    return context.th.locale == ThLocale.vi ? s.replaceAll('.', ',') : s;
  }

  double _fraction(double v) => ((v - widget.min) / (widget.max - widget.min)).clamp(0, 1).toDouble();

  KeyEventResult _onKey(int i, KeyEvent e) {
    if (!widget._enabled || e is KeyUpEvent) return KeyEventResult.ignored;
    final rtl = Directionality.of(context) == TextDirection.rtl && widget.axis == Axis.horizontal;
    final k = e.logicalKey;
    final v = _latest[i];
    final large = widget.largeStep ?? widget.step * 10;
    final double? next = switch (k) {
      LogicalKeyboardKey.arrowUp => v + widget.step,
      LogicalKeyboardKey.arrowDown => v - widget.step,
      LogicalKeyboardKey.arrowRight => rtl ? v - widget.step : v + widget.step,
      LogicalKeyboardKey.arrowLeft => rtl ? v + widget.step : v - widget.step,
      LogicalKeyboardKey.pageUp => v + large,
      LogicalKeyboardKey.pageDown => v - large,
      LogicalKeyboardKey.home => widget.min,
      LogicalKeyboardKey.end => widget.max,
      _ => null,
    };
    if (next == null) return KeyEventResult.ignored;
    _set(i, next, commit: true);
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final text = th.text;
    final vals = _vals;
    final valueText = vals.map(_fmt).join(' – ');
    final error = widget.error;
    final below = error ?? widget.hint;
    final vertical = widget.axis == Axis.vertical;
    final labelled = widget.marks.any((m) => m.label != null);

    final body = LayoutBuilder(
      builder: (context, box) {
        final rtl = Directionality.of(context) == TextDirection.rtl;
        final extent = vertical ? widget.length : box.maxWidth;
        // Thumb centres stop half a thumb from each end.
        const inset = ThSize.icon / 2;
        final span = extent - 2 * inset;
        double pos(double v) {
          final f = _fraction(v);
          if (vertical) return inset + (1 - f) * span;
          return inset + (rtl ? 1 - f : f) * span;
        }

        double valueAt(Offset local) {
          final p = vertical ? local.dy : local.dx;
          var f = ((p - inset) / span).clamp(0, 1).toDouble();
          if (vertical || rtl) f = 1 - f;
          return widget.min + f * (widget.max - widget.min);
        }

        int nearest(double v) {
          if (!widget._range) return 0;
          final d0 = (v - vals[0]).abs();
          final d1 = (v - vals[1]).abs();
          if (d0 == d1) return v > vals[1] ? 1 : 0;
          return d0 < d1 ? 0 : 1;
        }

        void start(Offset local) {
          final v = valueAt(local);
          final i = nearest(v);
          _nodes[i].requestFocus();
          setState(() => _dragging = i);
          _set(i, v);
        }

        void update(Offset local) {
          if (_dragging case final i?) _set(i, valueAt(local));
        }

        void end() {
          if (_dragging == null) return;
          setState(() => _dragging = null);
          _commit();
        }

        const hit = ThSize.hit;
        final fill = c.accent;
        final enabled = widget._enabled;

        Positioned at(double p, {required double cross, required Widget child, Offset shift = Offset.zero}) =>
            Positioned(
              left: vertical ? cross : p,
              top: vertical ? p : cross,
              child: FractionalTranslation(translation: shift, child: child),
            );

        final thumbs = <Widget>[
          for (var i = 0; i < vals.length; i++)
            Positioned(
              left: vertical ? 0 : pos(vals[i]) - hit / 2,
              top: vertical ? pos(vals[i]) - hit / 2 : 0,
              width: hit,
              height: hit,
              child: _Thumb(
                focusNode: _nodes[i],
                label: widget._range
                    ? '${widget.label} ${i == 0 ? th.strings.rangeStart : th.strings.rangeEnd}'
                    : widget.label,
                value: _fmt(vals[i]),
                increased: _fmt(_snap(vals[i] + widget.step)),
                decreased: _fmt(_snap(vals[i] - widget.step)),
                onIncrease: enabled ? () => _set(i, vals[i] + widget.step, commit: true) : null,
                onDecrease: enabled ? () => _set(i, vals[i] - widget.step, commit: true) : null,
                onKey: (e) => _onKey(i, e),
                onFocusHighlight: (f) => setState(() => _focused[i] = f),
                focused: _focused[i],
                active: _dragging == i,
                enabled: enabled,
              ),
            ),
        ];

        final bubbles = <Widget>[
          for (var i = 0; i < vals.length; i++)
            if (widget.showValue == ThSliderValue.always ||
                (widget.showValue == ThSliderValue.auto && (_dragging == i || _focused[i])))
              vertical
                  ? at(pos(vals[i]), cross: hit, shift: const Offset(0, -.5), child: _Bubble(_fmt(vals[i])))
                  : at(
                      pos(vals[i]),
                      cross: (hit - ThSize.icon) / 2 - Sp.x1,
                      shift: const Offset(-.5, -1),
                      child: _Bubble(_fmt(vals[i])),
                    ),
        ];

        final markLabels = <Widget>[
          for (final m in widget.marks)
            if (m.label case final l?)
              vertical
                  ? at(
                      pos(m.value),
                      cross: hit,
                      shift: const Offset(0, -.5),
                      child: Text(l, style: text.caption),
                    )
                  : at(
                      pos(m.value),
                      cross: hit,
                      shift: const Offset(-.5, 0),
                      child: Text(l, style: text.caption),
                    ),
        ];

        final captionHeight = MediaQuery.textScalerOf(context).scale(ThText.caption.size) * ThText.caption.lineHeight;
        final size = vertical
            ? Size(hit + (labelled ? Sp.x14 : 0), widget.length)
            : Size(extent, hit + (labelled ? captionHeight : 0));

        final track = Positioned(
          left: 0,
          top: 0,
          width: vertical ? hit : extent,
          height: vertical ? widget.length : hit,
          child: CustomPaint(
            painter: _TrackPainter(
              vertical: vertical,
              from: widget._range ? pos(vals[0]) : (vertical ? extent - inset : (rtl ? extent - inset : inset)),
              to: pos(vals.last),
              marks: [for (final m in widget.marks) (pos(m.value), _inside(m.value, vals))],
              track: c.rule,
              fill: enabled ? fill : c.ruleStrong,
              markOn: c.paperCard,
              markOff: c.ruleStrong,
              inset: inset,
            ),
          ),
        );

        final drag = vertical
            ? GestureDetector(
                behavior: HitTestBehavior.opaque,
                onVerticalDragStart: enabled ? (d) => start(d.localPosition) : null,
                onVerticalDragUpdate: enabled ? (d) => update(d.localPosition) : null,
                onVerticalDragEnd: enabled ? (_) => end() : null,
                onVerticalDragCancel: enabled ? end : null,
                onTapDown: enabled ? (d) => start(d.localPosition) : null,
                onTapUp: enabled ? (_) => end() : null,
              )
            : GestureDetector(
                behavior: HitTestBehavior.opaque,
                onHorizontalDragStart: enabled ? (d) => start(d.localPosition) : null,
                onHorizontalDragUpdate: enabled ? (d) => update(d.localPosition) : null,
                onHorizontalDragEnd: enabled ? (_) => end() : null,
                onHorizontalDragCancel: enabled ? end : null,
                onTapDown: enabled ? (d) => start(d.localPosition) : null,
                onTapUp: enabled ? (_) => end() : null,
              );

        return SizedBox.fromSize(
          size: size,
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              track,
              ...markLabels,
              Positioned(
                left: 0,
                top: 0,
                width: vertical ? hit : extent,
                height: vertical ? widget.length : hit,
                child: MouseRegion(cursor: enabled ? SystemMouseCursors.click : MouseCursor.defer, child: drag),
              ),
              ...thumbs,
              ...bubbles,
            ],
          ),
        );
      },
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (!widget.hideLabel)
          ExcludeSemantics(
            child: Padding(
              padding: const EdgeInsets.only(bottom: Sp.x1),
              child: Row(
                spacing: Sp.x2,
                children: [
                  Expanded(child: Text(widget.label, style: text.label)),
                  Text(valueText, style: text.small.copyWith(color: c.inkSoft)),
                ],
              ),
            ),
          ),
        Opacity(
          opacity: widget._enabled ? 1 : Th.disabledOpacity,
          child: vertical
              ? Align(alignment: AlignmentDirectional.centerStart, child: body)
              : Padding(
                  // An always-shown bubble rises above the hit area: keep it off the label.
                  padding: EdgeInsets.only(top: widget.showValue == ThSliderValue.always ? _bubbleRise(context) : 0),
                  child: body,
                ),
        ),
        if (below != null)
          Padding(
            padding: const EdgeInsets.only(top: Sp.x1),
            child: Semantics(
              liveRegion: error != null,
              child: Text(below, style: text.small.copyWith(color: error != null ? c.danger : c.inkFaint)),
            ),
          ),
      ],
    );
  }

  /// How far a bubble over a horizontal thumb reaches above the hit area:
  /// its height (a caption line and its padding) plus the gap to the thumb,
  /// less the room the hit area leaves above the thumb.
  double _bubbleRise(BuildContext context) {
    final line = MediaQuery.textScalerOf(context).scale(ThText.caption.size) * ThText.caption.lineHeight;
    return math.max(0, line + Sp.x1 + Sp.x1 - (ThSize.hit - ThSize.icon) / 2);
  }

  bool _inside(double v, List<double> vals) => vals.length == 2 ? v >= vals[0] && v <= vals[1] : v <= vals[0];
}

class _Thumb extends StatelessWidget {
  const _Thumb({
    required this.focusNode,
    required this.label,
    required this.value,
    required this.increased,
    required this.decreased,
    required this.onIncrease,
    required this.onDecrease,
    required this.onKey,
    required this.onFocusHighlight,
    required this.focused,
    required this.active,
    required this.enabled,
  });

  final FocusNode focusNode;
  final String label;
  final String value;
  final String increased;
  final String decreased;
  final VoidCallback? onIncrease;
  final VoidCallback? onDecrease;
  final KeyEventResult Function(KeyEvent e) onKey;
  final ValueChanged<bool> onFocusHighlight;
  final bool focused;
  final bool active;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Semantics(
      slider: true,
      label: label,
      value: value,
      increasedValue: increased,
      decreasedValue: decreased,
      enabled: enabled,
      focused: enabled ? focusNode.hasFocus : null,
      onIncrease: onIncrease,
      onDecrease: onDecrease,
      excludeSemantics: true,
      // Keys bubble up from the thumb's focus node to this handler.
      child: Focus(
        canRequestFocus: false,
        skipTraversal: true,
        onKeyEvent: (_, e) => onKey(e),
        child: FocusableActionDetector(
          enabled: enabled,
          focusNode: focusNode,
          onShowFocusHighlight: onFocusHighlight,
          child: IgnorePointer(
            child: Center(
              child: FocusRing(
                visible: focused,
                radius: ThRadius.pill,
                circle: true,
                child: AnimatedContainer(
                  duration: th.duration(ThMotion.durationFast),
                  width: ThSize.icon,
                  height: ThSize.icon,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: c.paperCard,
                    border: Border.all(
                      color: !enabled ? c.ruleStrong : (active ? c.accentStrong : c.accent),
                      width: Th.borderStrong,
                    ),
                    boxShadow: thShadow(1, dark: th.isDark),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Bubble extends StatelessWidget {
  const _Bubble(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return ExcludeSemantics(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: Sp.x2, vertical: Sp.x1 / 2),
        decoration: BoxDecoration(color: c.ink, borderRadius: BorderRadius.circular(ThRadius.sm)),
        child: Text(text, style: th.text.caption.copyWith(color: c.paper)),
      ),
    );
  }
}

/// The track (`rule`, pill), its fill between [from] and [to], and the mark
/// dots: [markOn] on the fill, [markOff] on the bare track.
class _TrackPainter extends CustomPainter {
  _TrackPainter({
    required this.vertical,
    required this.from,
    required this.to,
    required this.marks,
    required this.track,
    required this.fill,
    required this.markOn,
    required this.markOff,
    required this.inset,
  });

  final bool vertical;
  final double from;
  final double to;
  final List<(double, bool)> marks;
  final Color track;
  final Color fill;
  final Color markOn;
  final Color markOff;
  final double inset;

  /// The track's thickness: one space unit.
  static const _thickness = ThSpace.unit;

  @override
  void paint(Canvas canvas, Size size) {
    const r = Radius.circular(_thickness / 2);
    Rect band(double a, double b) {
      final lo = math.min(a, b);
      final hi = math.max(a, b);
      return vertical
          ? Rect.fromLTRB(size.width / 2 - _thickness / 2, lo, size.width / 2 + _thickness / 2, hi)
          : Rect.fromLTRB(lo, size.height / 2 - _thickness / 2, hi, size.height / 2 + _thickness / 2);
    }

    final full = vertical ? size.height : size.width;
    canvas.drawRRect(RRect.fromRectAndRadius(band(inset, full - inset), r), Paint()..color = track);
    canvas.drawRRect(RRect.fromRectAndRadius(band(from, to), r), Paint()..color = fill);
    for (final (p, on) in marks) {
      final centre = vertical ? Offset(size.width / 2, p) : Offset(p, size.height / 2);
      canvas.drawCircle(centre, _thickness / 2, Paint()..color = on ? markOn : markOff);
    }
  }

  @override
  bool shouldRepaint(_TrackPainter old) =>
      old.vertical != vertical ||
      old.from != from ||
      old.to != to ||
      old.track != track ||
      old.fill != fill ||
      old.markOn != markOn ||
      old.markOff != markOff ||
      old.inset != inset ||
      old.marks.length != marks.length ||
      [for (var i = 0; i < marks.length; i++) marks[i] != old.marks[i]].any((x) => x);
}
