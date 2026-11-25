import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../layout/frame.dart';
import '../spinner.dart';

/// [ThTimelineItem] dot colours.
enum ThTimelineTone {
  /// `ruleStrong`.
  neutral,

  /// `accent`. The default.
  accent,
  success,
  warning,
  danger,
}

/// One event of a [ThTimeline].
@immutable
class ThTimelineItem {
  const ThTimelineItem({this.title, this.body, this.time, this.tone = ThTimelineTone.accent, this.dot});

  /// `body` semibold, `ink`.
  final String? title;

  /// `small`, `inkSoft`.
  final String? body;

  /// Above the title: `small`, `inkFaint`.
  final String? time;
  final ThTimelineTone tone;

  /// A custom dot: this icon, `iconSm`, in the tone colour on a `paper`
  /// disc.
  final IconData? dot;
}

/// Where a [ThTimeline]'s items sit.
enum ThTimelineMode {
  /// Rail at the start, text after it. The default.
  start,

  /// From `sm`: rail centred, items alternating sides (even items on the end
  /// side). Below `sm` it falls back to [start].
  alternate,
}

/// Events in order — React's `Timeline`. Spec: docs/components/timeline.md.
///
/// A 2-wide `rule` rail through the dots; [pending] adds a last item with a
/// spinner, the rail dashed into it.
class ThTimeline extends StatelessWidget {
  const ThTimeline({
    required this.items,
    this.mode = ThTimelineMode.start,
    this.pending = false,
    this.pendingLabel,
    this.label,
    super.key,
  });

  final List<ThTimelineItem> items;
  final ThTimelineMode mode;

  /// A last item with a spinner.
  final bool pending;

  /// The pending item's text; defaults to `strings.pending`.
  final String? pendingLabel;

  /// The list's accessible name.
  final String? label;

  /// Hollow dot diameter: 3 units.
  static const dotSize = Sp.x3;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final alternate = mode == ThTimelineMode.alternate && ThScreen.ofContext(context).index >= ThScreen.sm.index;
    final count = items.length + (pending ? 1 : 0);
    final rows = <Widget>[
      for (final (i, item) in items.indexed)
        _Row(
          item: item,
          index: i,
          above: i > 0,
          below: i < count - 1,
          dashedBelow: pending && i == items.length - 1,
          alternate: alternate,
        ),
      if (pending)
        Semantics(
          liveRegion: true,
          child: _Row(
            item: ThTimelineItem(body: pendingLabel ?? th.strings.pending),
            index: items.length,
            above: items.isNotEmpty,
            below: false,
            dashedAbove: true,
            pendingDot: true,
            alternate: alternate,
          ),
        ),
    ];
    return Semantics(
      container: true,
      label: label,
      explicitChildNodes: true,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: rows),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({
    required this.item,
    required this.index,
    required this.above,
    required this.below,
    required this.alternate,
    this.dashedAbove = false,
    this.dashedBelow = false,
    this.pendingDot = false,
  });

  final ThTimelineItem item;
  final int index;
  final bool above;
  final bool below;
  final bool dashedAbove;
  final bool dashedBelow;
  final bool pendingDot;
  final bool alternate;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final tone = switch (item.tone) {
      ThTimelineTone.neutral => c.ruleStrong,
      ThTimelineTone.accent => c.accent,
      ThTimelineTone.success => c.success,
      ThTimelineTone.warning => c.warning,
      ThTimelineTone.danger => c.danger,
    };
    // The dot sits centred on the first text line.
    final scaler = MediaQuery.textScalerOf(context);
    final first = item.time != null ? th.text.small : (item.title != null ? th.text.body : th.text.small);
    final dotY = scaler.scale(first.fontSize!) * first.height! / 2;

    final Widget dot;
    if (pendingDot) {
      dot = _disc(c.paper, ThSpinner(size: ThSpinnerSize.sm, color: c.accent, label: null));
    } else if (item.dot case final icon?) {
      dot = _disc(c.paper, Icon(icon, size: ThSize.iconSm, color: tone));
    } else {
      dot = Container(
        width: ThTimeline.dotSize,
        height: ThTimeline.dotSize,
        decoration: BoxDecoration(
          color: c.paper,
          shape: BoxShape.circle,
          border: Border.all(color: tone, width: Th.borderStrong),
        ),
      );
    }

    final end = alternate && index.isOdd;
    final align = end ? CrossAxisAlignment.end : CrossAxisAlignment.start;
    final textAlign = end ? TextAlign.end : TextAlign.start;
    final text = MergeSemantics(
      child: Padding(
        // 6 units to the next item; the rail runs through the gap.
        padding: EdgeInsets.only(bottom: below ? Sp.x6 : 0),
        child: Column(
          crossAxisAlignment: align,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (item.time case final t?)
              Text(
                t,
                textAlign: textAlign,
                style: th.text.small.copyWith(color: c.inkFaint),
              ),
            if (item.title case final t?)
              Text(
                t,
                textAlign: textAlign,
                style: th.text.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
              ),
            if (item.body case final b?)
              Text(
                b,
                textAlign: textAlign,
                style: th.text.small.copyWith(color: c.inkSoft),
              ),
          ],
        ),
      ),
    );

    final rail = SizedBox(
      width: ThSize.icon,
      child: CustomPaint(
        painter: _RailPainter(
          color: c.rule,
          dotY: dotY,
          above: above,
          below: below,
          dashedAbove: dashedAbove,
          dashedBelow: dashedBelow,
        ),
        child: Align(
          alignment: Alignment.topCenter,
          child: SizedBox.shrink(
            child: OverflowBox(
              maxWidth: double.infinity,
              maxHeight: double.infinity,
              alignment: Alignment.center,
              child: Transform.translate(
                offset: Offset(0, dotY),
                child: ExcludeSemantics(child: dot),
              ),
            ),
          ),
        ),
      ),
    );

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: Sp.x3,
        children: alternate
            ? [
                Expanded(child: end ? text : const SizedBox.shrink()),
                rail,
                Expanded(child: end ? const SizedBox.shrink() : text),
              ]
            : [rail, Expanded(child: text)],
      ),
    );
  }

  Widget _disc(Color paper, Widget child) => Container(
    width: ThSize.icon,
    height: ThSize.icon,
    alignment: Alignment.center,
    decoration: BoxDecoration(color: paper, shape: BoxShape.circle),
    child: child,
  );
}

/// The rail through one item: above the dot (from the previous item) and
/// below it (to the next), solid or dashed.
class _RailPainter extends CustomPainter {
  _RailPainter({
    required this.color,
    required this.dotY,
    required this.above,
    required this.below,
    required this.dashedAbove,
    required this.dashedBelow,
  });

  final Color color;
  final double dotY;
  final bool above;
  final bool below;
  final bool dashedAbove;
  final bool dashedBelow;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = Th.borderStrong;
    final x = size.width / 2;
    void line(double from, double to, bool dashed) {
      if (!dashed) {
        canvas.drawLine(Offset(x, from), Offset(x, to), paint);
        return;
      }
      const dash = ThSpace.unit;
      for (var y = from; y < to; y += dash * 2) {
        canvas.drawLine(Offset(x, y), Offset(x, (y + dash).clamp(from, to)), paint);
      }
    }

    if (above) line(0, dotY, dashedAbove);
    if (below) line(dotY, size.height, dashedBelow);
  }

  @override
  bool shouldRepaint(_RailPainter old) =>
      old.color != color ||
      old.dotY != dotY ||
      old.above != above ||
      old.below != below ||
      old.dashedAbove != dashedAbove ||
      old.dashedBelow != dashedBelow;
}
