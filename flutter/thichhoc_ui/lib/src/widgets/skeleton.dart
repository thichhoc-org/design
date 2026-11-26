import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// [ThSkeleton] shapes.
enum ThSkeletonShape {
  /// One line of body text: body height, radius sm.
  line,

  /// A box (image, card): radius md.
  block,

  /// An avatar.
  circle,
}

/// Whole loading layouts of [ThSkeleton.preset].
enum ThSkeletonPreset {
  /// An avatar circle beside lines of text (a list row, a comment).
  avatar,

  /// A block (an image) above lines of text.
  card,

  /// A header row and rows of cells, rule lines between.
  table,
}

/// A placeholder that pulses where content is loading. Compose several in
/// the layout that is about to appear. Still under reduced motion; hidden
/// from screen readers (announce loading once, on the container).
///
/// [ThSkeleton.preset] is a whole loading layout, and is itself the loading
/// region: a live region named [label].
class ThSkeleton extends StatefulWidget {
  const ThSkeleton({this.shape = ThSkeletonShape.line, this.width, this.height, super.key})
    : preset = null,
      lines = null,
      rows = 5,
      columns = 4,
      label = null;

  /// A whole loading layout. [lines]: text lines of [ThSkeletonPreset.avatar]
  /// (default 2) and [ThSkeletonPreset.card] (default 3), the last 60 %
  /// wide; [rows] and [columns]: the [ThSkeletonPreset.table] body. [label]
  /// names the region; null = the theme's `strings.loading`.
  const ThSkeleton.preset(
    ThSkeletonPreset this.preset, {
    this.lines,
    this.rows = 5,
    this.columns = 4,
    this.label,
    super.key,
  }) : shape = ThSkeletonShape.line,
       width = null,
       height = null;

  /// The preset layout; null for a single shape.
  final ThSkeletonPreset? preset;

  /// Preset text lines.
  final int? lines;

  /// Table preset rows (under the header).
  final int rows;

  /// Table preset columns.
  final int columns;

  /// Preset region name.
  final String? label;

  final ThSkeletonShape shape;

  /// Defaults: line and block fill the width; circle 40.
  final double? width;

  /// Defaults: line = one body line, block 96, circle = [width].
  final double? height;

  @override
  State<ThSkeleton> createState() => _ThSkeletonState();
}

class _ThSkeletonState extends State<ThSkeleton> with SingleTickerProviderStateMixin {
  // One sweep: five slow durations, the same as @thichhoc-org/ui.
  late final _sweep = AnimationController(vsync: this, duration: ThMotion.durationSlow * 5);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // A preset is made of skeletons that sweep on their own.
    if (context.th.reduceMotion || widget.preset != null) {
      _sweep
        ..stop()
        ..value = 0;
    } else if (!_sweep.isAnimating) {
      _sweep.repeat();
    }
  }

  @override
  void dispose() {
    _sweep.dispose();
    super.dispose();
  }

  /// Lines of text, the last 60 % wide.
  static Widget _lines(int count) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    mainAxisSize: MainAxisSize.min,
    spacing: Sp.x2,
    children: [
      for (var i = 0; i < count; i++)
        FractionallySizedBox(widthFactor: i == count - 1 && count > 1 ? .6 : 1, child: const ThSkeleton()),
    ],
  );

  Widget _preset(BuildContext context, ThSkeletonPreset preset) {
    final th = context.th;
    final layout = switch (preset) {
      ThSkeletonPreset.avatar => Row(
        spacing: Sp.x3,
        children: [
          const ThSkeleton(shape: ThSkeletonShape.circle),
          Expanded(child: _lines(widget.lines ?? 2)),
        ],
      ),
      ThSkeletonPreset.card => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x3,
        children: [const ThSkeleton(shape: ThSkeletonShape.block), _lines(widget.lines ?? 3)],
      ),
      ThSkeletonPreset.table => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var r = 0; r <= widget.rows; r++)
            DecoratedBox(
              decoration: BoxDecoration(
                border: r == widget.rows
                    ? null
                    : Border(bottom: BorderSide(color: th.colors.rule, width: Th.border)),
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: Sp.x3),
                child: Row(
                  spacing: Sp.x4,
                  children: [
                    for (var col = 0; col < widget.columns; col++)
                      Expanded(
                        child: Align(
                          alignment: AlignmentDirectional.centerStart,
                          // The header row is full; body cells vary so it reads as data.
                          child: FractionallySizedBox(
                            widthFactor: r == 0 ? .7 : const [1.0, .7, .5][(r + col) % 3],
                            child: const ThSkeleton(),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
        ],
      ),
    };
    return Semantics(
      container: true,
      liveRegion: true,
      label: widget.label ?? th.strings.loading,
      child: ExcludeSemantics(child: layout),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (widget.preset case final preset?) return _preset(context, preset);
    final th = context.th;
    final c = th.colors;
    final (double? w, double h, BorderRadius? radius) = switch (widget.shape) {
      ThSkeletonShape.line => (widget.width, widget.height ?? ThText.body.size, BorderRadius.circular(ThRadius.sm)),
      ThSkeletonShape.block => (widget.width, widget.height ?? Sp.x8 * 3, BorderRadius.circular(ThRadius.lg)),
      ThSkeletonShape.circle => (widget.width ?? Sp.x10, widget.height ?? widget.width ?? Sp.x10, null),
    };
    return ExcludeSemantics(
      child: AnimatedBuilder(
        animation: _sweep,
        builder: (context, _) {
          // The CSS shimmer: a paper-shade → rule → paper-shade band on a
          // background twice the box's width, sliding from one box-width left
          // of the box to one box-width right. In Alignment units the box is
          // 2 wide, so the background is 4 wide and its left edge runs -3 → 1.
          final left = -3 + 4 * ThMotion.easeStandard.transform(_sweep.value);
          final still = th.reduceMotion;
          return Container(
            width: w,
            height: h,
            decoration: BoxDecoration(
              color: c.paperShade,
              gradient: still
                  ? null
                  : LinearGradient(
                      begin: Alignment(left, 0),
                      end: Alignment(left + 4, 0),
                      colors: [c.paperShade, c.rule, c.paperShade],
                      stops: const [.25, .5, .75],
                    ),
              borderRadius: radius,
              shape: radius == null ? BoxShape.circle : BoxShape.rectangle,
            ),
          );
        },
      ),
    );
  }
}
