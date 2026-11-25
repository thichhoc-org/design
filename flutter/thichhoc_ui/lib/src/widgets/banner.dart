import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'icon_button.dart';

/// [ThBanner] tones.
enum ThBannerTone {
  /// News, a tip: accent-soft.
  info,

  /// Something finished well.
  success,

  /// Needs attention, nothing broken.
  warning,

  /// Something failed or is blocked.
  danger,
}

/// An inline message in the page flow (not floating): tone icon, [title],
/// [body], an optional [action] (a [ThButton] sm or [ThTextLink]) and an
/// optional close button ([onDismiss]). Warning and danger banners are
/// announced when they appear.
class ThBanner extends StatelessWidget {
  const ThBanner({
    this.tone = ThBannerTone.info,
    this.title,
    this.body,
    this.action,
    this.onDismiss,
    this.dismissLabel,
    super.key,
  }) : assert(title != null || body != null, 'A banner needs a title or a body.');

  final ThBannerTone tone;
  final String? title;
  final String? body;

  /// One way out: a small button or a text link.
  final Widget? action;

  /// Shows a close button.
  final VoidCallback? onDismiss;

  /// The close button's accessible name; null = the theme's `strings.close`.
  final String? dismissLabel;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final (Color bg, Color fg, IconData icon) = switch (tone) {
      ThBannerTone.info => (c.accentSoft, c.accent, ThIcons.info),
      ThBannerTone.success => (c.successSoft, c.success, ThIcons.success),
      ThBannerTone.warning => (c.warningSoft, c.warning, ThIcons.warning),
      ThBannerTone.danger => (c.dangerSoft, c.danger, ThIcons.danger),
    };
    final urgent = tone == ThBannerTone.warning || tone == ThBannerTone.danger;
    return Semantics(
      container: true,
      liveRegion: urgent,
      child: Container(
        // Thin outer padding so the close button's 44 hit area fits without
        // growing the banner; icon and text add the rest of the 16.
        padding: EdgeInsetsDirectional.fromSTEB(Sp.x4, Sp.x1, onDismiss == null ? Sp.x4 : Sp.x1 / 2, Sp.x1),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(ThRadius.lg)),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: Sp.x3,
          children: [
            Padding(
              // Centre the icon on the first line (the label style).
              padding: EdgeInsets.only(top: Sp.x3 + (ThText.label.size * ThText.label.lineHeight - ThSize.icon) / 2),
              child: Icon(icon, size: ThSize.icon, color: fg),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: Sp.x3),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  spacing: Sp.x1,
                  children: [
                    if (title case final t?) Text(t, style: th.text.label),
                    if (body case final b?) Text(b, style: th.text.small),
                    if (action case final a?)
                      Padding(
                        padding: const EdgeInsets.only(top: Sp.x1),
                        child: a,
                      ),
                  ],
                ),
              ),
            ),
            if (onDismiss case final dismiss?)
              ThIconButton(
                icon: ThIcons.close,
                label: dismissLabel ?? context.th.strings.close,
                size: ThIconButtonSize.sm,
                onPressed: dismiss,
              ),
          ],
        ),
      ),
    );
  }
}
