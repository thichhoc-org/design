import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'button.dart';
import 'icon_button.dart';

/// [ThDialog] tones: an icon in the tone colour before the title (the
/// status helpers set it).
enum ThDialogTone {
  /// Info icon, accent.
  info,

  /// Success icon.
  success,

  /// Warning icon.
  warning,

  /// Danger icon.
  danger,
}

/// [ThDialog] widths: at most [ThSize.appWidth] · [ThSize.readerWidth] ·
/// [ThSize.pageWidth], always the screen minus a gutter at most.
enum ThDialogSize {
  /// [ThSize.appWidth] (the default).
  sm(ThSize.appWidth),

  /// [ThSize.readerWidth].
  md(ThSize.readerWidth),

  /// [ThSize.pageWidth].
  lg(ThSize.pageWidth);

  const ThDialogSize(this.maxWidth);

  /// The widest the dialog grows.
  final double maxWidth;
}

/// Work run by a dialog helper's confirming button; a future keeps the
/// dialog open, its button loading, until it completes.
typedef ThDialogAction = FutureOr<void> Function();

/// A modal card for a short task that needs full attention: confirm, rename,
/// pick one thing. Open it with [ThDialog.show], or one of the helpers
/// ([confirm], [alert], [info], [success], [warning], [error]).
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
    this.tone,
    this.size = ThDialogSize.sm,
    this.fullScreenOnPhone = false,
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

  /// An icon in the tone colour before the title.
  final ThDialogTone? tone;

  /// The widest the dialog grows.
  final ThDialogSize size;

  /// Below `sm`: fill the screen, square corners, the body scrolls and the
  /// actions stay at the foot. For forms.
  final bool fullScreenOnPhone;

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
    ThDialogTone? tone,
    ThDialogSize size = ThDialogSize.sm,
    bool fullScreenOnPhone = false,
  }) {
    return _open<T>(
      context,
      dismissible: dismissible,
      barrierLabel: barrierLabel,
      builder: (context) => PopScope(
        canPop: dismissible,
        child: ThDialog(
          title: title,
          body: body,
          content: content,
          actions: actions?.call(context) ?? const [],
          closeLabel: closeLabel,
          tone: tone,
          size: size,
          fullScreenOnPhone: fullScreenOnPhone,
          onClose: dismissible ? () => Navigator.of(context).maybePop() : null,
        ),
      ),
    );
  }

  static Future<T?> _open<T>(
    BuildContext context, {
    required WidgetBuilder builder,
    bool dismissible = true,
    String? barrierLabel,
  }) {
    final th = context.th;
    return showGeneralDialog<T>(
      context: context,
      // A helper's PopScope blocks the scrim while it works: the barrier
      // goes through maybePop.
      barrierDismissible: dismissible,
      barrierLabel: barrierLabel ?? th.strings.close,
      barrierColor: th.colors.scrim.withValues(alpha: Th.scrimOpacity),
      transitionDuration: th.duration(ThMotion.durationSlow),
      pageBuilder: (context, _, _) => builder(context),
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
  ///
  /// [onConfirm] runs on the confirming button: while its future is
  /// pending the button shows its loading state, cancel is disabled and the
  /// dialog cannot be dismissed. It closes (`true`) when the future
  /// completes, and stays open with the buttons enabled again when it throws
  /// (report the error yourself).
  static Future<bool> confirm(
    BuildContext context, {
    required String title,
    String? body,
    String? confirmLabel,
    String? cancelLabel,
    bool danger = false,
    ThDialogAction? onConfirm,
  }) async {
    final ok = await _open<bool>(
      context,
      builder: (context) => _HelperDialog(
        title: title,
        body: body,
        confirmLabel: confirmLabel,
        cancelLabel: cancelLabel ?? context.th.strings.cancel,
        danger: danger,
        onConfirm: onConfirm,
      ),
    );
    return ok ?? false;
  }

  /// Tells the user something that needs an acknowledgement — React's
  /// `useDialog().alert`. Completes when it closes. [onConfirm] as in
  /// [confirm].
  static Future<void> alert(
    BuildContext context, {
    required String title,
    String? body,
    String? confirmLabel,
    ThDialogAction? onConfirm,
  }) => _status(context, null, title, body, confirmLabel, onConfirm);

  /// [alert] with an info icon — React's `useDialog().info`.
  static Future<void> info(
    BuildContext context, {
    required String title,
    String? body,
    String? confirmLabel,
    ThDialogAction? onConfirm,
  }) => _status(context, ThDialogTone.info, title, body, confirmLabel, onConfirm);

  /// [alert] with a success icon — React's `useDialog().success`.
  static Future<void> success(
    BuildContext context, {
    required String title,
    String? body,
    String? confirmLabel,
    ThDialogAction? onConfirm,
  }) => _status(context, ThDialogTone.success, title, body, confirmLabel, onConfirm);

  /// [alert] with a warning icon — React's `useDialog().warning`.
  static Future<void> warning(
    BuildContext context, {
    required String title,
    String? body,
    String? confirmLabel,
    ThDialogAction? onConfirm,
  }) => _status(context, ThDialogTone.warning, title, body, confirmLabel, onConfirm);

  /// [alert] with a danger icon — React's `useDialog().error`.
  static Future<void> error(
    BuildContext context, {
    required String title,
    String? body,
    String? confirmLabel,
    ThDialogAction? onConfirm,
  }) => _status(context, ThDialogTone.danger, title, body, confirmLabel, onConfirm);

  static Future<void> _status(
    BuildContext context,
    ThDialogTone? tone,
    String title,
    String? body,
    String? confirmLabel,
    ThDialogAction? onConfirm,
  ) async {
    await _open<bool>(
      context,
      builder: (context) =>
          _HelperDialog(title: title, body: body, tone: tone, confirmLabel: confirmLabel, onConfirm: onConfirm),
    );
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final full = fullScreenOnPhone && MediaQuery.sizeOf(context).width < ThBreakpoint.sm;
    final (IconData? icon, Color? iconColor) = switch (tone) {
      null => (null, null),
      ThDialogTone.info => (ThIcons.info, c.accent),
      ThDialogTone.success => (ThIcons.success, c.success),
      ThDialogTone.warning => (ThIcons.warning, c.warning),
      ThDialogTone.danger => (ThIcons.danger, c.danger),
    };
    final titleLine = ThText.title.size * ThText.title.lineHeight;

    final column = Column(
      mainAxisSize: full ? MainAxisSize.max : MainAxisSize.min,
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
              if (icon != null)
                Padding(
                  padding: EdgeInsets.only(top: Sp.x3 + Sp.x1 / 2 + (titleLine - ThSize.icon) / 2),
                  child: Icon(icon, size: ThSize.icon, color: iconColor),
                ),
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
          fit: full ? FlexFit.tight : FlexFit.loose,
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
    );

    // Material: resets the text style and hosts text fields in content.
    Widget panel(Widget card) => m.Material(
      type: m.MaterialType.transparency,
      child: Semantics(scopesRoute: true, namesRoute: true, explicitChildNodes: true, label: title, child: card),
    );

    if (full) {
      return panel(
        ColoredBox(
          color: c.paperCard,
          child: SafeArea(child: column),
        ),
      );
    }
    return SafeArea(
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(ThSpace.gutter),
          child: ConstrainedBox(
            constraints: BoxConstraints(maxWidth: size.maxWidth),
            child: panel(
              Container(
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: c.paperCard,
                  borderRadius: BorderRadius.circular(ThRadius.sheet),
                  border: Border.all(color: c.rule, width: Th.border),
                  boxShadow: thShadow(3, dark: th.isDark),
                ),
                child: column,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// The dialog behind the helpers: a cancel button for `confirm` (when
/// [cancelLabel] is set) and a confirming button that can run async work.
class _HelperDialog extends StatefulWidget {
  const _HelperDialog({
    required this.title,
    required this.body,
    required this.confirmLabel,
    required this.onConfirm,
    this.cancelLabel,
    this.danger = false,
    this.tone,
  });

  final String title;
  final String? body;
  final String? confirmLabel;
  final String? cancelLabel;
  final bool danger;
  final ThDialogTone? tone;
  final ThDialogAction? onConfirm;

  @override
  State<_HelperDialog> createState() => _HelperDialogState();
}

class _HelperDialogState extends State<_HelperDialog> {
  bool _busy = false;

  Future<void> _confirm() async {
    final work = widget.onConfirm;
    if (work != null) {
      setState(() => _busy = true);
      try {
        await work();
      } catch (_) {
        // Stays open: the caller reports the error, the user retries or cancels.
        if (mounted) setState(() => _busy = false);
        return;
      }
    }
    if (mounted) Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.th.strings;
    final cancel = widget.cancelLabel;
    return PopScope(
      canPop: !_busy,
      child: ThDialog(
        title: widget.title,
        body: widget.body,
        tone: widget.tone,
        actions: [
          if (cancel != null)
            ThButton(
              label: cancel,
              variant: ThButtonVariant.secondary,
              onPressed: _busy ? null : () => Navigator.of(context).pop(false),
            ),
          ThButton(
            label: widget.confirmLabel ?? t.confirm,
            variant: widget.danger ? ThButtonVariant.danger : ThButtonVariant.primary,
            loading: _busy,
            onPressed: _confirm,
          ),
        ],
      ),
    );
  }
}
