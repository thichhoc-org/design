import 'package:flutter/rendering.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'icon_button.dart';

/// One tab of [ThTabs].
@immutable
class ThTabItem<T> {
  const ThTabItem({required this.value, required this.label, this.enabled = true, this.content, this.closable = false});

  final T value;
  final String label;
  final bool enabled;

  /// The panel shown while this tab is selected. Leave every item's content
  /// null to show your own section from `onChanged`.
  final Widget? content;

  /// Shows a close button (with [ThTabs.onClose]); Delete / Backspace on the
  /// focused tab closes it too.
  final bool closable;
}

/// [ThTabs] looks.
enum ThTabsVariant {
  /// Labels over a hairline; the selected one underlined in accent.
  underline,

  /// Labels as pills; the selected one filled accent-soft.
  pill,

  /// Bordered tabs joined to a bordered panel, for editor-like sets of
  /// documents.
  card,
}

/// Which panels of a [ThTabs] are mounted.
enum ThTabsPanelMount {
  /// Only the selected one: leaving a tab drops its state. The default.
  selected,

  /// Each one from its first visit on (lazy; keeps its state after).
  visited,

  /// All of them from the start.
  all,
}

/// A row of tabs that switches between sibling sections of one screen. With
/// items' `content` it also shows the selected panel under the bar; without,
/// it is only the bar and the caller shows the section for [value]. Scrolls
/// sideways when the labels do not fit: the selected tab is kept in view and
/// pointer users get a chevron at each end. Spec: docs/components/tabs.md.
class ThTabs<T> extends StatefulWidget {
  const ThTabs({
    required this.items,
    required this.value,
    required this.onChanged,
    this.variant = ThTabsVariant.underline,
    this.label,
    this.onClose,
    this.onAdd,
    this.addLabel,
    this.panelMount = ThTabsPanelMount.selected,
    super.key,
  });

  final List<ThTabItem<T>> items;
  final T value;
  final ValueChanged<T>? onChanged;
  final ThTabsVariant variant;

  /// The bar's name for screen readers.
  final String? label;

  /// Closes a `closable` tab: remove the item and pick the next value.
  final ValueChanged<T>? onClose;

  /// Shows a "+" button after the last tab.
  final VoidCallback? onAdd;

  /// Name of the "+" button; null = the theme's `strings.addTab`.
  final String? addLabel;
  final ThTabsPanelMount panelMount;

  @override
  State<ThTabs<T>> createState() => _ThTabsState<T>();
}

class _ThTabsState<T> extends State<ThTabs<T>> {
  final _scroll = ScrollController();
  final _keys = <T, GlobalKey>{};
  late final _visited = <T>{widget.value};
  bool _overflow = false;
  bool _canBack = false;
  bool _canForward = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _reveal(animate: false));
  }

  @override
  void didUpdateWidget(ThTabs<T> old) {
    super.didUpdateWidget(old);
    if (old.value != widget.value) {
      _visited.add(widget.value);
      WidgetsBinding.instance.addPostFrameCallback((_) => _reveal(animate: true));
    }
    final values = {for (final i in widget.items) i.value};
    _keys.removeWhere((v, _) => !values.contains(v));
    _visited.removeWhere((v) => !values.contains(v));
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  /// Scrolls the bar just enough for the selected tab to be fully visible.
  void _reveal({required bool animate}) {
    if (!mounted || !_scroll.hasClients) return;
    final object = _keys[widget.value]?.currentContext?.findRenderObject();
    if (object == null || !object.attached) return;
    final viewport = RenderAbstractViewport.maybeOf(object);
    if (viewport == null) return;
    final atStart = viewport.getOffsetToReveal(object, 0).offset;
    final atEnd = viewport.getOffsetToReveal(object, 1).offset;
    final p = _scroll.position;
    final to = p.pixels.clamp(atEnd, atStart).clamp(p.minScrollExtent, p.maxScrollExtent);
    if (to == p.pixels) return;
    final duration = context.th.duration(ThMotion.durationBase);
    if (!animate || duration == Duration.zero) {
      _scroll.jumpTo(to);
    } else {
      _scroll.animateTo(to, duration: duration, curve: ThMotion.easeStandard);
    }
  }

  bool _onMetrics(ScrollMetrics m) {
    final overflow = m.maxScrollExtent > 0;
    final back = m.pixels > m.minScrollExtent;
    final forward = m.pixels < m.maxScrollExtent;
    if (overflow != _overflow || back != _canBack || forward != _canForward) {
      void apply() {
        if (!mounted) return;
        setState(() {
          _overflow = overflow;
          _canBack = back;
          _canForward = forward;
        });
      }

      // Metrics can arrive during layout: change the bar after it.
      if (SchedulerBinding.instance.schedulerPhase == SchedulerPhase.persistentCallbacks) {
        WidgetsBinding.instance.addPostFrameCallback((_) => apply());
      } else {
        apply();
      }
    }
    return false;
  }

  void _page(int direction) {
    if (!_scroll.hasClients) return;
    final p = _scroll.position;
    final to = (p.pixels + direction * p.viewportDimension * .8).clamp(p.minScrollExtent, p.maxScrollExtent);
    final duration = context.th.duration(ThMotion.durationBase);
    if (duration == Duration.zero) {
      _scroll.jumpTo(to);
    } else {
      _scroll.animateTo(to, duration: duration, curve: ThMotion.easeStandard);
    }
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final variant = widget.variant;
    final hairline = variant != ThTabsVariant.pill;
    final change = widget.onChanged;
    final close = widget.onClose;
    final add = widget.onAdd;
    final row = Row(
      spacing: variant == ThTabsVariant.underline ? 0 : Sp.x1,
      children: [
        for (final item in widget.items)
          _Tab(
            key: _keys.putIfAbsent(item.value, GlobalKey.new),
            label: item.label,
            selected: item.value == widget.value,
            variant: variant,
            onTap: change == null || !item.enabled ? null : () => change(item.value),
            onClose: close == null || !item.closable || !item.enabled ? null : () => close(item.value),
          ),
        if (add != null)
          ThIconButton(
            icon: ThIcons.add,
            label: widget.addLabel ?? th.strings.addTab,
            size: ThIconButtonSize.sm,
            tooltip: false,
            onPressed: add,
          ),
      ],
    );

    Widget edge(IconData icon, int direction, bool enabled) => ExcludeSemantics(
      child: ExcludeFocus(
        child: ThIconButton(
          icon: icon,
          label: '',
          size: ThIconButtonSize.sm,
          tooltip: false,
          onPressed: enabled ? () => _page(direction) : null,
        ),
      ),
    );

    final bar = Semantics(
      label: widget.label,
      container: true,
      explicitChildNodes: true,
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: hairline
              ? Border(
                  bottom: BorderSide(color: c.rule, width: Th.border),
                )
              : null,
        ),
        // The bar (and its hairline) spans the available width; the tabs
        // scroll sideways when they need more.
        child: Row(
          children: [
            if (_overflow) edge(ThIcons.chevronLeft, -1, _canBack),
            Expanded(
              key: const ValueKey('tabs'),
              child: NotificationListener<ScrollMetricsNotification>(
                onNotification: (n) => _onMetrics(n.metrics),
                child: NotificationListener<ScrollNotification>(
                  onNotification: (n) => _onMetrics(n.metrics),
                  child: LayoutBuilder(
                    builder: (context, box) => SingleChildScrollView(
                      controller: _scroll,
                      scrollDirection: Axis.horizontal,
                      child: ConstrainedBox(
                        constraints: BoxConstraints(minWidth: box.maxWidth.isFinite ? box.maxWidth : 0),
                        child: row,
                      ),
                    ),
                  ),
                ),
              ),
            ),
            if (_overflow) edge(ThIcons.chevronRight, 1, _canForward),
          ],
        ),
      ),
    );

    if (!widget.items.any((i) => i.content != null)) return bar;

    bool mounted(ThTabItem<T> item) => switch (widget.panelMount) {
      ThTabsPanelMount.selected => item.value == widget.value,
      ThTabsPanelMount.visited => _visited.contains(item.value),
      ThTabsPanelMount.all => true,
    };
    Widget panel = Stack(
      children: [
        for (final item in widget.items)
          if (item.content != null && mounted(item))
            Offstage(
              key: ValueKey<Object?>(item.value),
              offstage: item.value != widget.value,
              child: TickerMode(enabled: item.value == widget.value, child: item.content!),
            ),
      ],
    );
    panel = variant == ThTabsVariant.card
        ? CustomPaint(
            painter: _CardPanelPainter(fill: c.paperCard, stroke: c.rule),
            child: Padding(padding: const EdgeInsets.all(Sp.x4), child: panel),
          )
        : Padding(
            padding: const EdgeInsets.only(top: Sp.x4),
            child: panel,
          );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [bar, panel],
    );
  }
}

class _Tab extends StatelessWidget {
  const _Tab({
    required this.label,
    required this.selected,
    required this.variant,
    required this.onTap,
    required this.onClose,
    super.key,
  });

  final String label;
  final bool selected;
  final ThTabsVariant variant;
  final VoidCallback? onTap;
  final VoidCallback? onClose;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final duration = th.duration(ThMotion.durationFast);
    final close = onClose;
    Widget tab = Pressable(
      onPressed: onTap,
      semantics: SemanticsProperties(
        button: true,
        selected: selected,
        label: label,
        onDismiss: close,
        hint: close == null ? null : thFormat(th.strings.closeTab, {'label': label}),
      ),
      builder: (context, s) {
        final active = s.hovered || s.pressed;
        final Color fg = switch (variant) {
          ThTabsVariant.card => selected || active ? c.ink : c.inkSoft,
          _ => selected ? c.accent : (active ? c.ink : c.inkSoft),
        };
        Widget text = Text(label, maxLines: 1, style: th.text.label.copyWith(color: fg));
        if (close != null) {
          text = Row(
            mainAxisSize: MainAxisSize.min,
            spacing: Sp.x1,
            children: [
              text,
              _CloseButton(onPressed: close),
            ],
          );
        }
        Widget ring(Widget w, double radius) => FocusRing(visible: s.focused, radius: radius, child: w);
        final Widget tab;
        switch (variant) {
          case ThTabsVariant.underline:
            final height = context.th.sizes.controlMd;
            tab = HitPad(
              height: height,
              child: ring(
                ConstrainedBox(
                  constraints: BoxConstraints(minHeight: height),
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      Padding(
                        padding: close == null
                            ? const EdgeInsets.symmetric(horizontal: Sp.x3)
                            : const EdgeInsetsDirectional.only(start: Sp.x3, end: Sp.x1),
                        child: text,
                      ),
                      // The selected bar: 2 px, as wide as the label.
                      Positioned(
                        left: Sp.x3,
                        right: Sp.x3,
                        bottom: 0,
                        height: Th.borderStrong,
                        child: AnimatedOpacity(
                          duration: duration,
                          opacity: selected ? 1 : 0,
                          child: ColoredBox(color: c.accent),
                        ),
                      ),
                    ],
                  ),
                ),
                ThRadius.sm,
              ),
            );
          case ThTabsVariant.pill:
            final height = context.th.sizes.controlSm;
            tab = HitPad(
              height: height,
              child: ring(
                AnimatedContainer(
                  duration: duration,
                  constraints: BoxConstraints(minHeight: height),
                  padding: close == null
                      ? const EdgeInsets.symmetric(horizontal: Sp.x4)
                      : const EdgeInsetsDirectional.only(start: Sp.x4, end: Sp.x1),
                  decoration: BoxDecoration(
                    color: selected ? c.accentSoft : Th.transparent,
                    borderRadius: BorderRadius.circular(ThRadius.pill),
                  ),
                  child: Center(widthFactor: 1, heightFactor: 1, child: text),
                ),
                ThRadius.pill,
              ),
            );
          case ThTabsVariant.card:
            final height = context.th.sizes.controlMd;
            tab = HitPad(
              height: height,
              child: ring(
                CustomPaint(
                  painter: _CardTabPainter(fill: selected ? c.paperCard : c.paperShade, stroke: c.rule, open: selected),
                  child: ConstrainedBox(
                    constraints: BoxConstraints(minHeight: height),
                    child: Padding(
                      padding: EdgeInsetsDirectional.only(start: Sp.x4, end: close == null ? Sp.x4 : Sp.x1),
                      child: Center(widthFactor: 1, child: text),
                    ),
                  ),
                ),
                ThRadius.md,
              ),
            );
        }
        return Opacity(opacity: s.enabled ? 1 : Th.disabledOpacity, child: tab);
      },
    );
    if (close != null) {
      tab = CallbackShortcuts(
        bindings: {
          const SingleActivator(LogicalKeyboardKey.delete): close,
          const SingleActivator(LogicalKeyboardKey.backspace): close,
        },
        child: tab,
      );
    }
    return tab;
  }
}

/// The cross of a closable tab: pointer only (the tab's Delete key and its
/// dismiss action serve keyboards and screen readers).
class _CloseButton extends StatelessWidget {
  const _CloseButton({required this.onPressed});

  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return ExcludeFocus(
      child: Pressable(
        onPressed: onPressed,
        builder: (context, s) {
          final active = s.hovered || s.pressed;
          return SizedBox(
            width: Sp.x8,
            height: Sp.x8,
            child: Center(
              child: AnimatedContainer(
                duration: th.duration(ThMotion.durationFast),
                width: Sp.x6,
                height: Sp.x6,
                decoration: BoxDecoration(color: active ? c.paperShade : Th.transparent, shape: BoxShape.circle),
                child: Icon(ThIcons.close, size: ThSize.iconSm, color: active ? c.ink : c.inkFaint),
              ),
            ),
          );
        },
      ),
    );
  }
}

/// A card tab: rounded top corners, a hairline on three sides; [open] (the
/// selected tab) also covers the bar's line under it, so it opens into the
/// panel.
class _CardTabPainter extends CustomPainter {
  _CardTabPainter({required this.fill, required this.stroke, required this.open});

  final Color fill;
  final Color stroke;
  final bool open;

  @override
  void paint(Canvas canvas, Size size) {
    const r = ThRadius.md;
    const half = Th.border / 2;
    canvas.drawRRect(
      RRect.fromRectAndCorners(
        Offset.zero & size,
        topLeft: const Radius.circular(r),
        topRight: const Radius.circular(r),
      ),
      Paint()..color = fill,
    );
    final outline = Path()
      ..moveTo(half, size.height)
      ..lineTo(half, r)
      ..arcToPoint(const Offset(r, half), radius: const Radius.circular(r - half))
      ..lineTo(size.width - r, half)
      ..arcToPoint(Offset(size.width - half, r), radius: const Radius.circular(r - half))
      ..lineTo(size.width - half, size.height);
    if (!open) {
      outline
        ..moveTo(0, size.height - half)
        ..lineTo(size.width, size.height - half);
    }
    canvas.drawPath(
      outline,
      Paint()
        ..color = stroke
        ..style = PaintingStyle.stroke
        ..strokeWidth = Th.border,
    );
  }

  @override
  bool shouldRepaint(_CardTabPainter old) => old.fill != fill || old.stroke != stroke || old.open != open;
}

/// The card panel: the bar's line is its top; a hairline down the sides and
/// along the rounded bottom.
class _CardPanelPainter extends CustomPainter {
  _CardPanelPainter({required this.fill, required this.stroke});

  final Color fill;
  final Color stroke;

  @override
  void paint(Canvas canvas, Size size) {
    const r = ThRadius.md;
    const half = Th.border / 2;
    canvas.drawRRect(
      RRect.fromRectAndCorners(
        Offset.zero & size,
        bottomLeft: const Radius.circular(r),
        bottomRight: const Radius.circular(r),
      ),
      Paint()..color = fill,
    );
    final outline = Path()
      ..moveTo(half, 0)
      ..lineTo(half, size.height - r)
      ..arcToPoint(Offset(r, size.height - half), radius: const Radius.circular(r - half), clockwise: false)
      ..lineTo(size.width - r, size.height - half)
      ..arcToPoint(
        Offset(size.width - half, size.height - r),
        radius: const Radius.circular(r - half),
        clockwise: false,
      )
      ..lineTo(size.width - half, 0);
    canvas.drawPath(
      outline,
      Paint()
        ..color = stroke
        ..style = PaintingStyle.stroke
        ..strokeWidth = Th.border,
    );
  }

  @override
  bool shouldRepaint(_CardPanelPainter old) => old.fill != fill || old.stroke != stroke;
}
