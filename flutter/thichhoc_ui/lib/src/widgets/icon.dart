import 'package:flutter/widgets.dart';

import '../theme.dart';
import '../tokens.g.dart';

/// [ThIcon] sizes: sm [ThSize.iconSm] (16), md [ThSize.icon] (20), lg
/// [ThSize.iconLg] (24).
enum ThIconSize {
  /// Inline with small text.
  sm,

  /// Controls and rows (default).
  md,

  /// Standalone: navigation bars, feature rows, empty states.
  lg;

  /// The size in logical pixels.
  double get dimension => switch (this) {
    ThIconSize.sm => ThSize.iconSm,
    ThIconSize.md => ThSize.icon,
    ThIconSize.lg => ThSize.iconLg,
  };
}

/// [ThIcon] colours. `inherit` takes the ambient [IconTheme] colour (the
/// text or button it sits in), like CSS currentColor.
enum ThIconTone {
  /// The ambient icon colour.
  inherit,

  /// ink-soft.
  soft,

  /// ink-faint.
  faint,

  /// accent.
  accent,

  /// success.
  success,

  /// warning.
  warning,

  /// danger.
  danger,
}

/// One glyph at a token size. The set is Lucide on both platforms
/// (`lucide_icons_flutter` here, `lucide-react` on the web): pass
/// `LucideIcons.bookOpen`. For a glyph that is not a font icon — a brand mark
/// from @thichhoc-org/brand bundled as an image — use [ThIcon.custom].
///
/// Decorative unless it has a [label] (then it is an image with that name).
class ThIcon extends StatelessWidget {
  /// A font glyph, e.g. `LucideIcons.bookOpen`.
  const ThIcon(IconData this.icon, {this.size = ThIconSize.md, this.tone = ThIconTone.inherit, this.label, super.key})
    : child = null;

  /// Any widget, laid out in the icon's square: a brand mark image, a
  /// painted glyph. It is responsible for its own colour.
  const ThIcon.custom({required Widget this.child, this.size = ThIconSize.md, this.label, super.key})
    : icon = null,
      tone = ThIconTone.inherit;

  final IconData? icon;
  final Widget? child;
  final ThIconSize size;
  final ThIconTone tone;

  /// Accessible name. Null: decorative, which is right next to visible text.
  final String? label;

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    final color = switch (tone) {
      ThIconTone.inherit => null,
      ThIconTone.soft => c.inkSoft,
      ThIconTone.faint => c.inkFaint,
      ThIconTone.accent => c.accent,
      ThIconTone.success => c.success,
      ThIconTone.warning => c.warning,
      ThIconTone.danger => c.danger,
    };
    final d = size.dimension;
    final glyph = icon == null ? SizedBox.square(dimension: d, child: child) : Icon(icon, size: d, color: color);
    final name = label;
    if (name == null) return ExcludeSemantics(child: glyph);
    return Semantics(
      image: true,
      label: name,
      child: ExcludeSemantics(child: glyph),
    );
  }
}
