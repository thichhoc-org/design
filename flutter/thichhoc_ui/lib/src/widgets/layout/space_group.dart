import 'package:flutter/widgets.dart';

import '../../foundation/join.dart';
import 'frame.dart';

/// Direction of a [ThSpaceGroup].
enum ThSpaceDirection {
  /// Controls in a row. The default.
  horizontal,

  /// One under another, each as wide as the widest.
  vertical,
}

/// Cross-axis alignment of a [ThSpaceGroup]'s controls.
enum ThSpaceAlign { start, center, end, baseline }

/// Inline spacing of controls, or — [compact] — one joined group: no gap,
/// shared borders, only the outer corners rounded (a button group, a field
/// with its button). [ThButton] and [ThTextField] square their inner corners
/// inside it. React: `Space` (Flutter's `ThSpace` is the spacing token
/// class). Spec: docs/components/space.md.
///
/// A child wrapped in [Expanded] or [Flexible] keeps its flex in a
/// horizontal compact group: `Expanded(child: ThTextField(...))`.
class ThSpaceGroup extends StatelessWidget {
  const ThSpaceGroup({
    required this.children,
    this.direction = ThSpaceDirection.horizontal,
    this.gap = ThGap.sm,
    this.align,
    this.wrap = true,
    this.compact = false,
    this.label,
    super.key,
  });

  final List<Widget> children;
  final ThSpaceDirection direction;

  /// Ignored when [compact].
  final ThGap gap;

  /// Horizontal default [ThSpaceAlign.center]; [ThSpaceAlign.end] when
  /// compact, so a labelled field and its button share their bottom edge.
  /// Vertical default: every control as wide as the widest.
  final ThSpaceAlign? align;

  /// Wrap onto new lines when the row is full (horizontal, not compact).
  final bool wrap;
  final bool compact;

  /// Name of a compact group for screen readers ("Chế độ xem").
  final String? label;

  bool get _vertical => direction == ThSpaceDirection.vertical;

  @override
  Widget build(BuildContext context) {
    final cross = switch (align ?? (_vertical ? null : (compact ? ThSpaceAlign.end : ThSpaceAlign.center))) {
      null => CrossAxisAlignment.stretch,
      ThSpaceAlign.start => CrossAxisAlignment.start,
      ThSpaceAlign.center => CrossAxisAlignment.center,
      ThSpaceAlign.end => CrossAxisAlignment.end,
      ThSpaceAlign.baseline => CrossAxisAlignment.baseline,
    };
    final baseline = cross == CrossAxisAlignment.baseline ? TextBaseline.alphabetic : null;

    if (!compact) {
      if (_vertical) {
        return IntrinsicWidth(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: cross,
            spacing: gap.value,
            children: children,
          ),
        );
      }
      if (wrap) {
        return Wrap(
          spacing: gap.value,
          runSpacing: gap.value,
          crossAxisAlignment: switch (cross) {
            CrossAxisAlignment.end => WrapCrossAlignment.end,
            CrossAxisAlignment.start || CrossAxisAlignment.baseline => WrapCrossAlignment.start,
            _ => WrapCrossAlignment.center,
          },
          children: children,
        );
      }
      return Row(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: cross,
        textBaseline: baseline,
        spacing: gap.value,
        children: children,
      );
    }

    final axis = _vertical ? Axis.vertical : Axis.horizontal;
    Widget join(int i, Widget child) {
      final last = i == children.length - 1;
      final scoped = ThJoin(axis: axis, first: i == 0, last: last, child: child);
      return last ? scoped : JoinOverlap(axis: axis, child: scoped);
    }

    final joined = [
      for (final (i, child) in children.indexed)
        if (child is Flexible)
          Flexible(flex: child.flex, fit: child.fit, child: join(i, child.child))
        else
          join(i, child),
    ];
    final group = _vertical
        ? IntrinsicWidth(
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: cross, children: joined),
          )
        : Row(
            mainAxisSize: children.any((c) => c is Flexible) ? MainAxisSize.max : MainAxisSize.min,
            crossAxisAlignment: cross,
            textBaseline: baseline,
            children: joined,
          );
    return Semantics(container: true, explicitChildNodes: true, label: label, child: group);
  }
}
