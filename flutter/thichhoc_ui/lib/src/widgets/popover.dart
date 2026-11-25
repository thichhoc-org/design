import 'dart:async';

import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/popup.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'icon_button.dart';
import 'tooltip.dart';

/// How a [ThPopover] opens.
enum ThPopoverTrigger {
  /// A tap or click on the trigger (the default).
  click,

  /// Resting the mouse on the trigger for [ThTooltip.defaultDelay]; it stays
  /// while the pointer is over the trigger or the popup. A tap still opens it,
  /// so touch and keyboard users reach the same content.
  hover,
}

/// A small floating card anchored to its trigger, for rich content a person
/// may need to read or act on. React's `Popover`; [ThPopconfirm] is its
/// question-and-two-buttons sibling. Spec: docs/components/popover.md.
///
/// [builder] draws the trigger and gets the function that opens it:
///
/// ```dart
/// ThPopover(
///   title: 'Điểm chuyên cần',
///   content: const Text('Tính trên số buổi có mặt…'),
///   builder: (context, open) => ThButton(label: 'Cách tính', variant: ThButtonVariant.ghost, onPressed: open),
/// )
/// ```
class ThPopover extends StatefulWidget {
  const ThPopover({
    required this.content,
    required this.builder,
    this.title,
    this.label,
    this.trigger = ThPopoverTrigger.click,
    this.side = ThPopupSide.bottom,
    this.closeLabel,
    super.key,
  });

  /// Names the popup; with it a close button shows.
  final String? title;

  /// The rich content, in `small` type, `ink-soft` unless it styles itself.
  final Widget content;

  /// Accessible name when there is no [title].
  final String? label;

  final ThPopoverTrigger trigger;

  /// Where it opens; flips when there is no room.
  final ThPopupSide side;

  /// The close button's name; null = the theme's "Đóng".
  final String? closeLabel;

  /// The trigger; call `open` from its `onPressed`.
  final Widget Function(BuildContext context, VoidCallback open) builder;

  /// Opens a popover anchored to [context]'s box (the trigger); completes when
  /// it closes (Esc, a tap outside, the close button, or — with [hover] — the
  /// pointer leaving both the trigger and the popup).
  static Future<void> show(
    BuildContext context, {
    required Widget content,
    String? title,
    String? label,
    ThPopupSide side = ThPopupSide.bottom,
    String? closeLabel,
    bool hover = false,
  }) {
    final closer = hover ? _HoverCloser() : null;
    return showThPopup<void>(
      context,
      side: side,
      builder: (context) {
        final popup = _Popup(title: title, label: label, closeLabel: closeLabel, content: content);
        if (closer == null) return popup;
        closer.navigator = Navigator.of(context);
        return MouseRegion(
          onEnter: (_) => closer.popup(inside: true),
          onExit: (_) => closer.popup(inside: false),
          child: popup,
        );
      },
      wrap: closer == null
          ? null
          : (context, anchor, placed) => Stack(
              children: [
                Positioned.fill(child: placed),
                Positioned.fromRect(
                  rect: anchor,
                  child: MouseRegion(
                    opaque: false,
                    hitTestBehavior: HitTestBehavior.translucent,
                    onEnter: (_) => closer.anchor(inside: true),
                    onExit: (_) => closer.anchor(inside: false),
                  ),
                ),
              ],
            ),
    ).whenComplete(() => closer?.dispose());
  }

  @override
  State<ThPopover> createState() => _ThPopoverState();
}

/// Closes a hover popover once the pointer has been outside both the
/// trigger and the popup for a moment.
class _HoverCloser {
  NavigatorState? navigator;
  // Opened by a pointer resting on the trigger.
  bool _overAnchor = true;
  bool _overPopup = false;
  Timer? _timer;
  bool _closed = false;

  void anchor({required bool inside}) => _update(() => _overAnchor = inside);
  void popup({required bool inside}) => _update(() => _overPopup = inside);

  void _update(VoidCallback change) {
    change();
    _timer?.cancel();
    if (_overAnchor || _overPopup) return;
    _timer = Timer(ThMotion.durationSlow, () {
      if (_closed || _overAnchor || _overPopup) return;
      navigator?.maybePop();
    });
  }

  void dispose() {
    _closed = true;
    _timer?.cancel();
  }
}

class _ThPopoverState extends State<ThPopover> {
  Timer? _hoverTimer;
  bool _open = false;

  /// The pointer was still on the trigger when the popover closed: wait for
  /// it to leave before a hover opens it again.
  bool _waitForExit = false;

  @override
  void dispose() {
    _hoverTimer?.cancel();
    super.dispose();
  }

  Future<void> _show(BuildContext context, {required bool hover}) async {
    _hoverTimer?.cancel();
    if (_open) return;
    _open = true;
    await ThPopover.show(
      context,
      content: widget.content,
      title: widget.title,
      label: widget.label,
      side: widget.side,
      closeLabel: widget.closeLabel,
      hover: hover,
    );
    _open = false;
    _waitForExit = hover;
  }

  @override
  Widget build(BuildContext context) => Builder(
    builder: (context) {
      final trigger = widget.builder(context, () => _show(context, hover: false));
      if (widget.trigger == ThPopoverTrigger.click) return trigger;
      return MouseRegion(
        onEnter: (_) {
          if (_waitForExit || _open) return;
          _hoverTimer?.cancel();
          _hoverTimer = Timer(ThTooltip.defaultDelay, () {
            if (mounted) _show(context, hover: true);
          });
        },
        onExit: (_) {
          _hoverTimer?.cancel();
          if (!_open) _waitForExit = false;
        },
        child: trigger,
      );
    },
  );
}

class _Popup extends StatelessWidget {
  const _Popup({required this.title, required this.label, required this.closeLabel, required this.content});

  final String? title;
  final String? label;
  final String? closeLabel;
  final Widget content;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final body = DefaultTextStyle.merge(style: th.text.small, child: content);
    final title = this.title;
    return Semantics(
      scopesRoute: true,
      namesRoute: true,
      explicitChildNodes: true,
      label: title ?? label,
      child: ThPopupSurface(
        padding: title == null
            ? const EdgeInsets.all(Sp.x4)
            : const EdgeInsetsDirectional.fromSTEB(Sp.x4, Sp.x1, Sp.x1, Sp.x4),
        child: title == null
            ? body
            : Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Semantics(header: true, child: Text(title, style: th.text.label)),
                      ),
                      ThIconButton(
                        icon: ThIcons.close,
                        label: closeLabel ?? th.strings.close,
                        size: ThIconButtonSize.sm,
                        tooltip: false,
                        onPressed: () => Navigator.of(context).maybePop(),
                      ),
                    ],
                  ),
                  Padding(
                    padding: const EdgeInsetsDirectional.only(end: Sp.x3),
                    child: body,
                  ),
                ],
              ),
      ),
    );
  }
}
