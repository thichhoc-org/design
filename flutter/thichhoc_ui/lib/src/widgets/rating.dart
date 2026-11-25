import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'text_field.dart' show ThFieldSize;

/// Stars for a score: input (rate a lesson) or display (a course's average).
///
/// [value] 0 means not rated. With [allowHalf] the start half of a star picks
/// `n − 0.5`. [labels] holds one word per whole star, shown after the stars
/// for the hovered or current value and announced with it. Tapping the
/// current value again clears it to 0. [readOnly] is display only: no focus,
/// no hover; [onChanged] null (and not read-only) disables it.
/// Spec: docs/components/rating.md.
class ThRating extends StatefulWidget {
  const ThRating({
    required this.label,
    required this.value,
    required this.onChanged,
    this.max = 5,
    this.allowHalf = false,
    this.labels,
    this.size = ThFieldSize.md,
    this.readOnly = false,
    this.hideLabel = false,
    this.hint,
    this.error,
    this.focusNode,
    super.key,
  }) : assert(max > 0, 'A rating needs at least one star.');

  /// Visible above the stars and the accessible name.
  final String label;

  /// Current score, 0…[max].
  final double value;

  /// null and not [readOnly] → disabled.
  final ValueChanged<double>? onChanged;

  /// Number of stars.
  final int max;

  /// Allow half steps.
  final bool allowHalf;

  /// One word per whole star ("Tệ", "Tạm", "Được", "Tốt", "Tuyệt").
  final List<String>? labels;

  /// Star size: sm `icon` (20), md `iconLg` (24), lg 32.
  final ThFieldSize size;

  /// Display only.
  final bool readOnly;

  /// Keep [label] as the accessible name only.
  final bool hideLabel;

  /// Helper text under the stars.
  final String? hint;

  /// Replaces [hint], shows in danger and is announced.
  final String? error;
  final FocusNode? focusNode;

  /// The value text read by screen readers: "3,5 trên 5 sao", plus the
  /// label word when there is one.
  static String describe(BuildContext context, double value, int max, {List<String>? labels}) {
    final th = context.th;
    final text = thFormat(th.strings.ratingValue, {'value': _number(value, th.locale), 'max': max});
    final word = _word(value, labels);
    return word == null ? text : '$text, $word';
  }

  static String _number(double v, ThLocale locale) {
    if (v == v.roundToDouble()) return v.toInt().toString();
    final s = v.toStringAsFixed(1);
    return locale == ThLocale.vi ? s.replaceAll('.', ',') : s;
  }

  static String? _word(double v, List<String>? labels) {
    if (labels == null || v <= 0) return null;
    final i = v.ceil() - 1;
    return i < labels.length ? labels[i] : null;
  }

  @override
  State<ThRating> createState() => _ThRatingState();
}

class _ThRatingState extends State<ThRating> {
  double? _hover;
  bool _focused = false;
  FocusNode? _ownFocus;

  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'ThRating'));
  bool get _interactive => !widget.readOnly && widget.onChanged != null;
  double get _step => widget.allowHalf ? .5 : 1;

  @override
  void dispose() {
    _ownFocus?.dispose();
    super.dispose();
  }

  void _set(double v) {
    final next = v.clamp(0, widget.max).toDouble();
    if (next != widget.value) widget.onChanged?.call(next);
  }

  double _cell(ThFieldSize size) => switch (size) {
    ThFieldSize.sm || ThFieldSize.md => Sp.x8,
    ThFieldSize.lg => Sp.x10,
  };

  double _star(ThFieldSize size) => switch (size) {
    ThFieldSize.sm => ThSize.icon,
    ThFieldSize.md => ThSize.iconLg,
    ThFieldSize.lg => Sp.x8,
  };

  /// The value under [dx] (local to the row of stars).
  double _valueAt(double dx, double cell, TextDirection dir) {
    final width = cell * widget.max;
    final x = (dir == TextDirection.rtl ? width - dx : dx).clamp(0, width - 0.001).toDouble();
    final index = (x / cell).floor();
    final inStar = x - index * cell;
    if (widget.allowHalf && inStar < cell / 2) return index + .5;
    return index + 1.0;
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent e) {
    if (!_interactive || e is KeyUpEvent) return KeyEventResult.ignored;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final k = e.logicalKey;
    final v = widget.value;
    double? next;
    if (k == LogicalKeyboardKey.arrowUp || k == (rtl ? LogicalKeyboardKey.arrowLeft : LogicalKeyboardKey.arrowRight)) {
      next = v + _step;
    } else if (k == LogicalKeyboardKey.arrowDown ||
        k == (rtl ? LogicalKeyboardKey.arrowRight : LogicalKeyboardKey.arrowLeft)) {
      next = v - _step;
    } else if (k == LogicalKeyboardKey.home) {
      next = 0;
    } else if (k == LogicalKeyboardKey.end) {
      next = widget.max.toDouble();
    }
    if (next == null) return KeyEventResult.ignored;
    _set(next);
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final dir = Directionality.of(context);
    final cell = _cell(widget.size);
    final star = _star(widget.size);
    final shown = _hover ?? widget.value;
    final disabled = !widget.readOnly && widget.onChanged == null;
    final word = ThRating._word(shown, widget.labels);

    final stars = SizedBox(
      height: ThSize.hit,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < widget.max; i++)
            SizedBox(
              width: cell,
              height: ThSize.hit,
              child: Center(
                child: CustomPaint(
                  size: Size.square(star),
                  painter: _StarPainter(
                    fill: (shown - i).clamp(0, 1).toDouble(),
                    fillColor: c.pollen,
                    filledEdge: c.warning,
                    emptyEdge: c.ruleStrong,
                    rtl: dir == TextDirection.rtl,
                  ),
                ),
              ),
            ),
        ],
      ),
    );

    Widget row = Row(
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x2,
      children: [
        stars,
        if (word != null) Text(word, style: th.text.small.copyWith(color: c.inkSoft)),
      ],
    );

    final description = ThRating.describe(context, widget.value, widget.max, labels: widget.labels);
    if (widget.readOnly) {
      row = Semantics(image: true, label: '${widget.label}, $description', excludeSemantics: true, child: row);
    } else {
      final v = widget.value;
      final up = math.min(v + _step, widget.max.toDouble());
      final down = math.max(v - _step, 0.0);
      row = Semantics(
        slider: true,
        label: widget.label,
        value: description,
        increasedValue: ThRating.describe(context, up, widget.max, labels: widget.labels),
        decreasedValue: ThRating.describe(context, down, widget.max, labels: widget.labels),
        hint: widget.error ?? widget.hint,
        enabled: !disabled,
        focused: _interactive ? _focus.hasFocus : null,
        onIncrease: _interactive && v < widget.max ? () => _set(up) : null,
        onDecrease: _interactive && v > 0 ? () => _set(down) : null,
        excludeSemantics: true,
        // Arrow keys bubble up from the focus node to this handler.
        child: Focus(
          canRequestFocus: false,
          skipTraversal: true,
          onKeyEvent: _onKey,
          child: FocusableActionDetector(
            enabled: _interactive,
            focusNode: _focus,
            mouseCursor: _interactive ? SystemMouseCursors.click : MouseCursor.defer,
            onShowFocusHighlight: (f) => setState(() => _focused = f),
            onShowHoverHighlight: (h) {
              if (!h) setState(() => _hover = null);
            },
            child: MouseRegion(
              onHover: _interactive ? (e) => setState(() => _hover = _valueAt(e.localPosition.dx, cell, dir)) : null,
              onExit: (_) => setState(() => _hover = null),
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTapUp: _interactive
                    ? (d) {
                        _focus.requestFocus();
                        if (d.localPosition.dx > cell * widget.max) return;
                        final picked = _valueAt(d.localPosition.dx, cell, dir);
                        _set(picked == widget.value ? 0 : picked);
                      }
                    : null,
                onHorizontalDragUpdate: _interactive
                    ? (d) {
                        if (d.localPosition.dx <= cell * widget.max) _set(_valueAt(d.localPosition.dx, cell, dir));
                      }
                    : null,
                child: FocusRing(visible: _focused, radius: ThRadius.sm, child: row),
              ),
            ),
          ),
        ),
      );
    }

    final error = widget.error;
    final below = error ?? widget.hint;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (!widget.hideLabel)
          ExcludeSemantics(
            child: Padding(
              padding: const EdgeInsets.only(bottom: Sp.x1),
              child: Text(widget.label, style: th.text.label),
            ),
          ),
        Opacity(opacity: disabled ? Th.disabledOpacity : 1, child: row),
        if (below != null)
          Padding(
            padding: const EdgeInsets.only(top: Sp.x1),
            child: ExcludeSemantics(
              excluding: error == null,
              child: Semantics(
                liveRegion: error != null,
                child: Text(below, style: th.text.small.copyWith(color: error != null ? c.danger : c.inkFaint)),
              ),
            ),
          ),
      ],
    );
  }
}

/// A five-pointed star with rounded joins (Lucide's proportions): [fill] of
/// it (0, 0.5 or 1, from the start edge) in [fillColor], outlined in
/// [filledEdge] when any of it is filled, else [emptyEdge].
class _StarPainter extends CustomPainter {
  _StarPainter({
    required this.fill,
    required this.fillColor,
    required this.filledEdge,
    required this.emptyEdge,
    required this.rtl,
  });

  final double fill;
  final Color fillColor;
  final Color filledEdge;
  final Color emptyEdge;
  final bool rtl;

  /// Inner radius as a share of the outer one: Lucide's star.
  static const _inner = .45;

  Path _path(Size size) {
    final cx = size.width / 2;
    final r = size.width / 2 - Th.borderStrong / 2;
    // Optical centre: a star's points sit lower than its top tip.
    final cy = size.height / 2 + r * .08;
    final path = Path();
    for (var i = 0; i < 10; i++) {
      final radius = i.isEven ? r : r * _inner;
      final a = -math.pi / 2 + i * math.pi / 5;
      final p = Offset(cx + radius * math.cos(a), cy + radius * math.sin(a));
      i == 0 ? path.moveTo(p.dx, p.dy) : path.lineTo(p.dx, p.dy);
    }
    return path..close();
  }

  @override
  void paint(Canvas canvas, Size size) {
    final path = _path(size);
    if (fill > 0) {
      canvas.save();
      final w = size.width * fill;
      canvas.clipRect(rtl ? Rect.fromLTWH(size.width - w, 0, w, size.height) : Rect.fromLTWH(0, 0, w, size.height));
      canvas.drawPath(path, Paint()..color = fillColor);
      canvas.restore();
    }
    canvas.drawPath(
      path,
      Paint()
        ..color = fill > 0 ? filledEdge : emptyEdge
        ..style = PaintingStyle.stroke
        ..strokeWidth = Th.borderStrong
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  bool shouldRepaint(_StarPainter old) =>
      old.fill != fill ||
      old.fillColor != fillColor ||
      old.filledEdge != filledEdge ||
      old.emptyEdge != emptyEdge ||
      old.rtl != rtl;
}
