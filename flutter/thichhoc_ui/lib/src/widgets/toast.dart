import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// [ThToast] tones.
enum ThToastTone {
  /// Inverse ink surface: "Đã lưu", "Đã sao chép".
  neutral,

  /// Filled success.
  success,

  /// Filled danger: an action failed.
  danger,
}

/// The one action a toast may carry ("Hoàn tác", "Thử lại").
@immutable
class ThToastAction {
  const ThToastAction({required this.label, required this.onPressed});

  final String label;
  final VoidCallback onPressed;
}

/// A short floating message about something that just happened.
///
/// Show it with [ThToast.show]; the widget itself is the visual (for custom
/// hosts and goldens). One toast at a time: a new one replaces the current.
/// Auto-dismisses after [ThToast.defaultDuration] (4 s) — except when a
/// screen reader is on and the toast has an action, so the action stays
/// reachable. Announced politely (live region).
class ThToast extends StatelessWidget {
  const ThToast({required this.message, this.tone = ThToastTone.neutral, this.action, this.onActionDone, super.key});

  final String message;
  final ThToastTone tone;
  final ThToastAction? action;

  /// Called after [action] runs (the host closes the toast).
  final VoidCallback? onActionDone;

  /// How long a toast stays (docs/components/README.md: 4 s).
  static const defaultDuration = Duration(seconds: 4);

  static _ToastEntry? _current;

  /// Shows a toast at the bottom of the nearest [Overlay], replacing the
  /// one on screen.
  static void show(
    BuildContext context, {
    required String message,
    ThToastTone tone = ThToastTone.neutral,
    ThToastAction? action,
    Duration duration = defaultDuration,
  }) {
    final overlay = Overlay.of(context, rootOverlay: true);
    _current?.remove();
    final entry = _ToastEntry(message: message, tone: tone, action: action, duration: duration);
    _current = entry;
    overlay.insert(entry.entry);
  }

  /// Closes the toast on screen, if any.
  static void hide() {
    _current?.dismiss();
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final (Color bg, Color fg, IconData? icon) = switch (tone) {
      ThToastTone.neutral => (c.ink, c.paper, null),
      ThToastTone.success => (c.success, c.onAccent, ThIcons.success),
      ThToastTone.danger => (c.danger, c.onAccent, ThIcons.danger),
    };
    final style = th.text.body.copyWith(color: fg);
    return Semantics(
      container: true,
      liveRegion: true,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: ThSize.appWidth),
        child: Container(
          constraints: const BoxConstraints(minHeight: ThSize.controlLg),
          padding: EdgeInsetsDirectional.fromSTEB(Sp.x4, Sp.x1, action == null ? Sp.x4 : Sp.x1, Sp.x1),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(ThRadius.md),
            boxShadow: thShadow(2, dark: th.isDark),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            spacing: Sp.x3,
            children: [
              if (icon != null) Icon(icon, size: ThSize.icon, color: fg),
              Flexible(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: Sp.x2),
                  child: Text(message, style: style),
                ),
              ),
              if (action case final a?)
                Pressable(
                  label: a.label,
                  onPressed: () {
                    a.onPressed();
                    onActionDone?.call();
                  },
                  builder: (context, s) => FocusRing(
                    visible: s.focused,
                    radius: ThRadius.sm,
                    child: Container(
                      constraints: const BoxConstraints(minHeight: ThSize.hit, minWidth: ThSize.hit),
                      padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
                      child: Center(
                        widthFactor: 1,
                        heightFactor: 1,
                        child: Text(
                          a.label,
                          style: th.text.label.copyWith(
                            color: fg,
                            decoration: s.hovered || s.pressed ? TextDecoration.underline : null,
                            decorationColor: fg,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ToastEntry {
  _ToastEntry({required this.message, required this.tone, required this.action, required this.duration}) {
    entry = OverlayEntry(builder: (_) => _ToastPresenter(host: this));
  }

  final String message;
  final ThToastTone tone;
  final ThToastAction? action;
  final Duration duration;
  late final OverlayEntry entry;
  _ToastPresenterState? _state;
  bool _removed = false;

  /// Animate out, then remove.
  void dismiss() => _state == null ? remove() : _state!._dismiss();

  /// Remove now.
  void remove() {
    if (_removed) return;
    _removed = true;
    if (ThToast._current == this) ThToast._current = null;
    entry.remove();
    entry.dispose();
  }
}

class _ToastPresenter extends StatefulWidget {
  const _ToastPresenter({required this.host});
  final _ToastEntry host;

  @override
  State<_ToastPresenter> createState() => _ToastPresenterState();
}

class _ToastPresenterState extends State<_ToastPresenter> with SingleTickerProviderStateMixin {
  late final _motion = AnimationController(vsync: this);
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    widget.host._state = this;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_motion.status == AnimationStatus.dismissed && _timer == null) {
      final th = context.th;
      _motion
        ..duration = th.duration(ThMotion.durationBase)
        ..forward();
      final screenReader = MediaQuery.maybeAccessibleNavigationOf(context) ?? false;
      if (!(screenReader && widget.host.action != null)) {
        _timer = Timer(widget.host.duration, _dismiss);
      }
    }
  }

  Future<void> _dismiss() async {
    _timer?.cancel();
    if (!mounted) return widget.host.remove();
    await _motion.reverse();
    widget.host.remove();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final padding = MediaQuery.paddingOf(context);
    final enter = CurvedAnimation(parent: _motion, curve: ThMotion.easeEnter, reverseCurve: ThMotion.easeExit);
    return Positioned(
      left: ThSpace.gutter,
      right: ThSpace.gutter,
      bottom: padding.bottom + ThSpace.gutter,
      child: Center(
        child: FadeTransition(
          opacity: enter,
          child: SlideTransition(
            position: Tween(begin: const Offset(0, .5), end: Offset.zero).animate(enter),
            // Material resets the text style: an overlay entry otherwise
            // inherits MaterialApp's red "missing Material" style.
            child: m.Material(
              type: m.MaterialType.transparency,
              child: ThToast(
                message: widget.host.message,
                tone: widget.host.tone,
                action: widget.host.action,
                onActionDone: _dismiss,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
