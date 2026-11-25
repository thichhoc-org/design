import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// A modal card for a short task that needs full attention: confirm, rename,
/// pick one thing. Open it with [ThDialog.show].
///
/// [title] · [body] (and/or a custom [content]) · [actions] (one or two
/// [ThButton]s, the primary last), aligned to the end. The route traps
/// focus; when [dismissible], a tap on the scrim, Esc or the system back
/// closes it.
class ThDialog extends StatelessWidget {
  const ThDialog({required this.title, this.body, this.content, this.actions = const [], super.key});

  final String title;
  final String? body;

  /// Anything under [body]: a text field, a list.
  final Widget? content;
  final List<Widget> actions;

  /// Opens a dialog above everything and completes with the value passed to
  /// `Navigator.pop` (e.g. `true` from the confirm button).
  ///
  /// [dismissible] false blocks the scrim, Esc and system back (while saving,
  /// say). [barrierLabel] names the scrim for screen readers.
  static Future<T?> show<T>(
    BuildContext context, {
    required String title,
    String? body,
    Widget? content,
    List<Widget> Function(BuildContext context)? actions,
    bool dismissible = true,
    String barrierLabel = 'Đóng',
  }) {
    final th = context.th;
    return showGeneralDialog<T>(
      context: context,
      barrierDismissible: dismissible,
      barrierLabel: barrierLabel,
      barrierColor: th.colors.scrim.withValues(alpha: Th.scrimOpacity),
      transitionDuration: th.duration(ThMotion.durationSlow),
      pageBuilder: (context, _, _) => PopScope(
        canPop: dismissible,
        child: ThDialog(title: title, body: body, content: content, actions: actions?.call(context) ?? const []),
      ),
      transitionBuilder: (context, animation, _, child) {
        final a = CurvedAnimation(parent: animation, curve: ThMotion.easeEnter, reverseCurve: ThMotion.easeExit);
        return FadeTransition(
          opacity: a,
          child: ScaleTransition(scale: Tween(begin: .96, end: 1.0).animate(a), child: child),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return SafeArea(
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(ThSpace.gutter),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: ThSize.appWidth),
            // Material: resets the text style and hosts text fields in content.
            child: m.Material(
              type: m.MaterialType.transparency,
              child: Semantics(
                scopesRoute: true,
                namesRoute: true,
                explicitChildNodes: true,
                label: title,
                child: Container(
                  padding: const EdgeInsets.all(Sp.x6),
                  decoration: BoxDecoration(
                    color: c.paperCard,
                    borderRadius: BorderRadius.circular(ThRadius.sheet),
                    border: th.isDark ? Border.all(color: c.rule, width: Th.border) : null,
                    boxShadow: thShadow(3, dark: th.isDark),
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Semantics(header: true, child: Text(title, style: th.text.title)),
                      Flexible(
                        child: SingleChildScrollView(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              if (body case final b?)
                                Padding(
                                  padding: const EdgeInsets.only(top: Sp.x2),
                                  child: Text(b, style: th.text.body),
                                ),
                              if (content case final w?)
                                Padding(
                                  padding: const EdgeInsets.only(top: Sp.x4),
                                  child: w,
                                ),
                            ],
                          ),
                        ),
                      ),
                      if (actions.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: Sp.x6),
                          child: Wrap(
                            alignment: WrapAlignment.end,
                            spacing: Sp.x2,
                            runSpacing: Sp.x2,
                            children: actions,
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
