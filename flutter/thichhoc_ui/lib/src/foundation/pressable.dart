import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

import '../theme.dart';
import '../tokens.g.dart';

/// The interaction states a [Pressable] reports to its builder.
@immutable
class PressState {
  const PressState({required this.pressed, required this.hovered, required this.focused, required this.enabled});

  /// A pointer is down on it.
  final bool pressed;

  /// A mouse is over it (web, desktop).
  final bool hovered;

  /// It has keyboard focus and the platform shows focus highlights.
  final bool focused;

  /// It reacts to input.
  final bool enabled;
}

/// The shared press core of every tappable widget: one semantics node (a
/// button named [label], or [semantics] when the caller describes itself),
/// keyboard focus, Enter/Space to activate, and pressed / hovered / focused
/// state for [builder] to paint. [onPressed] null → disabled: no taps, no
/// focus, no state changes.
class Pressable extends StatefulWidget {
  const Pressable({
    required this.onPressed,
    required this.builder,
    this.label,
    this.semantics,
    this.focusNode,
    this.autofocus = false,
    this.mouseCursor,
    this.mergeChildren = false,
    super.key,
  });

  final VoidCallback? onPressed;

  /// Builds the visual for the current state.
  final Widget Function(BuildContext context, PressState state) builder;

  /// The accessible name; the subtree's own semantics are excluded.
  final String? label;

  /// Replaces the default button semantics (checkbox, radio, switch…). The
  /// subtree's own semantics are excluded either way.
  final SemanticsProperties? semantics;

  final FocusNode? focusNode;
  final bool autofocus;
  final MouseCursor? mouseCursor;

  /// Keep the subtree's semantics and merge them into this node (cards and
  /// rows whose content is the name) instead of excluding them.
  final bool mergeChildren;

  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool _pressed = false;
  bool _hovered = false;
  bool _focused = false;

  FocusNode? _ownFocus;

  bool get _enabled => widget.onPressed != null;
  FocusNode get _focusNode => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'Pressable'));

  @override
  void dispose() {
    _ownFocus?.dispose();
    super.dispose();
  }

  void _set(void Function() change) => setState(change);

  @override
  void didUpdateWidget(Pressable old) {
    super.didUpdateWidget(old);
    // Disabled mid-press: no tap-up will ever arrive.
    if (!_enabled) _pressed = false;
  }

  @override
  Widget build(BuildContext context) {
    final onPressed = widget.onPressed;
    final props = widget.semantics ?? SemanticsProperties(button: true, label: widget.label);
    final node = Semantics.fromProperties(
      container: true,
      excludeSemantics: !widget.mergeChildren,
      properties: SemanticsProperties(
        button: props.button,
        checked: props.checked,
        mixed: props.mixed,
        toggled: props.toggled,
        selected: props.selected,
        inMutuallyExclusiveGroup: props.inMutuallyExclusiveGroup,
        header: props.header,
        link: props.link,
        expanded: props.expanded,
        onDismiss: props.onDismiss,
        label: props.label,
        value: props.value,
        hint: props.hint,
        enabled: _enabled,
        onTap: onPressed,
        // Focus's own semantics sit under excludeSemantics: restate them.
        // (a non-null `focused` also marks the node focusable).
        focused: _enabled ? _focusNode.hasFocus : null,
        onFocus: _enabled ? _focusNode.requestFocus : null,
      ),
      child: FocusableActionDetector(
        enabled: _enabled,
        focusNode: _focusNode,
        onFocusChange: (_) => _set(() {}),
        autofocus: widget.autofocus,
        mouseCursor: _enabled ? (widget.mouseCursor ?? SystemMouseCursors.click) : MouseCursor.defer,
        actions: {
          ActivateIntent: CallbackAction<ActivateIntent>(
            onInvoke: (_) {
              onPressed?.call();
              return null;
            },
          ),
        },
        onShowFocusHighlight: (v) => _set(() => _focused = v),
        onShowHoverHighlight: (v) => _set(() => _hovered = v),
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onPressed,
          onTapDown: _enabled ? (_) => _set(() => _pressed = true) : null,
          onTapUp: _enabled ? (_) => _set(() => _pressed = false) : null,
          onTapCancel: _enabled ? () => _set(() => _pressed = false) : null,
          child: widget.builder(
            context,
            PressState(pressed: _pressed, hovered: _hovered, focused: _focused, enabled: _enabled),
          ),
        ),
      ),
    );
    return widget.mergeChildren ? MergeSemantics(child: node) : node;
  }
}

/// Paints the focus ring from the `focus` tokens without changing the child's
/// layout: an [ThFocus.inner] ring (`ink`, [ThFocus.innerWidth] wide) right
/// against the child — it carries WCAG 1.4.11's 3:1 on every surface — and
/// the [ThFocus.halo] (`pollen`, [ThFocus.haloWidth]) outside it. [inside]
/// draws it inside the child's edge instead (inner ring on the edge, halo
/// inside it), for full-width rows whose neighbours would cover an outer ring.
class FocusRing extends StatelessWidget {
  const FocusRing({
    required this.visible,
    required this.radius,
    required this.child,
    this.circle = false,
    this.inside = false,
    super.key,
  });

  final bool visible;
  final double radius;
  final bool circle;
  final bool inside;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    // Always the same tree, painter or not: wrapping the child only while
    // focused would remount it — a text field would lose its editing state
    // the moment it gains focus.
    return CustomPaint(
      foregroundPainter: visible
          ? _RingPainter(inner: ThFocus.inner(c), halo: ThFocus.halo(c), radius: radius, circle: circle, inside: inside)
          : null,
      child: child,
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter({
    required this.inner,
    required this.halo,
    required this.radius,
    required this.circle,
    required this.inside,
  });

  final Color inner;
  final Color halo;
  final double radius;
  final bool circle;
  final bool inside;

  @override
  void paint(Canvas canvas, Size size) {
    const innerW = ThFocus.innerWidth;
    const bandW = ThFocus.innerWidth + ThFocus.haloWidth;
    // Signed distance from the child's edge to each stroke's centre line
    // (positive = outside). The halo fills the whole band and the inner ring
    // is painted over its near side, so no seam shows between the two.
    final innerAt = inside ? -innerW / 2 : ThFocus.offset + innerW / 2;
    final bandAt = inside ? -bandW / 2 : ThFocus.offset + bandW / 2;
    _stroke(canvas, size, bandAt, bandW, halo);
    _stroke(canvas, size, innerAt, innerW, inner);
  }

  void _stroke(Canvas canvas, Size size, double at, double width, Color color) {
    final rect = (Offset.zero & size).inflate(at);
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = width;
    if (circle) {
      canvas.drawOval(rect, paint);
    } else {
      canvas.drawRRect(
        RRect.fromRectAndRadius(rect, Radius.circular((radius + at).clamp(0, double.infinity))),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(_RingPainter old) =>
      old.inner != inner || old.halo != halo || old.radius != radius || old.circle != circle || old.inside != inside;
}

/// Pads [child] vertically so the hit area is at least [ThSize.hit] tall,
/// while the drawn control keeps its own height (sm controls).
class HitPad extends StatelessWidget {
  const HitPad({required this.height, required this.child, super.key});

  /// The drawn height of the control.
  final double height;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final pad = height >= ThSize.hit ? 0.0 : (ThSize.hit - height) / 2;
    if (pad == 0) return child;
    return Padding(
      padding: EdgeInsets.symmetric(vertical: pad),
      child: child,
    );
  }
}
