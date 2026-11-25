import 'package:flutter/widgets.dart';

import 'frame.dart';

/// Cross-axis alignment of a [ThStack]'s children.
enum ThStackAlign {
  start,
  center,
  end,

  /// Every child as wide as the stack. The default.
  stretch,
}

/// Cross-axis alignment of a [ThCluster]'s children. A wrapping cluster
/// (Flutter's [Wrap]) aligns [baseline] and [stretch] as [start].
enum ThClusterAlign { start, center, end, baseline, stretch }

/// Main-axis distribution of a [ThCluster]'s children. [between] pushes the
/// ends apart.
enum ThClusterJustify { start, center, end, between }

/// Vertical flow with a gap from the space scale. Spec:
/// docs/components/stack.md.
class ThStack extends StatelessWidget {
  const ThStack({required this.children, this.gap = ThGap.md, this.align = ThStackAlign.stretch, super.key});

  final List<Widget> children;
  final ThGap gap;
  final ThStackAlign align;

  @override
  Widget build(BuildContext context) => Column(
    mainAxisSize: MainAxisSize.min,
    spacing: gap.value,
    crossAxisAlignment: switch (align) {
      ThStackAlign.start => CrossAxisAlignment.start,
      ThStackAlign.center => CrossAxisAlignment.center,
      ThStackAlign.end => CrossAxisAlignment.end,
      ThStackAlign.stretch => CrossAxisAlignment.stretch,
    },
    children: children,
  );
}

/// A row that wraps: buttons, badges, tags. With [wrap] off it is one line
/// and children shrink (wrap them in [Flexible]). Spec:
/// docs/components/stack.md.
class ThCluster extends StatelessWidget {
  const ThCluster({
    required this.children,
    this.gap = ThGap.md,
    this.align = ThClusterAlign.center,
    this.justify = ThClusterJustify.start,
    this.wrap = true,
    super.key,
  });

  final List<Widget> children;
  final ThGap gap;
  final ThClusterAlign align;
  final ThClusterJustify justify;
  final bool wrap;

  @override
  Widget build(BuildContext context) {
    if (wrap) {
      return Wrap(
        spacing: gap.value,
        runSpacing: gap.value,
        alignment: switch (justify) {
          ThClusterJustify.start => WrapAlignment.start,
          ThClusterJustify.center => WrapAlignment.center,
          ThClusterJustify.end => WrapAlignment.end,
          ThClusterJustify.between => WrapAlignment.spaceBetween,
        },
        crossAxisAlignment: switch (align) {
          ThClusterAlign.center => WrapCrossAlignment.center,
          ThClusterAlign.end => WrapCrossAlignment.end,
          _ => WrapCrossAlignment.start,
        },
        children: children,
      );
    }
    return Row(
      spacing: gap.value,
      mainAxisAlignment: switch (justify) {
        ThClusterJustify.start => MainAxisAlignment.start,
        ThClusterJustify.center => MainAxisAlignment.center,
        ThClusterJustify.end => MainAxisAlignment.end,
        ThClusterJustify.between => MainAxisAlignment.spaceBetween,
      },
      crossAxisAlignment: switch (align) {
        ThClusterAlign.start => CrossAxisAlignment.start,
        ThClusterAlign.center => CrossAxisAlignment.center,
        ThClusterAlign.end => CrossAxisAlignment.end,
        ThClusterAlign.baseline => CrossAxisAlignment.baseline,
        ThClusterAlign.stretch => CrossAxisAlignment.stretch,
      },
      textBaseline: align == ThClusterAlign.baseline ? TextBaseline.alphabetic : null,
      children: children,
    );
  }
}
