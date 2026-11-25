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

/// A placeholder that pulses where content is loading. Compose several in
/// the layout that is about to appear. Still under reduced motion; hidden
/// from screen readers (announce loading once, on the container).
class ThSkeleton extends StatefulWidget {
  const ThSkeleton({this.shape = ThSkeletonShape.line, this.width, this.height, super.key});

  final ThSkeletonShape shape;

  /// Defaults: line and block fill the width; circle 40.
  final double? width;

  /// Defaults: line = one body line, block 96, circle = [width].
  final double? height;

  @override
  State<ThSkeleton> createState() => _ThSkeletonState();
}

class _ThSkeletonState extends State<ThSkeleton> with SingleTickerProviderStateMixin {
  // One sweep: five slow durations, the same as @thichhoc/ui.
  late final _sweep = AnimationController(vsync: this, duration: ThMotion.durationSlow * 5);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (context.th.reduceMotion) {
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

  @override
  Widget build(BuildContext context) {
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
