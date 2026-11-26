import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../foundation/popup.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'button.dart';
import 'dialog.dart';

/// Where a [ThPopconfirm] opens; it flips when there is no room.
enum ThPopconfirmSide {
  /// Above the trigger (the default).
  top,

  /// Below the trigger.
  bottom,
}

/// A small confirmation next to the control that asked for it — "Xoá thẻ
/// này?" — for a step that does not deserve a full [ThDialog]. React's
/// `Popconfirm`. Spec: docs/components/popconfirm.md.
///
/// [builder] draws the trigger and gets the function that opens it:
///
/// ```dart
/// ThPopconfirm(
///   title: 'Xoá thẻ này?',
///   danger: true,
///   onConfirm: deleteCard,
///   builder: (context, open) => ThIconButton(icon: LucideIcons.trash, label: 'Xoá', onPressed: open),
/// )
/// ```
///
/// Or call [ThPopconfirm.show] with the trigger's context.
class ThPopconfirm extends StatelessWidget {
  const ThPopconfirm({
    required this.title,
    required this.builder,
    this.body,
    this.confirmLabel,
    this.cancelLabel,
    this.danger = false,
    this.onConfirm,
    this.onCancel,
    this.side = ThPopconfirmSide.top,
    super.key,
  });

  /// The question; names the popup.
  final String title;

  /// One sentence of consequence.
  final String? body;

  /// Defaults to the theme's "Đồng ý"; prefer a verb ("Xoá").
  final String? confirmLabel;

  /// Defaults to the theme's "Huỷ".
  final String? cancelLabel;

  /// A danger confirm button and icon; the cancel button gets the focus.
  final bool danger;

  /// Runs on confirm. A future keeps the popup open with the confirm button
  /// loading; it closes when the future completes, and stays open (buttons
  /// enabled again) when it throws.
  final ThDialogAction? onConfirm;

  /// Cancel, Esc, a tap outside.
  final VoidCallback? onCancel;
  final ThPopconfirmSide side;

  /// The trigger; call `open` from its `onPressed`.
  final Widget Function(BuildContext context, VoidCallback open) builder;

  /// The widest a popconfirm grows.
  static const maxWidth = ThPopup.maxWidth;

  /// Opens a popconfirm anchored to [context]'s box (the trigger) and
  /// completes `true` once confirmed, `false` on cancel, Esc or a tap
  /// outside.
  static Future<bool> show(
    BuildContext context, {
    required String title,
    String? body,
    String? confirmLabel,
    String? cancelLabel,
    bool danger = false,
    ThDialogAction? onConfirm,
    VoidCallback? onCancel,
    ThPopconfirmSide side = ThPopconfirmSide.top,
  }) async {
    final ok = await showThPopup<bool>(
      context,
      side: side == ThPopconfirmSide.top ? ThPopupSide.top : ThPopupSide.bottom,
      builder: (context) => _Popup(
        title: title,
        body: body,
        confirmLabel: confirmLabel,
        cancelLabel: cancelLabel,
        danger: danger,
        onConfirm: onConfirm,
      ),
    );
    if (ok != true) onCancel?.call();
    return ok ?? false;
  }

  @override
  Widget build(BuildContext context) => Builder(
    builder: (context) => builder(
      context,
      () => show(
        context,
        title: title,
        body: body,
        confirmLabel: confirmLabel,
        cancelLabel: cancelLabel,
        danger: danger,
        onConfirm: onConfirm,
        onCancel: onCancel,
        side: side,
      ),
    ),
  );
}

class _Popup extends StatefulWidget {
  const _Popup({
    required this.title,
    required this.body,
    required this.confirmLabel,
    required this.cancelLabel,
    required this.danger,
    required this.onConfirm,
  });

  final String title;
  final String? body;
  final String? confirmLabel;
  final String? cancelLabel;
  final bool danger;
  final ThDialogAction? onConfirm;

  @override
  State<_Popup> createState() => _PopupState();
}

class _PopupState extends State<_Popup> {
  bool _busy = false;

  Future<void> _confirm() async {
    final work = widget.onConfirm;
    if (work != null) {
      setState(() => _busy = true);
      try {
        await work();
      } catch (_) {
        if (mounted) setState(() => _busy = false);
        return;
      }
    }
    if (mounted) Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = th.strings;
    final line = ThText.label.size * ThText.label.lineHeight;
    return PopScope(
      canPop: !_busy,
      child: m.Material(
        type: m.MaterialType.transparency,
        child: Semantics(
          scopesRoute: true,
          namesRoute: true,
          explicitChildNodes: true,
          label: widget.title,
          child: ThPopupSurface(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: Sp.x3,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: Sp.x3,
                  children: [
                    SizedBox(
                      // Centred on the title's first line.
                      height: line > ThSize.icon ? line : ThSize.icon,
                      child: Icon(
                        widget.danger ? ThIcons.warning : ThIcons.help,
                        size: ThSize.icon,
                        color: widget.danger ? c.danger : c.accent,
                      ),
                    ),
                    Flexible(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        spacing: Sp.x1,
                        children: [
                          Semantics(header: true, child: Text(widget.title, style: th.text.label)),
                          if (widget.body case final b?) Text(b, style: th.text.small),
                        ],
                      ),
                    ),
                  ],
                ),
                Wrap(
                  alignment: WrapAlignment.end,
                  spacing: Sp.x2,
                  runSpacing: Sp.x2,
                  children: [
                    ThButton(
                      label: widget.cancelLabel ?? t.cancel,
                      size: ThButtonSize.sm,
                      variant: ThButtonVariant.secondary,
                      autofocus: widget.danger,
                      onPressed: _busy ? null : () => Navigator.of(context).pop(false),
                    ),
                    ThButton(
                      label: widget.confirmLabel ?? t.confirm,
                      size: ThButtonSize.sm,
                      variant: widget.danger ? ThButtonVariant.danger : ThButtonVariant.primary,
                      autofocus: !widget.danger,
                      loading: _busy,
                      onPressed: _confirm,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
