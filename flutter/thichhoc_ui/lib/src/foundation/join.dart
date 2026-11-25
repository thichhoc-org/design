import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

import 'metrics.dart';

/// Where a control sits in a compact [ThSpaceGroup]: the group puts one
/// above each child; [ThButton] and [ThTextField] read it to square their
/// inner corners. Not exported.
class ThJoin extends InheritedWidget {
  const ThJoin({required this.axis, required this.first, required this.last, required super.child, super.key});

  /// The group's direction.
  final Axis axis;

  /// The first control: keeps its leading corners.
  final bool first;

  /// The last control: keeps its trailing corners.
  final bool last;

  static ThJoin? maybeOf(BuildContext context) => context.dependOnInheritedWidgetOfExactType<ThJoin>();

  /// [radius] on the corners that stay round: all of them outside a group,
  /// only the outer ones inside.
  static BorderRadiusGeometry radius(BuildContext context, double radius) {
    final join = maybeOf(context);
    final r = Radius.circular(radius);
    if (join == null) return BorderRadius.all(r);
    if (join.axis == Axis.horizontal) {
      return BorderRadiusDirectional.horizontal(start: join.first ? r : Radius.zero, end: join.last ? r : Radius.zero);
    }
    return BorderRadius.vertical(top: join.first ? r : Radius.zero, bottom: join.last ? r : Radius.zero);
  }

  @override
  bool updateShouldNotify(ThJoin old) => old.axis != axis || old.first != first || old.last != last;
}

/// Lays [child] out one border width longer along [axis] than it reports, so
/// the next control in a compact group covers its trailing border: two
/// borders never sit side by side.
class JoinOverlap extends SingleChildRenderObjectWidget {
  const JoinOverlap({required this.axis, required super.child, super.key});

  final Axis axis;

  @override
  RenderObject createRenderObject(BuildContext context) =>
      _RenderJoinOverlap(axis, Directionality.maybeOf(context) ?? TextDirection.ltr);

  @override
  void updateRenderObject(BuildContext context, RenderObject renderObject) {
    (renderObject as _RenderJoinOverlap)
      ..axis = axis
      ..textDirection = Directionality.maybeOf(context) ?? TextDirection.ltr;
  }
}

class _RenderJoinOverlap extends RenderProxyBox {
  _RenderJoinOverlap(this._axis, this._textDirection);

  Axis _axis;
  set axis(Axis v) {
    if (v == _axis) return;
    _axis = v;
    markNeedsLayout();
  }

  TextDirection _textDirection;
  set textDirection(TextDirection v) {
    if (v == _textDirection) return;
    _textDirection = v;
    markNeedsPaint();
  }

  static const _overlap = Th.border;

  bool get _horizontal => _axis == Axis.horizontal;

  @override
  void performLayout() {
    final c = constraints;
    final grown = _horizontal
        ? c.copyWith(minWidth: c.minWidth + _overlap, maxWidth: c.hasBoundedWidth ? c.maxWidth + _overlap : c.maxWidth)
        : c.copyWith(
            minHeight: c.minHeight + _overlap,
            maxHeight: c.hasBoundedHeight ? c.maxHeight + _overlap : c.maxHeight,
          );
    final child = this.child!..layout(grown, parentUsesSize: true);
    final s = child.size;
    size = c.constrain(_horizontal ? Size(s.width - _overlap, s.height) : Size(s.width, s.height - _overlap));
  }

  // In right-to-left the trailing edge is on the left: paint shifted so the
  // overflow falls under the next control there too.
  Offset get _shift => _horizontal && _textDirection == TextDirection.rtl ? const Offset(-_overlap, 0) : Offset.zero;

  @override
  void paint(PaintingContext context, Offset offset) {
    if (child != null) context.paintChild(child!, offset + _shift);
  }

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) {
    final c = child;
    if (c == null) return false;
    return result.addWithPaintOffset(
      offset: _shift,
      position: position,
      hitTest: (result, transformed) => c.hitTest(result, position: transformed),
    );
  }

  @override
  void applyPaintTransform(RenderBox child, Matrix4 transform) =>
      transform.translateByDouble(_shift.dx, _shift.dy, 0, 1);
}
