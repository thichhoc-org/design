import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'icon_button.dart';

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
/// Anatomy: drag handle (bottom only) · header with [title] and a close × ·
/// scrolling [child] · [actions] pinned at the foot. A bottom sheet is up to
/// [ThSize.appWidth] wide and at most 90 % of the screen tall; an end sheet
/// is full height and up to [ThSize.appWidth] wide. When dismissible, the
/// ×, scrim tap, Esc, system back and (bottom) a downward swipe close it.
/// The keyboard pushes a bottom sheet up.
class ThSheet extends StatelessWidget {
  const ThSheet({
    required this.title,
    required this.child,
    this.side = ThSheetSide.bottom,
    this.actions = const [],
    this.onClose,
    this.closeLabel,
    super.key,
  });

  final String title;
  final Widget child;
  final ThSheetSide side;

  /// One or two [ThButton]s, sharing the width.
  final List<Widget> actions;

  /// The × in the header; null hides it. [ThSheet.show] wires it to close
  /// the sheet when it is dismissible.
  final VoidCallback? onClose;

  /// Accessible name of the ×; null = the theme's `strings.close`.
  final String? closeLabel;

  /// Tallest a bottom sheet grows, as a share of the screen height.
  static const double _maxHeightFactor = .9;

  /// Opens a sheet and completes with the value passed to `Navigator.pop`.
  static Future<T?> show<T>(
    BuildContext context, {
    required String title,
    required WidgetBuilder builder,
    ThSheetSide side = ThSheetSide.bottom,
    List<Widget> Function(BuildContext context)? actions,
    bool dismissible = true,
    String? closeLabel,
    String? barrierLabel,
  }) {
    final th = context.th;
    return showGeneralDialog<T>(
      context: context,
      barrierDismissible: dismissible,
      barrierLabel: barrierLabel ?? th.strings.close,
      barrierColor: th.colors.scrim.withValues(alpha: Th.scrimOpacity),
      transitionDuration: th.duration(ThMotion.durationSlow),
      pageBuilder: (context, _, _) => PopScope(
        canPop: dismissible,
        child: _SwipeToClose(
          enabled: dismissible && side == ThSheetSide.bottom,
          child: ThSheet(
            title: title,
            side: side,
            actions: actions?.call(context) ?? const [],
            closeLabel: closeLabel,
            onClose: dismissible ? () => Navigator.of(context).maybePop() : null,
            child: builder(context),
          ),
        ),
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
    // The end sheet is full height against the edge: square corners.
    final radius = bottom ? const BorderRadiusDirectional.vertical(top: r) : null;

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
            // Bottom: the lower edge is off-screen, so a full border reads
            // as top + sides.
            border: bottom
                ? Border.all(color: c.rule, width: Th.border)
                : BorderDirectional(
                    start: BorderSide(color: c.rule, width: Th.border),
                  ),
            boxShadow: thShadow(3, dark: th.isDark),
          ),
          padding: EdgeInsets.only(
            top: bottom ? Sp.x2 : media.padding.top,
            bottom: Sp.x6 + (media.viewInsets.bottom > 0 ? 0 : media.padding.bottom),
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
                    decoration: BoxDecoration(color: c.ruleStrong, borderRadius: BorderRadius.circular(ThRadius.pill)),
                  ),
                ),
              Padding(
                padding: const EdgeInsetsDirectional.only(start: Sp.x6, end: Sp.x3, top: Sp.x2, bottom: Sp.x2),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: ThSize.hit),
                  child: Row(
                    spacing: Sp.x3,
                    children: [
                      Expanded(
                        child: Semantics(
                          header: true,
                          child: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: th.text.title),
                        ),
                      ),
                      if (onClose case final close?)
                        ThIconButton(
                          icon: ThIcons.close,
                          label: closeLabel ?? context.th.strings.close,
                          tooltip: false,
                          onPressed: close,
                        ),
                    ],
                  ),
                ),
              ),
              Flexible(
                fit: bottom ? FlexFit.loose : FlexFit.tight,
                child: SingleChildScrollView(
                  padding: const EdgeInsets.symmetric(horizontal: Sp.x6),
                  child: child,
                ),
              ),
              if (actions.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.fromLTRB(Sp.x6, Sp.x4, Sp.x6, 0),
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
      final room = media.size.height - media.viewInsets.bottom;
      return Padding(
        padding: EdgeInsets.only(bottom: media.viewInsets.bottom),
        child: Align(
          alignment: Alignment.bottomCenter,
          child: ConstrainedBox(
            constraints: BoxConstraints(
              maxWidth: ThSize.appWidth,
              maxHeight: (room * _maxHeightFactor).clamp(0, room - media.padding.top),
            ),
            child: panel,
          ),
        ),
      );
    }
    return Align(
      alignment: AlignmentDirectional.centerEnd,
      child: SizedBox(width: media.size.width.clamp(0, ThSize.appWidth), height: double.infinity, child: panel),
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
