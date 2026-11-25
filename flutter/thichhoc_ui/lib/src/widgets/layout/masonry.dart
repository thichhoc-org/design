import 'dart:math' as math;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

import '../../tokens.g.dart';
import 'frame.dart';

/// A card wall: cards of different heights in balanced columns, flowing down
/// the first column and on to the next, never split — the same placement as
/// the web's CSS multi-column. As many columns fit as [minColumnWidth]
/// allows (one on a phone), at most [maxColumns]. Reading and focus order are
/// the children's order. Spec: docs/components/masonry.md.
class ThMasonry extends StatelessWidget {
  const ThMasonry({
    required this.children,
    this.minColumnWidth = ThSpace.unit * 60,
    this.maxColumns,
    this.gap = ThGap.md,
    super.key,
  });

  final List<Widget> children;

  /// The narrowest a column may get. Default 240 (60 space units).
  final double minColumnWidth;
  final int? maxColumns;

  /// Space between columns and between cards.
  final ThGap gap;

  /// Columns that fit [width]: CSS's `column-width` rule.
  static int columnsFor(double width, {required double minColumnWidth, required double gap, int? maxColumns}) {
    final fit = math.max(1, ((width + gap) / (minColumnWidth + gap)).floor());
    return maxColumns == null ? fit : math.max(1, math.min(fit, maxColumns));
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, box) {
        final columns = columnsFor(
          box.maxWidth,
          minColumnWidth: minColumnWidth,
          gap: gap.value,
          maxColumns: maxColumns,
        );
        return _MasonryLayout(columns: columns, gap: gap.value, children: children);
      },
    );
  }
}

class _MasonryLayout extends MultiChildRenderObjectWidget {
  const _MasonryLayout({required this.columns, required this.gap, required super.children});

  final int columns;
  final double gap;

  @override
  RenderObject createRenderObject(BuildContext context) =>
      _RenderMasonry(columns, gap, Directionality.maybeOf(context) ?? TextDirection.ltr);

  @override
  void updateRenderObject(BuildContext context, _RenderMasonry renderObject) {
    renderObject
      ..columns = columns
      ..gap = gap
      ..textDirection = Directionality.maybeOf(context) ?? TextDirection.ltr;
  }
}

class _MasonryParentData extends ContainerBoxParentData<RenderBox> {}

class _RenderMasonry extends RenderBox
    with
        ContainerRenderObjectMixin<RenderBox, _MasonryParentData>,
        RenderBoxContainerDefaultsMixin<RenderBox, _MasonryParentData> {
  _RenderMasonry(this._columns, this._gap, this._textDirection);

  int _columns;
  set columns(int v) {
    if (v == _columns) return;
    _columns = v;
    markNeedsLayout();
  }

  double _gap;
  set gap(double v) {
    if (v == _gap) return;
    _gap = v;
    markNeedsLayout();
  }

  TextDirection _textDirection;
  set textDirection(TextDirection v) {
    if (v == _textDirection) return;
    _textDirection = v;
    markNeedsLayout();
  }

  @override
  void setupParentData(RenderBox child) {
    if (child.parentData is! _MasonryParentData) child.parentData = _MasonryParentData();
  }

  /// Column of each height when filling columns in order, a column ending
  /// before the card that would take it past [limit].
  List<int> _fill(List<double> heights, double limit) {
    final out = <int>[];
    var col = 0;
    var h = 0.0;
    for (final x in heights) {
      final next = h == 0 ? x : h + _gap + x;
      if (h > 0 && next > limit + 0.01) {
        col++;
        h = x;
      } else {
        h = next;
      }
      out.add(col);
    }
    return out;
  }

  @override
  void performLayout() {
    final width = constraints.maxWidth;
    final n = _columns;
    final colWidth = math.max(0.0, (width - _gap * (n - 1)) / n);
    final heights = <double>[];
    for (var c = firstChild; c != null; c = childAfter(c)) {
      c.layout(BoxConstraints.tightFor(width: colWidth), parentUsesSize: true);
      heights.add(c.size.height);
    }

    // Balance like CSS columns: the shortest column height at which the
    // cards, in order, fit in n columns.
    var lo = heights.fold(0.0, math.max);
    var hi = heights.fold(0.0, (a, b) => a + b) + _gap * math.max(0, heights.length - 1);
    if (_fill(heights, lo).lastOrNull case final last? when last < n) hi = lo;
    for (var i = 0; i < 32 && hi - lo > 0.5; i++) {
      final mid = (lo + hi) / 2;
      if ((_fill(heights, mid).lastOrNull ?? 0) < n) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    final placement = _fill(heights, hi);

    final tops = List.filled(n, 0.0);
    var i = 0;
    for (var c = firstChild; c != null; c = childAfter(c), i++) {
      final col = placement[i];
      final x = col * (colWidth + _gap);
      final dx = _textDirection == TextDirection.rtl ? width - x - colWidth : x;
      (c.parentData! as _MasonryParentData).offset = Offset(dx, tops[col]);
      tops[col] += heights[i] + _gap;
    }
    final tallest = tops.fold(0.0, math.max);
    size = constraints.constrain(Size(width, math.max(0, tallest - (heights.isEmpty ? 0 : _gap))));
  }

  @override
  void paint(PaintingContext context, Offset offset) => defaultPaint(context, offset);

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) =>
      defaultHitTestChildren(result, position: position);

  @override
  double computeMinIntrinsicWidth(double height) => 0;

  @override
  double computeMaxIntrinsicWidth(double height) => 0;
}
