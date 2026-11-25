import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// One row of a list: [leading] (avatar, icon) · [title] over [subtitle] ·
/// [trailing] (badge, value, switch) · chevron. At least 56 tall.
///
/// With [onPressed] the whole row is one button whose name is its text; it
/// shows a chevron unless [chevron] is false. [enabled] false dims the row
/// and ignores presses.
class ThListRow extends StatelessWidget {
  const ThListRow({
    required this.title,
    this.subtitle,
    this.leading,
    this.trailing,
    this.onPressed,
    this.chevron,
    this.enabled = true,
    super.key,
  });

  final String title;

  /// Data, not a sentence: an e-mail, a time, a status.
  final String? subtitle;
  final Widget? leading;
  final Widget? trailing;
  final VoidCallback? onPressed;

  /// Show the "opens another screen" chevron. Defaults to `onPressed != null`.
  final bool? chevron;
  final bool enabled;

  /// Minimum row height: 14 space units.
  static const double minHeight = Sp.x14;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final showChevron = chevron ?? onPressed != null;

    Widget row({bool active = false, bool focused = false}) => FocusRing(
      visible: focused,
      radius: ThRadius.md,
      child: AnimatedContainer(
        duration: th.duration(ThMotion.durationFast),
        constraints: const BoxConstraints(minHeight: minHeight),
        padding: const EdgeInsets.symmetric(horizontal: Sp.x4, vertical: Sp.x2),
        decoration: BoxDecoration(
          color: active ? c.paperShade : Th.transparent,
          borderRadius: BorderRadius.circular(ThRadius.md),
        ),
        child: Row(
          spacing: Sp.x3,
          children: [
            if (leading case final l?)
              IconTheme(
                data: IconThemeData(color: c.inkSoft, size: ThSize.icon),
                child: l,
              ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: th.text.body.copyWith(color: c.ink, fontWeight: FontWeight.w500),
                  ),
                  if (subtitle case final s?)
                    Text(
                      s,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: th.text.small.copyWith(color: c.inkFaint),
                    ),
                ],
              ),
            ),
            if (trailing case final t?)
              DefaultTextStyle(
                style: th.text.small.copyWith(color: c.inkSoft),
                child: IconTheme(
                  data: IconThemeData(color: c.inkSoft, size: ThSize.icon),
                  child: t,
                ),
              ),
            if (showChevron)
              ExcludeSemantics(
                child: Icon(ThIcons.chevronRight, size: ThSize.icon, color: c.inkFaint),
              ),
          ],
        ),
      ),
    );

    final press = onPressed;
    if (press == null) {
      return Opacity(opacity: enabled ? 1 : Th.disabledOpacity, child: row());
    }
    return Pressable(
      onPressed: enabled ? press : null,
      mergeChildren: true,
      builder: (context, s) => Opacity(
        opacity: s.enabled ? 1 : Th.disabledOpacity,
        child: row(active: s.pressed || s.hovered, focused: s.focused),
      ),
    );
  }
}
