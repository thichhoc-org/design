import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../foundation/popup.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'button.dart';

/// One step of a [ThTour].
@immutable
class ThTourStep {
  const ThTourStep({required this.title, this.body, this.target, this.side = ThPopupSide.bottom});

  /// Names the step's card.
  final String title;

  /// One or two sentences.
  final String? body;

  /// The widget to spotlight; null = a centred card (a welcome, a last word).
  final GlobalKey? target;

  /// Which side of the target the card opens on; flips when there is no room.
  final ThPopupSide side;
}

/// A guided walk through a screen: a spotlight on one control at a time and a
/// card that explains it. Always skippable (Esc, "Bỏ qua"). React's `Tour`.
/// Spec: docs/components/tour.md.
abstract final class ThTour {
  /// Runs the tour over the current screen; completes `true` when the last
  /// step's "Xong" is pressed, `false` when skipped.
  static Future<bool> show(
    BuildContext context, {
    required List<ThTourStep> steps,
    int initial = 0,
    ValueChanged<int>? onCurrentChanged,
    bool spotlight = true,
    String? skipLabel,
    String? previousLabel,
    String? nextLabel,
    String? finishLabel,
  }) async {
    assert(steps.isNotEmpty, 'ThTour.show needs at least one step');
    final th = context.th;
    final finished = await showGeneralDialog<bool>(
      context: context,
      barrierDismissible: false,
      barrierColor: Th.transparent,
      transitionDuration: th.duration(ThMotion.durationBase),
      pageBuilder: (context, _, _) => _TourPage(
        steps: steps,
        initial: initial.clamp(0, steps.length - 1),
        onCurrentChanged: onCurrentChanged,
        spotlight: spotlight,
        skipLabel: skipLabel,
        previousLabel: previousLabel,
        nextLabel: nextLabel,
        finishLabel: finishLabel,
      ),
      transitionBuilder: (context, animation, _, child) => FadeTransition(
        opacity: CurvedAnimation(parent: animation, curve: ThMotion.easeStandard),
        child: child,
      ),
    );
    return finished ?? false;
  }
}

class _TourPage extends StatefulWidget {
  const _TourPage({
    required this.steps,
    required this.initial,
    required this.onCurrentChanged,
    required this.spotlight,
    required this.skipLabel,
    required this.previousLabel,
    required this.nextLabel,
    required this.finishLabel,
  });

  final List<ThTourStep> steps;
  final int initial;
  final ValueChanged<int>? onCurrentChanged;
  final bool spotlight;
  final String? skipLabel;
  final String? previousLabel;
  final String? nextLabel;
  final String? finishLabel;

  @override
  State<_TourPage> createState() => _TourPageState();
}

class _TourPageState extends State<_TourPage> {
  late int _current = widget.initial;

  /// The target's box in this page's coordinates; null for a centred step.
  Rect? _hole;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _go(widget.initial, notify: false));
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Resizes and rotations move the target.
    MediaQuery.sizeOf(context);
    WidgetsBinding.instance.addPostFrameCallback((_) => _measure());
  }

  Future<void> _go(int index, {bool notify = true}) async {
    if (!mounted) return;
    setState(() => _current = index);
    if (notify) widget.onCurrentChanged?.call(index);
    final target = widget.steps[index].target?.currentContext;
    if (target != null && target.mounted) {
      await Scrollable.ensureVisible(
        target,
        alignment: .5,
        duration: context.th.duration(ThMotion.durationBase),
        curve: ThMotion.easeStandard,
      );
    }
    _measure();
  }

  void _measure() {
    if (!mounted) return;
    final target = widget.steps[_current].target?.currentContext;
    final page = context.findRenderObject();
    Rect? hole;
    if (target != null && target.mounted && page != null && target.findRenderObject()?.attached == true) {
      hole = thAnchorRect(target, ancestor: page).inflate(Sp.x2);
    }
    if (hole != _hole) setState(() => _hole = hole);
  }

  void _next() {
    if (_current == widget.steps.length - 1) {
      Navigator.of(context).pop(true);
    } else {
      _go(_current + 1);
    }
  }

  void _back() {
    if (_current > 0) _go(_current - 1);
  }

  void _skip() => Navigator.of(context).pop(false);

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final step = widget.steps[_current];
    final hole = _hole;
    final direction = Directionality.of(context);
    final safe = MediaQuery.paddingOf(context);
    final card = _Card(
      key: ValueKey(_current),
      step: step,
      current: _current,
      total: widget.steps.length,
      onNext: _next,
      onBack: _back,
      onSkip: _skip,
      skipLabel: widget.skipLabel,
      previousLabel: widget.previousLabel,
      nextLabel: widget.nextLabel,
      finishLabel: widget.finishLabel,
    );
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.arrowRight): _next,
        const SingleActivator(LogicalKeyboardKey.arrowLeft): _back,
        const SingleActivator(LogicalKeyboardKey.escape): _skip,
      },
      child: FocusScope(
        autofocus: true,
        child: m.Material(
          type: m.MaterialType.transparency,
          child: TweenAnimationBuilder<Rect?>(
            // A new builder (no slide) when a step gains or loses its target.
            key: ValueKey(hole == null),
            tween: RectTween(end: hole ?? Rect.zero),
            duration: th.duration(ThMotion.durationBase),
            curve: ThMotion.easeStandard,
            builder: (context, rect, _) => Stack(
              fit: StackFit.expand,
              children: [
                // The scrim is not a dismiss target: a stray tap must not end the tour.
                if (widget.spotlight)
                  ExcludeSemantics(
                    child: CustomPaint(
                      painter: _ScrimPainter(hole: hole == null ? null : rect, color: th.colors.scrim),
                    ),
                  ),
                if (hole == null || rect == null)
                  Center(
                    child: Padding(
                      padding: const EdgeInsets.all(ThSpace.gutter),
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: ThPopup.maxWidth),
                        child: card,
                      ),
                    ),
                  )
                else
                  CustomSingleChildLayout(
                    delegate: ThPopupLayout(anchor: rect, side: step.side, safe: safe, direction: direction),
                    child: card,
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// The scrim with a rounded hole around the target.
class _ScrimPainter extends CustomPainter {
  _ScrimPainter({required this.hole, required this.color});

  final Rect? hole;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()..addRect(Offset.zero & size);
    if (hole case final h?) {
      path
        ..addRRect(RRect.fromRectAndRadius(h, const Radius.circular(ThRadius.md)))
        ..fillType = PathFillType.evenOdd;
    }
    canvas.drawPath(path, Paint()..color = color.withValues(alpha: Th.scrimOpacity));
  }

  @override
  bool shouldRepaint(_ScrimPainter old) => old.hole != hole || old.color != color;
}

class _Card extends StatelessWidget {
  const _Card({
    required this.step,
    required this.current,
    required this.total,
    required this.onNext,
    required this.onBack,
    required this.onSkip,
    required this.skipLabel,
    required this.previousLabel,
    required this.nextLabel,
    required this.finishLabel,
    super.key,
  });

  final ThTourStep step;
  final int current;
  final int total;
  final VoidCallback onNext;
  final VoidCallback onBack;
  final VoidCallback onSkip;
  final String? skipLabel;
  final String? previousLabel;
  final String? nextLabel;
  final String? finishLabel;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final t = th.strings;
    final last = current == total - 1;
    final counter = thFormat(t.tourProgress, {'current': current + 1, 'total': total});
    return Semantics(
      scopesRoute: true,
      namesRoute: true,
      explicitChildNodes: true,
      label: step.title,
      child: ThPopupSurface(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: Sp.x3,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              spacing: Sp.x1,
              children: [
                Semantics(header: true, child: Text(step.title, style: th.text.label)),
                if (step.body case final b?) Text(b, style: th.text.small),
              ],
            ),
            Text(counter, style: th.text.caption.copyWith(color: th.colors.inkSoft)),
            Wrap(
              alignment: WrapAlignment.end,
              spacing: Sp.x2,
              runSpacing: Sp.x2,
              children: [
                if (!last)
                  ThButton(
                    label: skipLabel ?? t.tourSkip,
                    size: ThButtonSize.sm,
                    variant: ThButtonVariant.ghost,
                    onPressed: onSkip,
                  ),
                if (current > 0)
                  ThButton(
                    label: previousLabel ?? t.tourPrevious,
                    size: ThButtonSize.sm,
                    variant: ThButtonVariant.secondary,
                    onPressed: onBack,
                  ),
                ThButton(
                  label: last ? (finishLabel ?? t.tourFinish) : (nextLabel ?? t.tourNext),
                  size: ThButtonSize.sm,
                  autofocus: true,
                  onPressed: onNext,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
