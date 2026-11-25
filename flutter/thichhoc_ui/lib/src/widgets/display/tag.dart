import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../icons.dart';
import '../../strings.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../badge.dart';

/// [ThTag] colours: Badge's five tones (`neutral`, `accent`, `success`,
/// `warning`, `danger`).
typedef ThTagTone = ThBadgeTone;

/// A keyword, category or filter chip — React's `Tag`. Spec:
/// docs/components/tag.md.
///
/// A pill with a border in `small` type. [onClose] adds a ✕ button
/// (closable); a non-null [checked] makes the whole tag a toggle
/// (checkable). Not both. A [ThBadge] is the non-interactive status label.
class ThTag extends StatelessWidget {
  const ThTag(
    this.label, {
    this.tone = ThBadgeTone.neutral,
    this.icon,
    this.onClose,
    this.closeLabel,
    this.checked,
    this.onChanged,
    this.enabled = true,
    super.key,
  }) : assert(checked == null || onClose == null, 'A tag is either checkable or closable, not both.');

  final String label;

  /// Ignored when checkable.
  final ThTagTone tone;

  /// Before the text.
  final IconData? icon;

  /// Shows the close button.
  final VoidCallback? onClose;

  /// The close button's name; defaults to the theme's `removeTag`
  /// ("Bỏ {label}").
  final String? closeLabel;

  /// Non-null makes the tag checkable.
  final bool? checked;
  final ValueChanged<bool>? onChanged;
  final bool enabled;

  /// Drawn height: 7 units (28); interactive tags are padded to the 44 hit
  /// area.
  static const height = ThSpace.unit * 7;

  /// The close button's circle: 6 units (24).
  static const closeSize = Sp.x6;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final on = checked;
    if (on != null) {
      final change = onChanged;
      return Pressable(
        onPressed: enabled && change != null ? () => change(!on) : null,
        semantics: SemanticsProperties(button: true, toggled: on, label: label),
        builder: (context, s) {
          final (Color bg, Color edge, Color fg) = on
              ? (c.accent, c.accent, c.onAccent)
              : (s.hovered || s.pressed ? c.paperShade : Th.transparent, c.ruleStrong, c.inkSoft);
          return Opacity(
            opacity: s.enabled ? 1 : Th.disabledOpacity,
            child: HitPad(
              height: height,
              child: FocusRing(
                visible: s.focused,
                radius: ThRadius.pill,
                child: _pill(context, bg: bg, edge: edge, fg: fg, leading: on ? ThIcons.check : icon),
              ),
            ),
          );
        },
      );
    }

    final soft = switch (tone) {
      ThBadgeTone.neutral => (c.paperShade, c.rule, c.inkSoft),
      ThBadgeTone.accent => (c.accentSoft, Th.transparent, c.accent),
      ThBadgeTone.success => (c.successSoft, Th.transparent, c.success),
      ThBadgeTone.warning => (c.warningSoft, Th.transparent, c.warning),
      ThBadgeTone.danger => (c.dangerSoft, Th.transparent, c.danger),
    };
    final (bg, edge, fg) = soft;
    final close = onClose;
    if (close == null) {
      return Opacity(
        opacity: enabled ? 1 : Th.disabledOpacity,
        child: _pill(context, bg: bg, edge: edge, fg: fg, leading: icon),
      );
    }

    // Closable: the pill keeps room at its end for the ✕, and a 44 × 44
    // button centred on the ✕ is laid over it.
    const reserve = ThSize.hit / 2 + closeSize / 2 + Sp.x1;
    const pad = (ThSize.hit - height) / 2;
    return Opacity(
      opacity: enabled ? 1 : Th.disabledOpacity,
      child: Stack(
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(vertical: pad),
            child: _pill(context, bg: bg, edge: edge, fg: fg, leading: icon, endPadding: reserve),
          ),
          PositionedDirectional(
            end: 0,
            top: 0,
            bottom: 0,
            width: ThSize.hit,
            child: Pressable(
              onPressed: enabled ? close : null,
              label: closeLabel ?? thFormat(th.strings.removeTag, {'label': label}),
              builder: (context, s) => Center(
                child: FocusRing(
                  visible: s.focused,
                  radius: ThRadius.pill,
                  circle: true,
                  child: AnimatedContainer(
                    duration: th.duration(ThMotion.durationFast),
                    width: closeSize,
                    height: closeSize,
                    decoration: BoxDecoration(
                      color: s.hovered || s.pressed ? c.rule : Th.transparent,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(ThIcons.close, size: ThSize.iconSm, color: fg),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _pill(
    BuildContext context, {
    required Color bg,
    required Color edge,
    required Color fg,
    IconData? leading,
    double endPadding = Sp.x3,
  }) {
    final th = context.th;
    return AnimatedContainer(
      duration: th.duration(ThMotion.durationFast),
      constraints: const BoxConstraints(minHeight: height),
      padding: EdgeInsetsDirectional.only(start: Sp.x3, end: endPadding),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(ThRadius.pill),
        border: Border.all(color: edge, width: Th.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x1 + Sp.x1 / 2,
        children: [
          if (leading case final i?) Icon(i, size: ThSize.iconSm, color: fg),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: th.text.small.copyWith(color: fg, fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ),
    );
  }
}
