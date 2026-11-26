import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'icon_button.dart';
import 'layout/frame.dart';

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

/// Where closed [ThBanner]s with a `dismissKey` are remembered — React's
/// `bannerDismissals` (localStorage). The default, [ThMemoryDismissals],
/// forgets them when the app restarts; for a memory that survives, implement
/// this over your storage (read synchronously, e.g. a preloaded
/// SharedPreferences cache) and assign it to [ThBanner.dismissals] at
/// start-up.
abstract class ThDismissals extends ChangeNotifier {
  /// Whether the banner with [key] was closed.
  bool contains(String key);

  /// Remember that the banner with [key] was closed.
  void add(String key);

  /// Forget it: the banner shows again.
  void remove(String key);
}

/// [ThDismissals] for the app's lifetime.
class ThMemoryDismissals extends ThDismissals {
  final _keys = <String>{};

  @override
  bool contains(String key) => _keys.contains(key);

  @override
  void add(String key) {
    if (_keys.add(key)) notifyListeners();
  }

  @override
  void remove(String key) {
    if (_keys.remove(key)) notifyListeners();
  }
}

/// An inline message in the page flow (not floating): tone icon, [title],
/// [body], an optional [action] (a [ThButton] sm or [ThTextLink]) and an
/// optional close button ([onDismiss]). Warning and danger banners are
/// announced when they appear.
///
/// [fullWidth] makes it a page banner: edge to edge at the top of a page,
/// square corners, a rule line under it, content on the page frame.
/// [dismissKey] makes it closable with memory: once closed, a banner with
/// that key no longer builds (see [ThBanner.dismissals]).
class ThBanner extends StatefulWidget {
  const ThBanner({
    this.tone = ThBannerTone.info,
    this.title,
    this.body,
    this.action,
    this.onDismiss,
    this.dismissLabel,
    this.fullWidth = false,
    this.dismissKey,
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

  /// A page banner: full width, square corners, a rule line under it, the
  /// content on the page frame.
  final bool fullWidth;

  /// Closable with memory: shows the close button; once closed the banner
  /// is remembered in [dismissals] and no longer builds. [onDismiss] still
  /// runs.
  final String? dismissKey;

  /// Where closed banners are remembered; in-memory unless the app plugs in
  /// its own storage.
  static ThDismissals dismissals = ThMemoryDismissals();

  @override
  State<ThBanner> createState() => _ThBannerState();
}

class _ThBannerState extends State<ThBanner> {
  ThDismissals? _store;

  void _listen() {
    final next = widget.dismissKey == null ? null : ThBanner.dismissals;
    if (identical(next, _store)) return;
    _store?.removeListener(_changed);
    _store = next?..addListener(_changed);
  }

  void _changed() => setState(() {});

  @override
  void initState() {
    super.initState();
    _listen();
  }

  @override
  void didUpdateWidget(ThBanner old) {
    super.didUpdateWidget(old);
    _listen();
  }

  @override
  void dispose() {
    _store?.removeListener(_changed);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final key = widget.dismissKey;
    if (key != null && ThBanner.dismissals.contains(key)) return const SizedBox.shrink();
    final VoidCallback? dismiss = key == null
        ? widget.onDismiss
        : () {
            ThBanner.dismissals.add(key);
            widget.onDismiss?.call();
          };
    final tone = widget.tone;
    final title = widget.title;
    final body = widget.body;
    final action = widget.action;
    final dismissLabel = widget.dismissLabel;
    final th = context.th;
    final c = th.colors;
    final (Color bg, Color fg, IconData icon) = switch (tone) {
      ThBannerTone.info => (c.accentSoft, c.accent, ThIcons.info),
      ThBannerTone.success => (c.successSoft, c.success, ThIcons.success),
      ThBannerTone.warning => (c.warningSoft, c.warning, ThIcons.warning),
      ThBannerTone.danger => (c.dangerSoft, c.danger, ThIcons.danger),
    };
    final urgent = tone == ThBannerTone.warning || tone == ThBannerTone.danger;
    final row = Row(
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
        if (dismiss != null)
          ThIconButton(
            icon: ThIcons.close,
            label: dismissLabel ?? context.th.strings.close,
            size: ThIconButtonSize.sm,
            onPressed: dismiss,
          ),
      ],
    );
    final Widget box;
    if (widget.fullWidth) {
      // The page frame: the content edge lines up with the page's.
      box = DecoratedBox(
        decoration: BoxDecoration(
          color: bg,
          border: Border(bottom: BorderSide(color: c.rule, width: Th.border)),
        ),
        child: Builder(
          builder: (context) {
            final gutter = thPageGutter(MediaQuery.sizeOf(context).width);
            return Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: ThSize.pageWidth),
                child: Padding(
                  padding: EdgeInsetsDirectional.fromSTEB(gutter, Sp.x1, dismiss == null ? gutter : gutter - Sp.x2, Sp.x1),
                  child: row,
                ),
              ),
            );
          },
        ),
      );
    } else {
      box = Container(
        // Thin outer padding so the close button's 44 hit area fits without
        // growing the banner; icon and text add the rest of the 16.
        padding: EdgeInsetsDirectional.fromSTEB(Sp.x4, Sp.x1, dismiss == null ? Sp.x4 : Sp.x1 / 2, Sp.x1),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(ThRadius.lg)),
        child: row,
      );
    }
    return Semantics(container: true, liveRegion: urgent, child: box);
  }
}
