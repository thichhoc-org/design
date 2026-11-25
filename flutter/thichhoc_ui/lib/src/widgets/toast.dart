import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'bottom_bar_inset.dart';
import 'spinner.dart';

/// [ThToast] tones.
enum ThToastTone {
  /// No icon: "Đã lưu", "Đã sao chép".
  neutral,

  /// A success icon before the message.
  success,

  /// A danger icon before the message: an action failed.
  danger,

  /// A spinner before the message: work in progress ("Đang lưu…"). Stays
  /// until updated ([ThToastController.update]) or closed.
  loading,
}

/// Handle on a toast shown with [ThToast.show]: change it in place (the
/// loading → success / error pattern) or close it early.
class ThToastController {
  ThToastController._(this._data);

  final _ToastData _data;

  /// Whether the toast is still on screen (and not leaving).
  bool get isOpen =>
      _ToastStack.items.value.any((t) => identical(t, _data)) && !_ToastStack.leaving.value.contains(_data.id);

  /// Changes the same toast; null keeps a value. The timer restarts:
  /// [duration], or the default for the new tone and action (a loading
  /// toast stays). The new message is announced. No-op once closed.
  void update({String? message, ThToastTone? tone, ThToastAction? action, Duration? duration}) {
    if (!isOpen) return;
    final d = _data
      ..message = message ?? _data.message
      ..tone = tone ?? _data.tone
      ..action = action ?? _data.action;
    d
      ..duration = duration ?? ThToast._durationFor(d.tone, d.action)
      ..version += 1;
    _ToastStack.touch();
  }

  /// Closes the toast (with its exit animation).
  void close() => _ToastStack.dismiss(_data.id);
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
/// hosts and goldens). Toasts stack at the bottom centre, newest at the
/// bottom, at most [maxVisible] at a time. A plain toast stays
/// [defaultDuration] (4 s), one with an action [actionDuration] (8 s) so the
/// action can be reached; with a screen reader on, a toast with an action
/// stays until closed. The timer pauses while a mouse is over the toast.
/// Announced politely (live region).
class ThToast extends StatelessWidget {
  const ThToast({
    required this.message,
    this.tone = ThToastTone.neutral,
    this.action,
    this.onClose,
    this.closeLabel,
    super.key,
  });

  final String message;
  final ThToastTone tone;

  /// Pressing it runs its callback, then [onClose].
  final ThToastAction? action;

  /// The × button; null hides it. [ThToast.show] wires it to close the toast.
  final VoidCallback? onClose;

  /// Accessible name of the × button; null = the theme's `strings.close`.
  final String? closeLabel;

  /// How long a plain toast stays (docs/components/README.md: 4 s).
  static const defaultDuration = Duration(seconds: 4);

  /// How long a toast with an action stays (8 s).
  static const actionDuration = Duration(seconds: 8);

  /// Toasts on screen at once; a fourth pushes out the oldest.
  static const maxVisible = 3;

  /// Shows a toast at the bottom of the root [Overlay], under the ones
  /// already on screen, and returns its controller. [duration] defaults to
  /// [defaultDuration], or [actionDuration] when there is an [action]; a
  /// [ThToastTone.loading] toast stays ([Duration.zero]: until updated or
  /// closed).
  ///
  /// The stack keeps clear of the bottom safe area and of a bottom
  /// navigation bar ([ThBottomBarInset.of] [context]).
  static ThToastController show(
    BuildContext context, {
    required String message,
    ThToastTone tone = ThToastTone.neutral,
    ThToastAction? action,
    Duration? duration,
    String? closeLabel,
  }) {
    final data = _ToastData(
      message: message,
      tone: tone,
      action: action,
      duration: duration ?? _durationFor(tone, action),
      closeLabel: closeLabel,
    );
    _ToastStack.add(Overlay.of(context, rootOverlay: true), data, bottomBar: ThBottomBarInset.of(context));
    return ThToastController._(data);
  }

  /// Shows a loading toast while [future] runs, then turns the same toast
  /// into a success ([success] of the value) or danger ([error] of the
  /// error) one. Completes like [future] (errors are rethrown).
  static Future<T> promise<T>(
    BuildContext context,
    Future<T> future, {
    required String loading,
    required String Function(T value) success,
    required String Function(Object error) error,
  }) async {
    final toast = show(context, message: loading, tone: ThToastTone.loading);
    try {
      final value = await future;
      toast.update(message: success(value), tone: ThToastTone.success);
      return value;
    } catch (e) {
      toast.update(message: error(e), tone: ThToastTone.danger);
      rethrow;
    }
  }

  static Duration _durationFor(ThToastTone tone, ThToastAction? action) => tone == ThToastTone.loading
      ? Duration.zero
      : action == null
      ? defaultDuration
      : actionDuration;

  /// Closes every toast on screen.
  static void hide() => _ToastStack.dismissAll();

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final (IconData? icon, Color? iconColor) = switch (tone) {
      ThToastTone.neutral || ThToastTone.loading => (null, null),
      ThToastTone.success => (ThIcons.success, c.success),
      ThToastTone.danger => (ThIcons.danger, c.danger),
    };
    final close = onClose;
    return Semantics(
      container: true,
      liveRegion: true,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: ThSize.appWidth),
        child: Container(
          constraints: const BoxConstraints(minHeight: ThSize.hit),
          padding: EdgeInsetsDirectional.only(start: Sp.x4, end: close == null && action == null ? Sp.x4 : 0),
          decoration: BoxDecoration(
            color: c.paperCard,
            borderRadius: BorderRadius.circular(ThRadius.lg),
            border: Border.all(color: c.rule, width: Th.border),
            boxShadow: thShadow(3, dark: th.isDark),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null)
                Padding(
                  padding: const EdgeInsetsDirectional.only(end: Sp.x3),
                  child: Icon(icon, size: ThSize.icon, color: iconColor),
                )
              else if (tone == ThToastTone.loading)
                Padding(
                  padding: const EdgeInsetsDirectional.only(end: Sp.x3),
                  // The message says what is loading; the ring is decorative.
                  child: ThSpinner(color: c.accent, label: null),
                ),
              Flexible(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: Sp.x3),
                  child: Text(message, style: th.text.small.copyWith(color: c.ink)),
                ),
              ),
              if (action case final a?)
                Padding(
                  padding: EdgeInsetsDirectional.only(start: Sp.x3, end: close == null ? Sp.x2 : 0),
                  child: _ActionButton(
                    label: a.label,
                    onPressed: () {
                      a.onPressed();
                      onClose?.call();
                    },
                  ),
                ),
              if (close != null) _CloseButton(label: closeLabel ?? th.strings.close, onPressed: close),
            ],
          ),
        ),
      ),
    );
  }
}

/// The toast's text action: accent label, accent-soft on hover.
class _ActionButton extends StatelessWidget {
  const _ActionButton({required this.label, required this.onPressed});

  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Pressable(
      label: label,
      onPressed: onPressed,
      builder: (context, s) => HitPad(
        height: ThSize.controlSm,
        child: FocusRing(
          visible: s.focused,
          radius: ThRadius.md,
          child: Container(
            height: ThSize.controlSm,
            padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
            decoration: BoxDecoration(
              color: s.hovered || s.pressed ? c.accentSoft : Th.transparent,
              borderRadius: BorderRadius.circular(ThRadius.md),
            ),
            child: Center(
              widthFactor: 1,
              heightFactor: 1,
              child: Text(label, style: th.text.label.copyWith(color: c.accent)),
            ),
          ),
        ),
      ),
    );
  }
}

/// The toast's ×: a [ThSize.controlSm] circle inside a [ThSize.hit] target.
class _CloseButton extends StatelessWidget {
  const _CloseButton({required this.label, required this.onPressed});

  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    return Pressable(
      label: label,
      onPressed: onPressed,
      builder: (context, s) => SizedBox.square(
        dimension: ThSize.hit,
        child: Center(
          child: FocusRing(
            visible: s.focused,
            radius: ThRadius.pill,
            circle: true,
            child: Container(
              width: ThSize.controlSm,
              height: ThSize.controlSm,
              decoration: BoxDecoration(
                color: s.hovered || s.pressed ? c.paperShade : Th.transparent,
                shape: BoxShape.circle,
              ),
              child: Icon(ThIcons.close, size: ThSize.iconSm, color: c.inkSoft),
            ),
          ),
        ),
      ),
    );
  }
}

class _ToastData {
  _ToastData({
    required this.message,
    required this.tone,
    required this.action,
    required this.duration,
    required this.closeLabel,
  }) : id = _nextId++;

  static int _nextId = 0;

  final int id;
  String message;
  ThToastTone tone;
  ThToastAction? action;

  /// Zero: stays until updated or closed.
  Duration duration;
  final String? closeLabel;

  /// Bumped by every update, so the presenter restarts its timer.
  int version = 0;
}

/// The one overlay entry that holds every toast on screen.
abstract final class _ToastStack {
  static final items = ValueNotifier<List<_ToastData>>(const []);

  /// Toasts animating out: still drawn, no longer counted.
  static final leaving = ValueNotifier<Set<int>>(const {});
  static OverlayEntry? _entry;
  static OverlayState? _overlay;

  /// Height of the bottom bar to keep clear of (the latest show's).
  static final bottomBar = ValueNotifier<double>(0);

  static void add(OverlayState overlay, _ToastData data, {double bottomBar = 0}) {
    if (_entry != null && (!identical(_overlay, overlay) || !overlay.mounted)) _clear();
    _ToastStack.bottomBar.value = bottomBar;
    final out = leaving.value;
    final live = [...items.value.where((t) => !out.contains(t.id)), data];
    // Over the limit: the oldest goes at once, without an exit animation.
    while (live.length > ThToast.maxVisible) {
      live.removeAt(0);
    }
    items.value = [...items.value.where((t) => out.contains(t.id)), ...live]..sort((a, b) => a.id.compareTo(b.id));
    if (_entry == null) {
      _overlay = overlay;
      _entry = OverlayEntry(builder: (_) => const _ToastHost());
      overlay.insert(_entry!);
    }
  }

  static void dismiss(int id) => leaving.value = {...leaving.value, id};

  /// A toast changed in place: rebuild the stack.
  static void touch() => items.value = [...items.value];

  static void dismissAll() => leaving.value = {...items.value.map((t) => t.id)};

  /// Called by a toast once its exit animation has run.
  static void gone(int id) {
    items.value = [...items.value.where((t) => t.id != id)];
    leaving.value = {...leaving.value}..remove(id);
    if (items.value.isEmpty) {
      // The entry cannot be removed while the frame that ended it builds.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (items.value.isEmpty) _clear();
      });
    }
  }

  static void _clear() {
    final entry = _entry;
    _entry = null;
    _overlay = null;
    items.value = const [];
    leaving.value = const {};
    if (entry != null && entry.mounted) entry.remove();
    entry?.dispose();
  }
}

class _ToastHost extends StatelessWidget {
  const _ToastHost();

  @override
  Widget build(BuildContext context) {
    final padding = MediaQuery.paddingOf(context);
    return ValueListenableBuilder<double>(
      valueListenable: _ToastStack.bottomBar,
      builder: (context, bar, child) => Positioned(
        left: ThSpace.gutter,
        right: ThSpace.gutter,
        bottom: padding.bottom + bar + ThSpace.gutter,
        child: child!,
      ),
      // Material resets the text style: an overlay entry otherwise inherits
      // MaterialApp's red "missing Material" style.
      child: m.Material(
        type: m.MaterialType.transparency,
        child: ListenableBuilder(
          listenable: Listenable.merge([_ToastStack.items, _ToastStack.leaving]),
          builder: (context, _) => Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (final t in _ToastStack.items.value)
                _ToastPresenter(key: ValueKey(t.id), data: t, leaving: _ToastStack.leaving.value.contains(t.id)),
            ],
          ),
        ),
      ),
    );
  }
}

class _ToastPresenter extends StatefulWidget {
  const _ToastPresenter({required this.data, required this.leaving, super.key});
  final _ToastData data;
  final bool leaving;

  @override
  State<_ToastPresenter> createState() => _ToastPresenterState();
}

class _ToastPresenterState extends State<_ToastPresenter> with SingleTickerProviderStateMixin {
  late final _motion = AnimationController(vsync: this);
  Timer? _timer;
  bool _started = false;
  int _version = 0;

  bool get _stays =>
      widget.data.duration == Duration.zero ||
      ((MediaQuery.maybeAccessibleNavigationOf(context) ?? false) && widget.data.action != null);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _motion.duration = context.th.duration(ThMotion.durationBase);
    if (!_started) {
      _started = true;
      _motion.forward();
      _startTimer();
    }
  }

  @override
  void didUpdateWidget(_ToastPresenter old) {
    super.didUpdateWidget(old);
    if (widget.leaving && !old.leaving) {
      _exit();
    } else if (!widget.leaving && widget.data.version != _version) {
      _version = widget.data.version;
      _startTimer();
    }
  }

  void _startTimer() {
    _timer?.cancel();
    if (!_stays) _timer = Timer(widget.data.duration, () => _ToastStack.dismiss(widget.data.id));
  }

  Future<void> _exit() async {
    _timer?.cancel();
    final id = widget.data.id;
    try {
      await _motion.reverse().orCancel;
    } on TickerCanceled {
      // Disposed mid-exit: still leave the stack.
    }
    _ToastStack.gone(id);
  }

  @override
  void dispose() {
    _timer?.cancel();
    _motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final enter = CurvedAnimation(parent: _motion, curve: ThMotion.easeEnter, reverseCurve: ThMotion.easeExit);
    final data = widget.data;
    return SizeTransition(
      sizeFactor: enter,
      alignment: Alignment.topCenter,
      child: Padding(
        padding: const EdgeInsets.only(top: Sp.x2),
        child: FadeTransition(
          opacity: enter,
          child: SlideTransition(
            position: Tween(begin: Offset(0, context.th.reduceMotion ? 0 : .5), end: Offset.zero).animate(enter),
            child: MouseRegion(
              onEnter: (_) => _timer?.cancel(),
              onExit: (_) {
                if (!widget.leaving) _startTimer();
              },
              child: ThToast(
                message: data.message,
                tone: data.tone,
                action: data.action,
                closeLabel: data.closeLabel,
                onClose: () => _ToastStack.dismiss(data.id),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
