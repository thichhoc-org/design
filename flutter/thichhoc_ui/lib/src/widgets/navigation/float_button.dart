import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../icons.dart';
import '../../theme.dart';
import '../../tokens.g.dart';

/// [ThFloatButton] looks.
enum ThFloatButtonVariant {
  /// Filled accent. The default.
  primary,

  /// Card surface with a hairline border.
  secondary,
}

/// A round button that floats over the content at the bottom-end corner, for
/// the one action a screen is about. Only the button: place it with
/// `ThAppShell(floatButton: …)` (above the bottom nav, inside the safe area),
/// a `Stack` or `Scaffold.floatingActionButton`.
/// Spec: docs/components/float-button.md.
class ThFloatButton extends StatelessWidget {
  const ThFloatButton({
    required this.icon,
    required this.label,
    required this.onPressed,
    this.variant = ThFloatButtonVariant.primary,
    this.extended = false,
    super.key,
  });

  final IconData icon;

  /// The accessible name, and the text when [extended].
  final String label;

  /// null → disabled.
  final VoidCallback? onPressed;
  final ThFloatButtonVariant variant;

  /// Shows [label] beside the icon in a pill.
  final bool extended;

  @override
  Widget build(BuildContext context) =>
      _FloatBody(icon: icon, label: label, onPressed: onPressed, variant: variant, extended: extended);
}

class _FloatBody extends StatelessWidget {
  const _FloatBody({
    required this.icon,
    required this.label,
    required this.onPressed,
    required this.variant,
    this.extended = false,
    this.expanded,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onPressed;
  final ThFloatButtonVariant variant;
  final bool extended;

  /// A group trigger's open state.
  final bool? expanded;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final side = th.sizes.controlLg;
    return Pressable(
      onPressed: onPressed,
      semantics: SemanticsProperties(button: true, label: label, expanded: expanded),
      builder: (context, s) {
        final active = s.enabled && (s.hovered || s.pressed);
        final primary = variant == ThFloatButtonVariant.primary;
        final bg = primary ? (active ? c.accentStrong : c.accent) : (active ? c.paperShade : c.paperCard);
        final fg = primary ? c.onAccent : c.ink;
        // Dark has no shadows: a hairline carries the edge.
        final edge = !primary || th.isDark ? Border.all(color: c.rule, width: Th.border) : null;
        final glyph = Icon(icon, size: ThSize.iconLg, color: fg);
        return Opacity(
          opacity: s.enabled ? 1 : Th.disabledOpacity,
          child: FocusRing(
            visible: s.focused,
            radius: ThRadius.pill,
            circle: !extended,
            child: AnimatedContainer(
              duration: th.duration(ThMotion.durationFast),
              height: side,
              width: extended ? null : side,
              padding: extended ? const EdgeInsets.symmetric(horizontal: Sp.x5) : EdgeInsets.zero,
              // a circle centres its icon; a pill hugs its row
              alignment: extended ? null : Alignment.center,
              decoration: BoxDecoration(
                color: bg,
                borderRadius: BorderRadius.circular(ThRadius.pill),
                border: edge,
                boxShadow: thShadow(2, dark: th.isDark),
              ),
              child: extended
                  ? Row(
                      mainAxisSize: MainAxisSize.min,
                      spacing: Sp.x2,
                      children: [
                        glyph,
                        Text(label, maxLines: 1, style: th.text.label.copyWith(color: fg)),
                      ],
                    )
                  : glyph,
            ),
          ),
        );
      },
    );
  }
}

/// A stack of [ThFloatButton]s (and a [ThBackToTop]) bottom-up, 12 apart.
/// Give [icon] and [label] to make it collapsible: one trigger shows the
/// others above it; its icon becomes a cross while open, Esc closes it.
class ThFloatButtonGroup extends StatefulWidget {
  const ThFloatButtonGroup({
    required this.children,
    this.icon,
    this.label,
    this.open,
    this.initiallyOpen = false,
    this.onOpenChanged,
    this.variant = ThFloatButtonVariant.primary,
    super.key,
  }) : assert((icon == null) == (label == null), 'A collapsible group needs both icon and label.');

  /// Top first, as they are drawn.
  final List<Widget> children;

  /// The trigger's icon; null → always open, no trigger.
  final IconData? icon;

  /// The trigger's name.
  final String? label;

  /// Controlled open state; null → the group keeps its own.
  final bool? open;
  final bool initiallyOpen;
  final ValueChanged<bool>? onOpenChanged;

  /// The trigger's look.
  final ThFloatButtonVariant variant;

  @override
  State<ThFloatButtonGroup> createState() => _ThFloatButtonGroupState();
}

class _ThFloatButtonGroupState extends State<ThFloatButtonGroup> {
  late bool _inner = widget.initiallyOpen;

  bool get _open => widget.open ?? _inner;

  void _set(bool v) {
    if (widget.open == null) setState(() => _inner = v);
    widget.onOpenChanged?.call(v);
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final icon = widget.icon;
    Widget stack(List<Widget> children) => Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.end,
      spacing: Sp.x3,
      children: children,
    );
    if (icon == null) return stack(widget.children);
    final open = _open;
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.escape): () {
          if (_open) _set(false);
        },
      },
      child: stack([
        // Collapsed children are not built: out of the tab order and the
        // semantics tree.
        if (open)
          TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: 1),
            duration: th.duration(ThMotion.durationFast),
            curve: ThMotion.easeEnter,
            builder: (context, t, child) => Opacity(
              opacity: t,
              child: Transform.scale(scale: .9 + .1 * t, alignment: Alignment.bottomCenter, child: child),
            ),
            child: stack(widget.children),
          ),
        _FloatBody(
          icon: open ? ThIcons.close : icon,
          label: widget.label!,
          variant: widget.variant,
          expanded: open,
          onPressed: () => _set(!open),
        ),
      ]),
    );
  }
}

/// Scrolls [controller] back to the top. Shows once it has scrolled one
/// viewport height; hidden (and out of the tab order) before.
class ThBackToTop extends StatefulWidget {
  const ThBackToTop({required this.controller, this.label, this.variant = ThFloatButtonVariant.secondary, super.key});

  /// The page's scroll controller (`ThAppShell(scrollController:)` gives
  /// the shell's).
  final ScrollController controller;

  /// null = the theme's `strings.backToTop`.
  final String? label;
  final ThFloatButtonVariant variant;

  @override
  State<ThBackToTop> createState() => _ThBackToTopState();
}

class _ThBackToTopState extends State<ThBackToTop> {
  bool _shown = false;

  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_check);
    WidgetsBinding.instance.addPostFrameCallback((_) => _check());
  }

  @override
  void didUpdateWidget(ThBackToTop old) {
    super.didUpdateWidget(old);
    if (old.controller != widget.controller) {
      old.controller.removeListener(_check);
      widget.controller.addListener(_check);
    }
  }

  @override
  void dispose() {
    widget.controller.removeListener(_check);
    super.dispose();
  }

  void _check() {
    if (!mounted || !widget.controller.hasClients) return;
    final p = widget.controller.position;
    final shown = p.hasViewportDimension && p.pixels > p.viewportDimension;
    if (shown != _shown) setState(() => _shown = shown);
  }

  void _up() {
    final duration = context.th.duration(ThMotion.durationSlow);
    if (duration == Duration.zero) {
      widget.controller.jumpTo(0);
    } else {
      widget.controller.animateTo(0, duration: duration, curve: ThMotion.easeStandard);
    }
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final duration = th.duration(ThMotion.durationFast);
    final button = ThFloatButton(
      icon: ThIcons.backToTop,
      label: widget.label ?? th.strings.backToTop,
      variant: widget.variant,
      onPressed: _up,
    );
    return IgnorePointer(
      ignoring: !_shown,
      child: ExcludeFocus(
        excluding: !_shown,
        child: ExcludeSemantics(
          excluding: !_shown,
          child: AnimatedOpacity(
            duration: duration,
            opacity: _shown ? 1 : 0,
            child: AnimatedScale(duration: duration, scale: _shown ? 1 : .9, child: button),
          ),
        ),
      ),
    );
  }
}
