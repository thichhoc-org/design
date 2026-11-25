import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// Where a [ThSheet] comes from.
enum ThSheetSide {
  /// From the bottom edge: the phone default. Swipe down to close.
  bottom,

  /// From the end edge (right in LTR): a side drawer on wide screens.
  end,
}

/// A panel that slides in over the screen for a quick choice or edit
/// without leaving it. Open it with [ThSheet.show].
///
/// Anatomy: drag handle (bottom only) · [title] · scrolling [child] ·
/// [actions] pinned at the foot. Scrim tap, Esc, system back and (bottom)
/// a downward swipe close it. The keyboard pushes a bottom sheet up.
class ThSheet extends StatelessWidget {
  const ThSheet({
    required this.title,
    required this.child,
    this.side = ThSheetSide.bottom,
    this.actions = const [],
    super.key,
  });

  final String title;
  final Widget child;
  final ThSheetSide side;

  /// One or two [ThButton]s, sharing the width.
  final List<Widget> actions;

  /// Opens a sheet and completes with the value passed to `Navigator.pop`.
  static Future<T?> show<T>(
    BuildContext context, {
    required String title,
    required WidgetBuilder builder,
    ThSheetSide side = ThSheetSide.bottom,
    List<Widget> Function(BuildContext context)? actions,
    String barrierLabel = 'Đóng',
  }) {
    final th = context.th;
    return showGeneralDialog<T>(
      context: context,
      barrierDismissible: true,
      barrierLabel: barrierLabel,
      barrierColor: th.colors.scrim.withValues(alpha: Th.scrimOpacity),
      transitionDuration: th.duration(ThMotion.durationSlow),
      pageBuilder: (context, _, _) => _SwipeToClose(
        enabled: side == ThSheetSide.bottom,
        child: ThSheet(title: title, side: side, actions: actions?.call(context) ?? const [], child: builder(context)),
      ),
      transitionBuilder: (context, animation, _, child) {
        final a = CurvedAnimation(parent: animation, curve: ThMotion.easeEnter, reverseCurve: ThMotion.easeExit);
        final rtl = Directionality.of(context) == TextDirection.rtl;
        final from = side == ThSheetSide.bottom ? const Offset(0, 1) : Offset(rtl ? -1 : 1, 0);
        return SlideTransition(
          position: Tween(begin: from, end: Offset.zero).animate(a),
          child: child,
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final media = MediaQuery.of(context);
    final bottom = side == ThSheetSide.bottom;
    const r = Radius.circular(ThRadius.sheet);
    final radius = bottom
        ? const BorderRadiusDirectional.vertical(top: r)
        : const BorderRadiusDirectional.horizontal(start: r);

    final panel = m.Material(
      type: m.MaterialType.transparency,
      child: Semantics(
        scopesRoute: true,
        namesRoute: true,
        explicitChildNodes: true,
        label: title,
        child: Container(
          decoration: BoxDecoration(
            color: c.paperCard,
            borderRadius: radius,
            border: th.isDark ? Border.all(color: c.rule, width: Th.border) : null,
            boxShadow: thShadow(3, dark: th.isDark),
          ),
          padding: EdgeInsets.fromLTRB(
            ThSpace.gutter,
            bottom ? Sp.x2 : media.padding.top + Sp.x6,
            ThSpace.gutter,
            Sp.x4 + (media.viewInsets.bottom > 0 ? 0 : media.padding.bottom),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (bottom)
                Center(
                  child: Container(
                    width: Sp.x10,
                    height: Sp.x1,
                    margin: const EdgeInsets.only(bottom: Sp.x4),
                    decoration: BoxDecoration(color: c.ruleStrong, borderRadius: BorderRadius.circular(ThRadius.pill)),
                  ),
                ),
              Semantics(header: true, child: Text(title, style: th.text.title)),
              Flexible(
                fit: bottom ? FlexFit.loose : FlexFit.tight,
                child: SingleChildScrollView(
                  padding: const EdgeInsets.only(top: Sp.x4),
                  child: child,
                ),
              ),
              if (actions.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: Sp.x4),
                  child: Row(
                    spacing: Sp.x2,
                    children: [for (final a in actions) Expanded(child: a)],
                  ),
                ),
            ],
          ),
        ),
      ),
    );

    if (bottom) {
      return Padding(
        padding: EdgeInsets.only(top: media.padding.top + Sp.x10, bottom: media.viewInsets.bottom),
        child: Align(
          alignment: Alignment.bottomCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: ThSize.appWidth * 1.5),
            child: panel,
          ),
        ),
      );
    }
    return Align(
      alignment: AlignmentDirectional.centerEnd,
      child: SizedBox(
        width: (media.size.width - ThSpace.gutterWide).clamp(0, ThSize.appWidth * .85),
        height: double.infinity,
        child: panel,
      ),
    );
  }
}

/// Lets a bottom sheet follow a downward drag and close past a third of its
/// height or on a fast flick.
class _SwipeToClose extends StatefulWidget {
  const _SwipeToClose({required this.enabled, required this.child});
  final bool enabled;
  final Widget child;

  @override
  State<_SwipeToClose> createState() => _SwipeToCloseState();
}

class _SwipeToCloseState extends State<_SwipeToClose> {
  double _drag = 0;

  /// Logical pixels per second that count as a flick.
  static const _flick = ThSize.controlMd * 16;

  @override
  Widget build(BuildContext context) {
    if (!widget.enabled) return widget.child;
    return GestureDetector(
      onVerticalDragUpdate: (d) => setState(() => _drag = (_drag + d.delta.dy).clamp(0, double.infinity)),
      onVerticalDragEnd: (d) {
        final height = context.size?.height ?? 1;
        if (_drag > height / 3 || d.velocity.pixelsPerSecond.dy > _flick) {
          Navigator.of(context).maybePop();
        } else {
          setState(() => _drag = 0);
        }
      },
      child: Transform.translate(offset: Offset(0, _drag), child: widget.child),
    );
  }
}
