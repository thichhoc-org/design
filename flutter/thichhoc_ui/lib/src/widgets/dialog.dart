import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'button.dart';
import 'icon_button.dart';

/// A modal card for a short task that needs full attention: confirm, rename,
/// pick one thing. Open it with [ThDialog.show].
///
/// [title] · [body] (and/or a custom [content]) · [actions] (one or two
/// [ThButton]s, the primary last), aligned to the end. The route traps
/// focus; when [dismissible], a tap on the scrim, Esc or the system back
/// closes it.
class ThDialog extends StatelessWidget {
  const ThDialog({
    required this.title,
    this.body,
    this.content,
    this.actions = const [],
    this.onClose,
    this.closeLabel,
    super.key,
  });

  final String title;
  final String? body;

  /// Anything under [body]: a text field, a list.
  final Widget? content;
  final List<Widget> actions;

  /// The × in the header; null hides it. [ThDialog.show] wires it to close
  /// the dialog when it is dismissible.
  final VoidCallback? onClose;

  /// Accessible name of the ×; null = the theme's `strings.close`.
  final String? closeLabel;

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
    String? closeLabel,
    String? barrierLabel,
  }) {
    final th = context.th;
    return showGeneralDialog<T>(
      context: context,
      barrierDismissible: dismissible,
      barrierLabel: barrierLabel ?? th.strings.close,
      barrierColor: th.colors.scrim.withValues(alpha: Th.scrimOpacity),
      transitionDuration: th.duration(ThMotion.durationSlow),
      pageBuilder: (context, _, _) => PopScope(
        canPop: dismissible,
        child: ThDialog(
          title: title,
          body: body,
          content: content,
          actions: actions?.call(context) ?? const [],
          closeLabel: closeLabel,
          onClose: dismissible ? () => Navigator.of(context).maybePop() : null,
        ),
      ),
      transitionBuilder: (context, animation, _, child) {
        final a = CurvedAnimation(parent: animation, curve: ThMotion.easeEnter, reverseCurve: ThMotion.easeExit);
        return FadeTransition(
          opacity: a,
          child: ScaleTransition(scale: Tween(begin: .95, end: 1.0).animate(a), child: child),
        );
      },
    );
  }

  /// Asks a yes/no question — React's `useDialog().confirm`. Completes
  /// `true` on the confirming button, `false` on cancel, the scrim, Esc or
  /// system back. [confirmLabel] / [cancelLabel] default to the theme's
  /// "Đồng ý" / "Huỷ" (prefer a verb: "Xoá lớp"); [danger] makes the
  /// confirming button a danger button.
  static Future<bool> confirm(
    BuildContext context, {
    required String title,
    String? body,
    String? confirmLabel,
    String? cancelLabel,
    bool danger = false,
  }) async {
    final t = context.th.strings;
    final ok = await show<bool>(
      context,
      title: title,
      body: body,
      actions: (context) => [
        ThButton(
          label: cancelLabel ?? t.cancel,
          variant: ThButtonVariant.secondary,
          onPressed: () => Navigator.of(context).pop(false),
        ),
        ThButton(
          label: confirmLabel ?? t.confirm,
          variant: danger ? ThButtonVariant.danger : ThButtonVariant.primary,
          onPressed: () => Navigator.of(context).pop(true),
        ),
      ],
    );
    return ok ?? false;
  }

  /// Tells the user something that needs an acknowledgement — React's
  /// `useDialog().alert`. Completes when it closes.
  static Future<void> alert(BuildContext context, {required String title, String? body, String? confirmLabel}) async {
    final t = context.th.strings;
    await show<void>(
      context,
      title: title,
      body: body,
      actions: (context) => [ThButton(label: confirmLabel ?? t.confirm, onPressed: () => Navigator.of(context).pop())],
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
                  clipBehavior: Clip.antiAlias,
                  decoration: BoxDecoration(
                    color: c.paperCard,
                    borderRadius: BorderRadius.circular(ThRadius.sheet),
                    border: Border.all(color: c.rule, width: Th.border),
                    boxShadow: thShadow(3, dark: th.isDark),
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Padding(
                        // The × (a 44 target around a 32 circle) sits 6 inside
                        // its box: the header insets it by that much less.
                        padding: EdgeInsetsDirectional.only(
                          start: Sp.x6,
                          top: Sp.x4,
                          end: onClose == null ? Sp.x6 : Sp.x2 + Sp.x1 / 2,
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: Sp.x3,
                          children: [
                            Expanded(
                              child: Padding(
                                padding: const EdgeInsets.only(top: Sp.x3 + Sp.x1 / 2, bottom: Sp.x2),
                                child: Semantics(header: true, child: Text(title, style: th.text.title)),
                              ),
                            ),
                            if (onClose case final close?)
                              ThIconButton(
                                icon: ThIcons.close,
                                label: closeLabel ?? th.strings.close,
                                size: ThIconButtonSize.sm,
                                tooltip: false,
                                onPressed: close,
                              ),
                          ],
                        ),
                      ),
                      Flexible(
                        child: SingleChildScrollView(
                          padding: const EdgeInsets.fromLTRB(Sp.x6, 0, Sp.x6, Sp.x6),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              if (body case final b?) Text(b, style: th.text.body.copyWith(color: c.inkSoft)),
                              if (content case final w?)
                                Padding(
                                  padding: EdgeInsets.only(top: body == null ? 0 : Sp.x4),
                                  child: w,
                                ),
                            ],
                          ),
                        ),
                      ),
                      if (actions.isNotEmpty)
                        DecoratedBox(
                          decoration: BoxDecoration(
                            border: Border(
                              top: BorderSide(color: c.rule, width: Th.border),
                            ),
                          ),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: Sp.x6, vertical: Sp.x4),
                            child: Wrap(
                              alignment: WrapAlignment.end,
                              spacing: Sp.x2,
                              runSpacing: Sp.x2,
                              children: actions,
                            ),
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
