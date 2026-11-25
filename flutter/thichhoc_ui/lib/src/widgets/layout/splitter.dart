import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart' show DragStartBehavior;
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../theme.dart';
import '../../tokens.g.dart';

/// [ThSplitter] directions.
enum ThSplitterOrientation {
  /// Panes side by side, a vertical bar between them. The default.
  horizontal,

  /// Panes stacked, a horizontal bar between them.
  vertical,
}

class _StepIntent extends Intent {
  const _StepIntent(this.direction);
  final int direction;
}

class _EdgeIntent extends Intent {
  const _EdgeIntent({required this.end});
  final bool end;
}

/// Two resizable panes (editor + preview). Drag the bar, or focus it and use
/// the arrow keys, Home and End. Screen readers get an adjustable control
/// whose value is the start pane's size in %. Needs bounded constraints along
/// its axis. Spec: docs/components/splitter.md.
class ThSplitter extends StatefulWidget {
  const ThSplitter({
    required this.start,
    required this.end,
    this.orientation = ThSplitterOrientation.horizontal,
    this.size,
    this.initialSize = 50,
    this.onSizeChanged,
    this.min = 10,
    this.max = 90,
    this.step = 5,
    this.label = 'Đổi kích thước khung',
    super.key,
  });

  /// The first pane (leading, or top).
  final Widget start;

  /// The second pane (trailing, or bottom).
  final Widget end;
  final ThSplitterOrientation orientation;

  /// Size of the start pane in % (controlled). Null: the splitter keeps its own.
  final double? size;

  /// Initial size in % when [size] is null.
  final double initialSize;

  /// Called with the new size in % while dragging and on every key press.
  final ValueChanged<double>? onSizeChanged;

  /// Smallest start pane, in %.
  final double min;

  /// Largest start pane, in %.
  final double max;

  /// % moved by one arrow key press.
  final double step;

  /// Name of the bar for screen readers.
  final String label;

  @override
  State<ThSplitter> createState() => _ThSplitterState();
}

class _ThSplitterState extends State<ThSplitter> {
  late double _inner = widget.initialSize.clamp(widget.min, widget.max);
  bool _focused = false;
  bool _hovered = false;
  bool _dragging = false;

  bool get _horizontal => widget.orientation == ThSplitterOrientation.horizontal;
  double get _value => (widget.size ?? _inner).clamp(widget.min, widget.max);

  void _set(double next) {
    final v = (next.clamp(widget.min, widget.max) * 10).roundToDouble() / 10;
    if (widget.size == null) setState(() => _inner = v);
    widget.onSizeChanged?.call(v);
  }

  /// The drawn bar: [Sp.x3] across.
  static const _bar = Sp.x3;

  /// Touch gets the 44 minimum across the bar; a mouse gets less, so a pane's
  /// scrollbar beside the bar stays reachable (the web's pointer-coarse rule).
  double get _hit => switch (defaultTargetPlatform) {
    TargetPlatform.android || TargetPlatform.iOS || TargetPlatform.fuchsia => ThSize.hit,
    _ => _bar + Sp.x2,
  };

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final rtl = _horizontal && Directionality.of(context) == TextDirection.rtl;
    final v = _value;

    return LayoutBuilder(
      builder: (context, box) {
        final length = _horizontal ? box.maxWidth : box.maxHeight;
        assert(length.isFinite, 'ThSplitter needs a bounded ${_horizontal ? 'width' : 'height'}.');
        final avail = (length - _bar).clamp(0.0, double.infinity);
        final startLen = avail * v / 100;

        void drag(Offset global) {
          final local = (context.findRenderObject()! as RenderBox).globalToLocal(global);
          final along = _horizontal ? (rtl ? length - local.dx : local.dx) : local.dy;
          if (avail > 0) _set((along - _bar / 2) / avail * 100);
        }

        final line = AnimatedContainer(
          duration: th.duration(ThMotion.durationFast),
          width: _horizontal ? Th.border : double.infinity,
          height: _horizontal ? double.infinity : Th.border,
          color: _dragging ? c.accent : (_hovered ? c.ruleStrong : c.rule),
        );
        final grip = FocusRing(
          visible: _focused,
          radius: ThRadius.pill,
          child: AnimatedContainer(
            duration: th.duration(ThMotion.durationFast),
            width: _horizontal ? Sp.x1 + Sp.x1 / 2 : Sp.x6,
            height: _horizontal ? Sp.x6 : Sp.x1 + Sp.x1 / 2,
            decoration: BoxDecoration(
              color: c.paperCard,
              borderRadius: BorderRadius.circular(ThRadius.pill),
              border: Border.all(color: _dragging ? c.accent : c.ruleStrong, width: Th.border),
            ),
          ),
        );
        final bar = SizedBox(
          width: _horizontal ? _bar : null,
          height: _horizontal ? null : _bar,
          child: Stack(alignment: Alignment.center, children: [line, grip]),
        );

        String pct(double x) => '${x.round()}%';
        final handle = Semantics(
          label: widget.label,
          slider: true,
          value: pct(v),
          increasedValue: pct((v + widget.step).clamp(widget.min, widget.max)),
          decreasedValue: pct((v - widget.step).clamp(widget.min, widget.max)),
          onIncrease: () => _set(v + widget.step),
          onDecrease: () => _set(v - widget.step),
          child: FocusableActionDetector(
            mouseCursor: _horizontal ? SystemMouseCursors.resizeColumn : SystemMouseCursors.resizeRow,
            onShowFocusHighlight: (f) => setState(() => _focused = f),
            onShowHoverHighlight: (h) => setState(() => _hovered = h),
            shortcuts: {
              SingleActivator(
                _horizontal
                    ? (rtl ? LogicalKeyboardKey.arrowRight : LogicalKeyboardKey.arrowLeft)
                    : LogicalKeyboardKey.arrowUp,
              ): const _StepIntent(
                -1,
              ),
              SingleActivator(
                _horizontal
                    ? (rtl ? LogicalKeyboardKey.arrowLeft : LogicalKeyboardKey.arrowRight)
                    : LogicalKeyboardKey.arrowDown,
              ): const _StepIntent(
                1,
              ),
              const SingleActivator(LogicalKeyboardKey.home): const _EdgeIntent(end: false),
              const SingleActivator(LogicalKeyboardKey.end): const _EdgeIntent(end: true),
            },
            actions: {
              _StepIntent: CallbackAction<_StepIntent>(onInvoke: (i) => _set(_value + i.direction * widget.step)),
              _EdgeIntent: CallbackAction<_EdgeIntent>(onInvoke: (i) => _set(i.end ? widget.max : widget.min)),
            },
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              dragStartBehavior: DragStartBehavior.down,
              onHorizontalDragStart: _horizontal ? (_) => setState(() => _dragging = true) : null,
              onHorizontalDragUpdate: _horizontal ? (d) => drag(d.globalPosition) : null,
              onHorizontalDragEnd: _horizontal ? (_) => setState(() => _dragging = false) : null,
              onVerticalDragStart: _horizontal ? null : (_) => setState(() => _dragging = true),
              onVerticalDragUpdate: _horizontal ? null : (d) => drag(d.globalPosition),
              onVerticalDragEnd: _horizontal ? null : (_) => setState(() => _dragging = false),
              child: const SizedBox.expand(),
            ),
          ),
        );

        final panes = Flex(
          direction: _horizontal ? Axis.horizontal : Axis.vertical,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SizedBox(
              width: _horizontal ? startLen : null,
              height: _horizontal ? null : startLen,
              child: ClipRect(child: widget.start),
            ),
            ExcludeSemantics(child: bar),
            Expanded(child: ClipRect(child: widget.end)),
          ],
        );
        // The hit area is centred on the bar and may reach over the panes'
        // edges, so it sits above them.
        final hitStart = startLen + _bar / 2 - _hit / 2;
        return Stack(
          children: [
            Positioned.fill(child: panes),
            if (_horizontal)
              PositionedDirectional(start: hitStart, top: 0, bottom: 0, width: _hit, child: handle)
            else
              Positioned(top: hitStart, left: 0, right: 0, height: _hit, child: handle),
          ],
        );
      },
    );
  }
}
