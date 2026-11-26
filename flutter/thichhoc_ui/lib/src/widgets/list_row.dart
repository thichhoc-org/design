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
///
/// [description] and [meta] (Ant's item meta) grow the row; [leading] and
/// [trailing] then align to the top.
class ThListRow extends StatelessWidget {
  const ThListRow({
    required this.title,
    this.subtitle,
    this.leading,
    this.trailing,
    this.onPressed,
    this.chevron = false,
    this.enabled = true,
    this.description,
    this.meta = const [],
    super.key,
  });

  final String title;

  /// Data, not a sentence: an e-mail, a time, a status.
  final String? subtitle;
  final Widget? leading;
  final Widget? trailing;
  final VoidCallback? onPressed;

  /// Show the "opens another screen" chevron.
  final bool chevron;
  final bool enabled;

  /// A sentence under the title and subtitle (`small`, `inkSoft`, wraps).
  final String? description;

  /// A row under the text — tags, badges, a time — wrapping, 2 units apart.
  final List<Widget> meta;

  /// Minimum row height: 14 space units.
  /// The comfortable minimum height; compact density uses
  /// `context.th.sizes.row`.
  static const double minHeight = ThSize.row;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final tall = description != null || meta.isNotEmpty;

    Widget row({bool active = false, bool focused = false}) => FocusRing(
      visible: focused,
      radius: 0,
      inside: true,
      child: AnimatedContainer(
        duration: th.duration(ThMotion.durationFast),
        constraints: BoxConstraints(minHeight: th.sizes.row),
        padding: EdgeInsets.symmetric(horizontal: th.sizes.inset, vertical: Sp.x2),
        color: active ? c.paperShade : Th.transparent,
        child: Row(
          spacing: Sp.x3,
          crossAxisAlignment: tall ? CrossAxisAlignment.start : CrossAxisAlignment.center,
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
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: th.text.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                  ),
                  if (subtitle case final s?)
                    Text(
                      s,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: th.text.small.copyWith(color: c.inkFaint),
                    ),
                  if (description case final d?) Text(d, style: th.text.small.copyWith(color: c.inkSoft)),
                  if (meta.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: Sp.x1),
                      child: DefaultTextStyle.merge(
                        style: th.text.caption.copyWith(color: c.inkFaint),
                        child: Wrap(
                          spacing: Sp.x2,
                          runSpacing: Sp.x1,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: meta,
                        ),
                      ),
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
            if (chevron)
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
