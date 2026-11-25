import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// [ThCard] inner padding: md 16, lg 24.
enum ThCardPadding {
  /// 16.
  md,

  /// 24.
  lg,
}

/// [ThCard] surface.
enum ThCardTone {
  /// `paperCard` with a `rule` border and elevation 1 in light. The default.
  card,

  /// `paperShade`, flat: a featured or grouped block.
  shade,
}

/// A surface that groups related content. With [onPressed] the whole card is
/// one button (interactive): it tints on hover / press, lifts in light mode
/// and reads its content as the button's name (or [semanticLabel]).
class ThCard extends StatelessWidget {
  const ThCard({
    required this.child,
    this.padding = ThCardPadding.md,
    this.tone = ThCardTone.card,
    this.onPressed,
    this.semanticLabel,
    super.key,
  });

  final Widget child;
  final ThCardPadding padding;
  final ThCardTone tone;

  /// Makes the whole card pressable.
  final VoidCallback? onPressed;

  /// The button's name when the content does not say it well.
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final inset = padding == ThCardPadding.md ? Sp.x4 : Sp.x6;

    Widget surface({bool active = false, bool focused = false}) {
      final shade = tone == ThCardTone.shade;
      final bg = switch ((shade, active)) {
        (false, false) => c.paperCard,
        (false, true) => Color.alphaBlend(c.paperShade.withValues(alpha: .5), c.paperCard),
        (true, false) => c.paperShade,
        (true, true) => c.rule,
      };
      return FocusRing(
        visible: focused,
        radius: ThRadius.lg,
        child: AnimatedContainer(
          duration: th.duration(ThMotion.durationFast),
          padding: EdgeInsets.all(inset),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(ThRadius.lg),
            border: shade ? null : Border.all(color: c.rule, width: Th.border),
            boxShadow: shade ? null : thShadow(active ? 2 : 1, dark: th.isDark),
          ),
          child: child,
        ),
      );
    }

    final press = onPressed;
    if (press == null) return surface();
    return Pressable(
      onPressed: press,
      mergeChildren: semanticLabel == null,
      label: semanticLabel,
      builder: (context, s) => surface(active: s.hovered || s.pressed, focused: s.focused),
    );
  }
}
