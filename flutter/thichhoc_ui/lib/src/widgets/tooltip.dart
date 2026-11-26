import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/popup.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// A short hint next to a control: shown when a mouse hovers it (after
/// [delay]), at once when it gets keyboard focus, and for a moment after a
/// long press on touch. React's `Tooltip`. Spec: docs/components/tooltip.md.
///
/// A tooltip is never the only place information lives: the [child] must
/// already say the same thing (its text, or a [ThIconButton]'s `label`).
/// Anything people need to read goes on the page or in a [ThPopover].
///
/// ```dart
/// ThTooltip(message: 'Sao chép liên kết', child: ThIconButton(..., tooltip: false))
/// ```
class ThTooltip extends StatefulWidget {
  const ThTooltip({
    required this.message,
    required this.child,
    this.side = ThPopupSide.top,
    this.delay = defaultDelay,
    this.disabled = false,
    this.excludeFromSemantics = false,
    super.key,
  });

  /// A few words.
  final String message;

  /// The trigger.
  final Widget child;

  /// Where it opens; flips when there is no room.
  final ThPopupSide side;

  /// How long a mouse must rest on the trigger. Keyboard focus shows it at once.
  final Duration delay;

  /// Never opens.
  final bool disabled;

  /// Leave [message] out of the semantics tree — when the child's own name
  /// already is the message (an icon button's label).
  final bool excludeFromSemantics;

  /// The contract's hover delay, the same as the web's `TOOLTIP_DELAY`.
  static const defaultDelay = Duration(milliseconds: 500);

  /// The widest a tooltip grows: 60 units.
  static const maxWidth = Sp.x10 * 6;

  @override
  State<ThTooltip> createState() => _ThTooltipState();
}

class _ThTooltipState extends State<ThTooltip> {
  final _tooltip = GlobalKey<RawTooltipState>();

  void _onFocus(bool focused) {
    if (focused) {
      if (FocusManager.instance.highlightMode == FocusHighlightMode.traditional) {
        _tooltip.currentState?.ensureTooltipVisible();
      }
    } else {
      RawTooltip.dismissAllToolTips();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (widget.disabled) return widget.child;
    final th = context.th;
    final safe = MediaQuery.paddingOf(context);
    final direction = Directionality.of(context);
    return RawTooltip(
      key: _tooltip,
      semanticsTooltip: widget.excludeFromSemantics ? null : widget.message,
      hoverDelay: widget.delay,
      animationStyle: AnimationStyle(
        curve: ThMotion.easeEnter,
        reverseCurve: ThMotion.easeExit,
        duration: th.duration(ThMotion.durationFast),
        reverseDuration: th.duration(ThMotion.durationFast),
      ),
      positionDelegate: (p) => thPlacePopup(
        anchor: Rect.fromCenter(center: p.target, width: p.targetSize.width, height: p.targetSize.height),
        child: p.tooltipSize,
        area: p.overlaySize,
        side: widget.side,
        safe: safe,
        direction: direction,
      ),
      tooltipBuilder: (context, animation) => FadeTransition(
        opacity: animation,
        child: _Bubble(message: widget.message),
      ),
      child: Focus(
        canRequestFocus: false,
        skipTraversal: true,
        includeSemantics: false,
        onFocusChange: _onFocus,
        child: widget.child,
      ),
    );
  }
}

class _Bubble extends StatelessWidget {
  const _Bubble({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    final style = context.th.text.small.copyWith(color: c.paper);
    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: ThTooltip.maxWidth),
      child: DecoratedBox(
        decoration: BoxDecoration(color: c.ink, borderRadius: BorderRadius.circular(ThRadius.sm)),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: Sp.x2, vertical: Sp.x1 * 1.5),
          child: Text(message, style: style),
        ),
      ),
    );
  }
}
