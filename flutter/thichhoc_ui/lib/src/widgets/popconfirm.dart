import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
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
  static const maxWidth = Sp.x10 * 8;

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
    final th = context.th;
    final navigator = Navigator.of(context);
    final box = context.findRenderObject()! as RenderBox;
    final overlay = navigator.overlay!.context.findRenderObject()! as RenderBox;
    final anchor = MatrixUtils.transformRect(box.getTransformTo(overlay), Offset.zero & box.size);
    final ok = await showGeneralDialog<bool>(
      context: context,
      barrierDismissible: true,
      barrierLabel: th.strings.close,
      barrierColor: Th.transparent,
      transitionDuration: th.duration(ThMotion.durationFast),
      pageBuilder: (context, _, _) => CustomSingleChildLayout(
        delegate: _AnchorLayout(anchor: anchor, side: side, safe: MediaQuery.paddingOf(context)),
        child: _Popup(
          title: title,
          body: body,
          confirmLabel: confirmLabel,
          cancelLabel: cancelLabel,
          danger: danger,
          onConfirm: onConfirm,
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

/// Places the popup above (or below) the [anchor], centred on it, inside the
/// screen's gutters; flips to the other side when it does not fit.
class _AnchorLayout extends SingleChildLayoutDelegate {
  _AnchorLayout({required this.anchor, required this.side, required this.safe});

  final Rect anchor;
  final ThPopconfirmSide side;
  final EdgeInsets safe;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) {
    final room = constraints.biggest.width - 2 * ThSpace.gutter - safe.horizontal;
    return BoxConstraints(maxWidth: room.clamp(0, ThPopconfirm.maxWidth), maxHeight: constraints.biggest.height);
  }

  @override
  Offset getPositionForChild(Size size, Size child) {
    final minX = safe.left + ThSpace.gutter;
    final maxX = size.width - safe.right - ThSpace.gutter - child.width;
    final x = (anchor.center.dx - child.width / 2).clamp(minX, maxX < minX ? minX : maxX);
    final above = anchor.top - Sp.x2 - child.height;
    final below = anchor.bottom + Sp.x2;
    final fitsAbove = above >= safe.top + ThSpace.gutter;
    final fitsBelow = below + child.height <= size.height - safe.bottom - ThSpace.gutter;
    final up = side == ThPopconfirmSide.top ? (fitsAbove || !fitsBelow) : (!fitsBelow && fitsAbove);
    return Offset(x, up ? above : below);
  }

  @override
  bool shouldRelayout(_AnchorLayout old) => old.anchor != anchor || old.side != side || old.safe != safe;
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
          child: Container(
            padding: const EdgeInsets.all(Sp.x4),
            decoration: BoxDecoration(
              color: c.paperCard,
              borderRadius: BorderRadius.circular(ThRadius.lg),
              border: Border.all(color: c.rule, width: Th.border),
              boxShadow: thShadow(2, dark: th.isDark),
            ),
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
