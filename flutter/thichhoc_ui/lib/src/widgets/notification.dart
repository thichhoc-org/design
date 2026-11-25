import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'button.dart';
import 'icon_button.dart';

/// [ThNotification] tones: the icon before the title.
enum ThNotificationTone {
  /// No icon.
  neutral,

  /// An info icon in accent.
  info,

  /// A success icon.
  success,

  /// A warning icon.
  warning,

  /// A danger icon.
  danger,
}

/// One of the (at most two) buttons of a notification.
@immutable
class ThNotificationAction {
  const ThNotificationAction({required this.label, required this.onPressed});

  final String label;
  final VoidCallback onPressed;
}

/// Handle on a notification shown with [ThNotification.show].
class ThNotificationController {
  ThNotificationController._(this._id);

  final int _id;

  /// Closes it (with its exit animation).
  void close() => _NotificationStack.dismiss(_id);
}

/// A card about something that happened elsewhere (a new submission, a
/// finished export): tone icon, [title], [body], up to two [actions] and a
/// close button. Spec: docs/components/notification.md.
///
/// Show it with [ThNotification.show]; the widget itself is the visual. From
/// `sm` up the cards stack in the top-end corner, [ThSpace.unit] × 90 wide;
/// on phones at the top, full width minus the gutters, under the safe area.
/// Newest on top, at most [maxVisible].
class ThNotification extends StatelessWidget {
  const ThNotification({
    required this.title,
    this.body,
    this.tone = ThNotificationTone.neutral,
    this.actions = const [],
    this.onClose,
    this.closeLabel,
    super.key,
  }) : assert(actions.length <= 2, 'A notification has at most two actions.');

  final String title;
  final String? body;
  final ThNotificationTone tone;

  /// Up to two; pressing one runs it, then [onClose].
  final List<ThNotificationAction> actions;

  /// The × button; null hides it. [ThNotification.show] wires it.
  final VoidCallback? onClose;

  /// Accessible name of the ×; null = the theme's `strings.close`.
  final String? closeLabel;

  /// How long a notification without actions stays (8 s). One with actions
  /// stays until closed.
  static const defaultDuration = Duration(seconds: 8);

  /// Cards on screen at once; a fourth pushes out the oldest.
  static const maxVisible = 3;

  /// Width of a card from `sm` up.
  static const width = ThSpace.unit * 90;

  /// Shows a notification in the root [Overlay] and returns its controller.
  /// [duration] defaults to [defaultDuration], or [Duration.zero] (stays
  /// until closed) when there are [actions].
  static ThNotificationController show(
    BuildContext context, {
    required String title,
    String? body,
    ThNotificationTone tone = ThNotificationTone.neutral,
    List<ThNotificationAction> actions = const [],
    Duration? duration,
    String? closeLabel,
  }) {
    final data = _NotificationData(
      title: title,
      body: body,
      tone: tone,
      actions: actions,
      duration: duration ?? (actions.isEmpty ? defaultDuration : Duration.zero),
      closeLabel: closeLabel,
    );
    _NotificationStack.add(Overlay.of(context, rootOverlay: true), data);
    return ThNotificationController._(data.id);
  }

  /// Closes every notification on screen.
  static void hide() => _NotificationStack.dismissAll();

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final (IconData? icon, Color? iconColor) = switch (tone) {
      ThNotificationTone.neutral => (null, null),
      ThNotificationTone.info => (ThIcons.info, c.accent),
      ThNotificationTone.success => (ThIcons.success, c.success),
      ThNotificationTone.warning => (ThIcons.warning, c.warning),
      ThNotificationTone.danger => (ThIcons.danger, c.danger),
    };
    final close = onClose;
    // The label line's height, to centre the icon and the × on it.
    final line = ThText.label.size * ThText.label.lineHeight;
    return Semantics(
      container: true,
      liveRegion: true,
      child: Container(
        padding: EdgeInsetsDirectional.only(start: Sp.x4, end: close == null ? Sp.x4 : Sp.x1, top: Sp.x1, bottom: Sp.x4),
        decoration: BoxDecoration(
          color: c.paperCard,
          borderRadius: BorderRadius.circular(ThRadius.lg),
          border: Border.all(color: c.rule, width: Th.border),
          boxShadow: thShadow(3, dark: th.isDark),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: Sp.x3,
          children: [
            if (icon != null)
              Padding(
                padding: EdgeInsets.only(top: Sp.x3 + (line - ThSize.icon) / 2),
                child: Icon(icon, size: ThSize.icon, color: iconColor),
              ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.only(top: Sp.x3),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  spacing: Sp.x1,
                  children: [
                    Semantics(header: true, child: Text(title, style: th.text.label)),
                    if (body case final b?) Text(b, style: th.text.small),
                    if (actions.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: Sp.x2),
                        child: Wrap(
                          spacing: Sp.x2,
                          runSpacing: Sp.x2,
                          children: [
                            for (var i = 0; i < actions.length; i++)
                              ThButton(
                                label: actions[i].label,
                                size: ThButtonSize.sm,
                                variant: i == actions.length - 1 ? ThButtonVariant.primary : ThButtonVariant.secondary,
                                onPressed: () {
                                  actions[i].onPressed();
                                  onClose?.call();
                                },
                              ),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
            ),
            if (close != null)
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
    );
  }
}

class _NotificationData {
  _NotificationData({
    required this.title,
    required this.body,
    required this.tone,
    required this.actions,
    required this.duration,
    required this.closeLabel,
  }) : id = _nextId++;

  static int _nextId = 0;

  final int id;
  final String title;
  final String? body;
  final ThNotificationTone tone;
  final List<ThNotificationAction> actions;
  final Duration duration;
  final String? closeLabel;
}

/// The one overlay entry that holds every notification on screen.
abstract final class _NotificationStack {
  static final items = ValueNotifier<List<_NotificationData>>(const []);
  static final leaving = ValueNotifier<Set<int>>(const {});
  static OverlayEntry? _entry;
  static OverlayState? _overlay;

  static void add(OverlayState overlay, _NotificationData data) {
    if (_entry != null && (!identical(_overlay, overlay) || !overlay.mounted)) _clear();
    final out = leaving.value;
    final live = [...items.value.where((t) => !out.contains(t.id)), data];
    while (live.length > ThNotification.maxVisible) {
      live.removeAt(0);
    }
    items.value = [...items.value.where((t) => out.contains(t.id)), ...live]..sort((a, b) => a.id.compareTo(b.id));
    if (_entry == null) {
      _overlay = overlay;
      _entry = OverlayEntry(builder: (_) => const _NotificationHost());
      overlay.insert(_entry!);
    }
  }

  static void dismiss(int id) {
    if (items.value.any((t) => t.id == id)) leaving.value = {...leaving.value, id};
  }

  static void dismissAll() => leaving.value = {...items.value.map((t) => t.id)};

  static void gone(int id) {
    items.value = [...items.value.where((t) => t.id != id)];
    leaving.value = {...leaving.value}..remove(id);
    if (items.value.isEmpty) {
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

class _NotificationHost extends StatelessWidget {
  const _NotificationHost();

  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final phone = media.size.width < ThBreakpoint.sm;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final startInset = rtl ? media.padding.right : media.padding.left;
    final endInset = rtl ? media.padding.left : media.padding.right;
    return PositionedDirectional(
      top: media.padding.top + ThSpace.gutter,
      start: phone ? ThSpace.gutter + startInset : null,
      end: ThSpace.gutter + endInset,
      width: phone ? null : ThNotification.width,
      child: m.Material(
        type: m.MaterialType.transparency,
        child: Semantics(
          container: true,
          explicitChildNodes: true,
          label: context.th.strings.notificationRegion,
          child: ListenableBuilder(
            listenable: Listenable.merge([_NotificationStack.items, _NotificationStack.leaving]),
            builder: (context, _) => Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Newest on top.
                for (final n in _NotificationStack.items.value.reversed)
                  _NotificationPresenter(
                    key: ValueKey(n.id),
                    data: n,
                    phone: phone,
                    leaving: _NotificationStack.leaving.value.contains(n.id),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _NotificationPresenter extends StatefulWidget {
  const _NotificationPresenter({required this.data, required this.phone, required this.leaving, super.key});
  final _NotificationData data;
  final bool phone;
  final bool leaving;

  @override
  State<_NotificationPresenter> createState() => _NotificationPresenterState();
}

class _NotificationPresenterState extends State<_NotificationPresenter> with SingleTickerProviderStateMixin {
  late final _motion = AnimationController(vsync: this);
  Timer? _timer;
  bool _started = false;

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
  void didUpdateWidget(_NotificationPresenter old) {
    super.didUpdateWidget(old);
    if (widget.leaving && !old.leaving) _exit();
  }

  void _startTimer() {
    _timer?.cancel();
    final d = widget.data.duration;
    if (d > Duration.zero) _timer = Timer(d, () => _NotificationStack.dismiss(widget.data.id));
  }

  Future<void> _exit() async {
    _timer?.cancel();
    final id = widget.data.id;
    try {
      await _motion.reverse().orCancel;
    } on TickerCanceled {
      // Disposed mid-exit: still leave the stack.
    }
    _NotificationStack.gone(id);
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
    final still = context.th.reduceMotion;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    // From its edge: the top on phones, the end side in the corner.
    final from = still
        ? Offset.zero
        : widget.phone
        ? const Offset(0, -.5)
        : Offset(rtl ? -.5 : .5, 0);
    return SizeTransition(
      sizeFactor: enter,
      alignment: Alignment.bottomCenter,
      child: Padding(
        padding: const EdgeInsets.only(bottom: Sp.x2),
        child: FadeTransition(
          opacity: enter,
          child: SlideTransition(
            position: Tween(begin: from, end: Offset.zero).animate(enter),
            child: MouseRegion(
              onEnter: (_) => _timer?.cancel(),
              onExit: (_) {
                if (!widget.leaving) _startTimer();
              },
              child: ThNotification(
                title: data.title,
                body: data.body,
                tone: data.tone,
                actions: data.actions,
                closeLabel: data.closeLabel,
                onClose: () => _NotificationStack.dismiss(data.id),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
