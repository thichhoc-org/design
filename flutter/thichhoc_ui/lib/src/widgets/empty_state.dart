import 'package:flutter/widgets.dart';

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

/// What a screen or list shows when it has nothing: an [icon], why it is
/// empty ([title]), what to do ([body]) and the [action] that does it.
class ThEmptyState extends StatelessWidget {
  const ThEmptyState({
    required this.title,
    this.icon,
    this.body,
    this.action,
    this.tone = ThEmptyStateTone.neutral,
    super.key,
  });

  /// Defaults to an inbox ([ThIcons.empty]), or an alert for danger.
  final IconData? icon;
  final String title;
  final String? body;

  /// Usually one [ThButton] (sm or md).
  final Widget? action;
  final ThEmptyStateTone tone;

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
        padding: const EdgeInsets.symmetric(horizontal: Sp.x6, vertical: Sp.x8),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: Sp.x14,
              height: Sp.x14,
              decoration: BoxDecoration(color: danger ? c.dangerSoft : c.paperShade, shape: BoxShape.circle),
              child: Icon(glyph, size: ThSize.icon * 1.4, color: danger ? c.danger : c.inkFaint),
            ),
            const SizedBox(height: Sp.x4),
            Semantics(
              header: true,
              child: Text(title, textAlign: TextAlign.center, style: th.text.title),
            ),
            if (body case final b?)
              ConstrainedBox(
                // A narrow measure keeps two short lines instead of one long one.
                constraints: const BoxConstraints(maxWidth: ThSize.appWidth * .75),
                child: Padding(
                  padding: const EdgeInsets.only(top: Sp.x1 + Sp.x1 / 2),
                  child: Text(b, textAlign: TextAlign.center, style: th.text.body),
                ),
              ),
            if (action case final a?)
              Padding(
                padding: const EdgeInsets.only(top: Sp.x5),
                child: a,
              ),
          ],
        ),
      ),
    );
  }
}
