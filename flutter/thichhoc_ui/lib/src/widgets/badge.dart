import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// [ThBadge] colours.
enum ThBadgeTone {
  /// A plain label.
  neutral,

  /// Brand accent: new, featured, selected.
  accent,

  /// Done, correct, paid.
  success,

  /// Pending, expiring.
  warning,

  /// Failed, overdue, wrong.
  danger,
}

/// [ThBadge] weight.
enum ThBadgeEmphasis {
  /// Tinted background, coloured text. The default.
  soft,

  /// Filled background, contrasting text — for the one badge that must stand
  /// out.
  solid,
}

/// A short status label: caption type, radius sm. Every tone/emphasis pair
/// is a contrast-checked token pair.
class ThBadge extends StatelessWidget {
  const ThBadge(
    this.label, {
    this.tone = ThBadgeTone.neutral,
    this.emphasis = ThBadgeEmphasis.soft,
    this.icon,
    super.key,
  });

  final String label;
  final ThBadgeTone tone;
  final ThBadgeEmphasis emphasis;

  /// Optional glyph before the label.
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final soft = emphasis == ThBadgeEmphasis.soft;
    final (Color bg, Color fg) = switch (tone) {
      ThBadgeTone.neutral => soft ? (c.paperShade, c.inkSoft) : (c.ink, c.paper),
      ThBadgeTone.accent => soft ? (c.accentSoft, c.accent) : (c.accent, c.onAccent),
      ThBadgeTone.success => soft ? (c.successSoft, c.success) : (c.success, c.onAccent),
      ThBadgeTone.warning => soft ? (c.warningSoft, c.warning) : (c.warning, c.onAccent),
      ThBadgeTone.danger => soft ? (c.dangerSoft, c.danger) : (c.danger, c.onAccent),
    };
    final style = th.text.caption.copyWith(color: fg);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: Sp.x2, vertical: Sp.x1 / 2),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(ThRadius.sm)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x1,
        children: [
          if (icon case final i?) Icon(i, size: ThText.caption.size, color: fg),
          Flexible(
            child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: style),
          ),
        ],
      ),
    );
  }
}
