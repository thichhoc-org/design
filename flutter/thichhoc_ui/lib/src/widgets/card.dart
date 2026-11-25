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

    Widget surface({bool hovered = false, bool pressed = false, bool focused = false}) {
      final shade = tone == ThCardTone.shade;
      final bg = shade ? (hovered || pressed ? c.accentSoft : c.paperShade) : c.paperCard;
      final edge = shade ? Th.transparent : (hovered || pressed ? c.ruleStrong : c.rule);
      final level = pressed ? 1 : (hovered ? 2 : 1);
      return FocusRing(
        visible: focused,
        radius: ThRadius.lg,
        child: AnimatedContainer(
          duration: th.duration(ThMotion.durationFast),
          padding: EdgeInsets.all(inset),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(ThRadius.lg),
            border: Border.all(color: edge, width: Th.border),
            boxShadow: shade ? null : thShadow(level, dark: th.isDark),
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
      builder: (context, s) => surface(hovered: s.hovered, pressed: s.pressed, focused: s.focused),
    );
  }
}
