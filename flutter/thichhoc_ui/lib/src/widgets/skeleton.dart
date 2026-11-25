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
  // One breath: four slow durations each way.
  late final _pulse = AnimationController(vsync: this, duration: ThMotion.durationSlow * 4);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (context.th.reduceMotion) {
      _pulse
        ..stop()
        ..value = 0;
    } else if (!_pulse.isAnimating) {
      _pulse.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    final (double? w, double h, BorderRadius? radius) = switch (widget.shape) {
      ThSkeletonShape.line => (widget.width, widget.height ?? ThText.body.size, BorderRadius.circular(ThRadius.sm / 2)),
      ThSkeletonShape.block => (widget.width, widget.height ?? Sp.x8 * 3, BorderRadius.circular(ThRadius.md)),
      ThSkeletonShape.circle => (widget.width ?? Sp.x10, widget.height ?? widget.width ?? Sp.x10, null),
    };
    return ExcludeSemantics(
      child: AnimatedBuilder(
        animation: _pulse,
        builder: (context, _) => Container(
          width: w,
          height: h,
          decoration: BoxDecoration(
            color: Color.lerp(c.paperShade, c.rule, ThMotion.easeStandard.transform(_pulse.value)),
            borderRadius: radius,
            shape: radius == null ? BoxShape.circle : BoxShape.rectangle,
          ),
        ),
      ),
    );
  }
}
