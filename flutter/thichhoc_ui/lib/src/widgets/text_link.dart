import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// [ThTextLink] colours.
enum ThTextLinkTone {
  /// Accent: the default link colour.
  accent,

  /// Ink: a quieter link inside running text or on tinted surfaces.
  ink,
}

/// A text-only action that reads as a link: Đổi, Xem tất cả, Điều khoản.
///
/// Takes the ambient text size (so it sits inside body or small text), adds
/// the underline on hover, press and focus, and keeps a 44 tall hit area.
/// [external] adds an "opens outside" icon and hint; opening the URL is the
/// caller's job (`url_launcher`), this package has no plugins.
class ThTextLink extends StatelessWidget {
  const ThTextLink({
    required this.label,
    required this.onPressed,
    this.tone = ThTextLinkTone.accent,
    this.external = false,
    this.externalHint,
    super.key,
  });

  final String label;

  /// null → disabled.
  final VoidCallback? onPressed;
  final ThTextLinkTone tone;
  final bool external;

  /// Read by screen readers when [external]; null = the theme's
  /// `strings.externalLink`.
  final String? externalHint;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final color = tone == ThTextLinkTone.accent ? th.colors.accent : th.colors.ink;
    final ambient = DefaultTextStyle.of(context).style;
    final base = th.text.body.copyWith(
      fontSize: ambient.fontSize,
      height: ambient.height,
      fontWeight: FontWeight.w600,
      color: color,
      decorationColor: color,
    );
    return Pressable(
      onPressed: onPressed,
      semantics: SemanticsProperties(
        link: true,
        label: label,
        hint: external ? (externalHint ?? context.th.strings.externalLink) : null,
      ),
      builder: (context, s) {
        final underline = s.hovered || s.pressed || s.focused;
        final text = Text.rich(
          TextSpan(
            text: label,
            children: [
              if (external)
                WidgetSpan(
                  alignment: PlaceholderAlignment.middle,
                  child: Padding(
                    padding: const EdgeInsetsDirectional.only(start: Sp.x1),
                    // 0.875 em, as in @thichhoc-org/ui, scaled with the text.
                    child: Icon(
                      ThIcons.external,
                      size: MediaQuery.textScalerOf(context).scale((base.fontSize ?? ThText.body.size) * .875),
                      color: color,
                    ),
                  ),
                ),
            ],
          ),
          style: base.copyWith(decoration: underline ? TextDecoration.underline : TextDecoration.none),
        );
        return Opacity(
          opacity: s.enabled ? 1 : Th.disabledOpacity,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: ThSize.hit),
            child: Align(
              widthFactor: 1,
              heightFactor: 1,
              child: FocusRing(visible: s.focused, radius: ThRadius.sm, child: text),
            ),
          ),
        );
      },
    );
  }
}
