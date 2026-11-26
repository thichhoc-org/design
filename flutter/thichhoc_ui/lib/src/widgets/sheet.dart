import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'icon_button.dart';

/// Where a [ThSheet] comes from. Logical sides: [end] is the right in LTR.
enum ThSheetSide {
  /// From the bottom edge: the phone default. Swipe down to close.
  bottom,

  /// From the end edge (right in LTR): a side drawer on wide screens.
  end,

  /// From the top edge, full width.
  top,

  /// From the start edge (left in LTR): the mirror of [end].
  start,
}

/// [ThSheet] sizes. Side sheets ([ThSheetSide.start], [ThSheetSide.end]):
/// the width — [ThSize.appWidth] · [ThSize.readerWidth] ·
/// [ThSize.pageWidth] · the screen. Top and bottom sheets: the height — [sm]
/// fits the content up to 90 % of the screen, [md] at least half of it,
/// [lg] 90 %, [full] the whole screen.
enum ThSheetSize {
  /// The default.
  sm,

  /// Wider / at least half the screen tall.
  md,

  /// Widest / 90 % tall.
  lg,

  /// The whole screen, square corners.
  full,
}

/// A panel that slides in over the screen for a quick choice or edit
/// without leaving it. Open it with [ThSheet.show].
///
/// Anatomy: drag handle (bottom only) · header with [title] and a close × ·
/// scrolling [child] · [actions] pinned at the foot. A bottom sheet is up to
/// [ThSize.appWidth] wide; a top sheet is full width; a side sheet is full
/// height. When dismissible, the ×, scrim tap, Esc, system back and (bottom)
/// a downward swipe close it. The keyboard pushes a bottom sheet up.
///
/// Nested: call [ThSheet.show] (or open a dialog) from inside a sheet; the
/// parent steps back — side sheets move six units toward the centre, top
/// and bottom ones scale to 95 % — until the child closes.
class ThSheet extends StatelessWidget {
  const ThSheet({
    required this.title,
    required this.child,
    this.side = ThSheetSide.bottom,
    this.size = ThSheetSize.sm,
    this.actions = const [],
    this.onClose,
    this.closeLabel,
    super.key,
  });

  final String title;
  final Widget child;
  final ThSheetSide side;
  final ThSheetSize size;

  /// One or two [ThButton]s, sharing the width.
  final List<Widget> actions;

  /// The × in the header; null hides it. [ThSheet.show] wires it to close
  /// the sheet when it is dismissible.
  final VoidCallback? onClose;

  /// Accessible name of the ×; null = the theme's `strings.close`.
  final String? closeLabel;

  /// Tallest a top or bottom sheet grows, as a share of the screen height.
  static const double _maxHeightFactor = .9;

  /// Shortest an `md` top or bottom sheet is.
  static const double _halfFactor = .5;

  /// How a parent sheet scales while a child is open on top of it.
  static const double _stepBackScale = .95;

  /// Opens a sheet and completes with the value passed to `Navigator.pop`.
  static Future<T?> show<T>(
    BuildContext context, {
    required String title,
    required WidgetBuilder builder,
    ThSheetSide side = ThSheetSide.bottom,
    ThSheetSize size = ThSheetSize.sm,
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
            size: size,
            actions: actions?.call(context) ?? const [],
            closeLabel: closeLabel,
            onClose: dismissible ? () => Navigator.of(context).maybePop() : null,
            child: builder(context),
          ),
        ),
      ),
      transitionBuilder: (context, animation, secondary, child) {
        final a = CurvedAnimation(parent: animation, curve: ThMotion.easeEnter, reverseCurve: ThMotion.easeExit);
        final back = CurvedAnimation(parent: secondary, curve: ThMotion.easeStandard);
        final rtl = Directionality.of(context) == TextDirection.rtl;
        // +1 = toward the right / bottom.
        final towardEnd = rtl ? -1.0 : 1.0;
        final from = switch (side) {
          ThSheetSide.bottom => const Offset(0, 1),
          ThSheetSide.top => const Offset(0, -1),
          ThSheetSide.end => Offset(towardEnd, 0),
          ThSheetSide.start => Offset(-towardEnd, 0),
        };
        final slid = SlideTransition(position: Tween(begin: from, end: Offset.zero).animate(a), child: child);
        // Step back while another route (a nested sheet, a dialog) is on top.
        return AnimatedBuilder(
          animation: back,
          child: slid,
          builder: (context, child) {
            final t = back.value;
            if (t == 0) return child!;
            return switch (side) {
              ThSheetSide.end || ThSheetSide.start => Transform.translate(
                offset: Offset((side == ThSheetSide.end ? -towardEnd : towardEnd) * Sp.x6 * t, 0),
                child: child,
              ),
              ThSheetSide.bottom || ThSheetSide.top => Transform.scale(
                scale: 1 - (1 - _stepBackScale) * t,
                alignment: side == ThSheetSide.bottom ? Alignment.bottomCenter : Alignment.topCenter,
                child: child,
              ),
            };
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final media = MediaQuery.of(context);
    final vertical = side == ThSheetSide.bottom || side == ThSheetSide.top;
    final full = size == ThSheetSize.full;
    const r = Radius.circular(ThRadius.sheet);
    final radius = full
        ? null
        : switch (side) {
            ThSheetSide.bottom => const BorderRadiusDirectional.vertical(top: r),
            ThSheetSide.top => const BorderRadiusDirectional.vertical(bottom: r),
            // A side sheet is full height against the edge: square corners.
            ThSheetSide.end || ThSheetSide.start => null,
          };
    final rule = BorderSide(color: c.rule, width: Th.border);
    // The edge off-screen gets no line; a bottom sheet keeps its full border
    // (the lower edge is off-screen anyway, so it reads as top + sides).
    final BoxBorder? border = full
        ? null
        : switch (side) {
            ThSheetSide.bottom => Border.all(color: c.rule, width: Th.border),
            ThSheetSide.top => Border(bottom: rule),
            ThSheetSide.end => BorderDirectional(start: rule),
            ThSheetSide.start => BorderDirectional(end: rule),
          };
    final atTop = side != ThSheetSide.bottom || full;
    final atBottom = side != ThSheetSide.top || full;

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
            border: border,
            boxShadow: thShadow(3, dark: th.isDark),
          ),
          padding: EdgeInsets.only(
            top: side == ThSheetSide.bottom && !full ? Sp.x2 : (atTop ? media.padding.top : 0),
            bottom: Sp.x6 + (atBottom && media.viewInsets.bottom == 0 ? media.padding.bottom : 0),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (side == ThSheetSide.bottom && !full)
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
                fit: vertical && size == ThSheetSize.sm ? FlexFit.loose : FlexFit.tight,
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

    if (vertical) {
      final room = media.size.height - media.viewInsets.bottom;
      final cap = full ? room : (room * _maxHeightFactor).clamp(0.0, room - media.padding.top);
      final double minHeight = switch (size) {
        ThSheetSize.sm => 0,
        ThSheetSize.md => (room * _halfFactor).clamp(0.0, cap),
        ThSheetSize.lg || ThSheetSize.full => cap,
      };
      final bottom = side == ThSheetSide.bottom;
      return Padding(
        padding: EdgeInsets.only(bottom: bottom ? media.viewInsets.bottom : 0),
        child: Align(
          alignment: bottom ? Alignment.bottomCenter : Alignment.topCenter,
          child: ConstrainedBox(
            constraints: BoxConstraints(
              // A bottom sheet stays phone-wide on a big screen; a top sheet
              // and a full one span the screen.
              maxWidth: bottom && !full ? ThSize.appWidth : double.infinity,
              minHeight: minHeight,
              maxHeight: cap,
            ),
            child: panel,
          ),
        ),
      );
    }
    final width = switch (size) {
      ThSheetSize.sm => ThSize.appWidth,
      ThSheetSize.md => ThSize.readerWidth,
      ThSheetSize.lg => ThSize.pageWidth,
      ThSheetSize.full => media.size.width,
    };
    return Align(
      alignment: side == ThSheetSide.end ? AlignmentDirectional.centerEnd : AlignmentDirectional.centerStart,
      child: SizedBox(width: media.size.width.clamp(0, width), height: double.infinity, child: panel),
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
