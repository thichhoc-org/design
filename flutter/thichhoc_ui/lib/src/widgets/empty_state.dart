import 'package:flutter/widgets.dart';

import '../foundation/illustration.dart';
import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// [ThEmptyState] tones.
enum ThEmptyStateTone {
  /// Nothing here yet.
  neutral,

  /// Loading failed: the same layout as an error state. Announced.
  danger,
}

/// The brand drawings a [ThEmptyState] can show instead of its icon tile —
/// the same values as React's `illustration`.
enum ThEmptyStateIllustration {
  /// Nothing here yet: an open box with the daisy in it.
  empty,

  /// No search or filter results: two cards under a lens.
  search,

  /// No messages or notifications: an open, empty envelope.
  inbox,

  /// No connection: a struck-out cloud.
  offline;

  /// The bundled drawing (flutter/thichhoc_ui/assets/illustrations).
  String get asset => 'assets/illustrations/empty_$name.svg';
}

/// What a screen or list shows when it has nothing: an [icon], why it is
/// empty ([title]), what to do ([body]) and the [action] that does it.
class ThEmptyState extends StatelessWidget {
  const ThEmptyState({
    required this.title,
    this.icon,
    this.body,
    this.action,
    this.tone = ThEmptyStateTone.neutral,
    this.illustration,
    super.key,
  });

  /// Defaults to an inbox ([ThIcons.empty]), or an alert for danger.
  final IconData? icon;
  final String title;
  final String? body;

  /// Usually one [ThButton] (sm or md).
  final Widget? action;
  final ThEmptyStateTone tone;

  /// A brand drawing in place of the icon tile ([icon] is then ignored).
  final ThEmptyStateIllustration? illustration;

  /// On-screen size of an [illustration]: the 200 × 160 canvas at 0.8.
  static const illustrationSize = Size(ThSpace.unit * 40, ThSpace.unit * 32);

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final danger = tone == ThEmptyStateTone.danger;
    final glyph = icon ?? (danger ? ThIcons.danger : ThIcons.empty);
    return Semantics(
      container: true,
      liveRegion: danger,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: Sp.x4, vertical: Sp.x10),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          spacing: Sp.x2,
          children: [
            if (illustration case final art?)
              Padding(
                padding: const EdgeInsets.only(bottom: Sp.x2),
                child: ExcludeSemantics(
                  child: ThemedIllustration(art.asset, width: illustrationSize.width, height: illustrationSize.height),
                ),
              )
            else
              Container(
                width: Sp.x14,
                height: Sp.x14,
                margin: const EdgeInsets.only(bottom: Sp.x2),
                decoration: BoxDecoration(
                  color: danger ? c.dangerSoft : c.paperShade,
                  borderRadius: BorderRadius.circular(ThRadius.lg),
                ),
                child: Icon(glyph, size: ThSize.icon, color: danger ? c.danger : c.inkSoft),
              ),
            Semantics(
              header: true,
              child: Text(title, textAlign: TextAlign.center, style: th.text.title),
            ),
            if (body case final b?)
              ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: ThSize.appWidth),
                child: Text(b, textAlign: TextAlign.center, style: th.text.small),
              ),
            if (action case final a?)
              Padding(
                padding: const EdgeInsets.only(top: Sp.x3),
                child: a,
              ),
          ],
        ),
      ),
    );
  }
}
