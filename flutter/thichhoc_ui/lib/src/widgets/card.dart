import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'skeleton.dart';

/// [ThCard] inner padding: md 16, lg 24.
enum ThCardPadding {
  /// 16.
  md,

  /// 24.
  lg,
}

/// [ThCard] surface.
enum ThCardTone {
  /// `paperCard` with a `rule` border and elevation 1 in light. The default.
  card,

  /// `paperShade`, flat: a featured or grouped block.
  shade,
}

/// A surface that groups related content. With [onPressed] the whole card is
/// one button (interactive): it tints on hover / press, lifts in light mode
/// and reads its content as the button's name (or [semanticLabel]).
///
/// Optional sections (#34): a [cover] edge to edge on top, a header with
/// [title] and [extra], a [tabs] bar, the body ([child], or skeleton lines
/// while [loading]) and an [actions] footer. Without them the card renders as
/// before. An interactive card may have a [cover] and a [title], never
/// [actions] or [tabs] (controls inside a control).
class ThCard extends StatelessWidget {
  const ThCard({
    required this.child,
    this.padding = ThCardPadding.md,
    this.tone = ThCardTone.card,
    this.onPressed,
    this.semanticLabel,
    this.title,
    this.extra,
    this.cover,
    this.tabs,
    this.actions = const [],
    this.loading = false,
    super.key,
  });

  final Widget child;
  final ThCardPadding padding;
  final ThCardTone tone;

  /// Makes the whole card pressable.
  final VoidCallback? onPressed;

  /// The button's name when the content does not say it well.
  final String? semanticLabel;

  /// Header title (`title` type, a heading).
  final String? title;

  /// Header end slot: a text link, an icon button, a badge.
  final Widget? extra;

  /// Media above everything, no padding, clipped to the top corners.
  final Widget? cover;

  /// A [ThTabs] bar under the header; [child] is the current section.
  final Widget? tabs;

  /// Footer actions, end-aligned under a `rule` line.
  final List<Widget> actions;

  /// The body becomes three skeleton lines, announced once.
  final bool loading;

  bool get _sectioned =>
      title != null || extra != null || cover != null || tabs != null || actions.isNotEmpty || loading;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final inset = padding == ThCardPadding.md ? Sp.x4 : Sp.x6;

    Widget surface({bool hovered = false, bool pressed = false, bool focused = false}) {
      final shade = tone == ThCardTone.shade;
      final bg = shade ? (hovered || pressed ? c.accentSoft : c.paperShade) : c.paperCard;
      final edge = shade ? Th.transparent : (hovered || pressed ? c.ruleStrong : c.rule);
      final level = pressed ? 1 : (hovered ? 2 : 1);
      return FocusRing(
        visible: focused,
        radius: ThRadius.lg,
        child: AnimatedContainer(
          duration: th.duration(ThMotion.durationFast),
          padding: _sectioned ? EdgeInsets.zero : EdgeInsets.all(inset),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(ThRadius.lg),
            border: Border.all(color: edge, width: Th.border),
            boxShadow: shade ? null : thShadow(level, dark: th.isDark),
          ),
          child: _sectioned ? _sections(context, inset) : child,
        ),
      );
    }

    final press = onPressed;
    if (press == null) return surface();
    return Pressable(
      onPressed: press,
      mergeChildren: semanticLabel == null,
      label: semanticLabel,
      builder: (context, s) => surface(hovered: s.hovered, pressed: s.pressed, focused: s.focused),
    );
  }

  Widget _sections(BuildContext context, double inset) {
    final th = context.th;
    final c = th.colors;
    final heading = title;
    final side = extra;
    final bar = tabs;
    final radius = BorderRadius.circular(ThRadius.lg - Th.border);
    final body = loading
        ? Semantics(
            container: true,
            liveRegion: true,
            label: th.strings.loading,
            child: const ExcludeSemantics(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                spacing: Sp.x2,
                children: [
                  ThSkeleton(),
                  ThSkeleton(),
                  FractionallySizedBox(widthFactor: 0.6, child: ThSkeleton()),
                ],
              ),
            ),
          )
        : child;
    final hasHeader = heading != null || side != null;
    return ClipRRect(
      borderRadius: radius,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          ?cover,
          if (hasHeader)
            Padding(
              padding: EdgeInsets.fromLTRB(inset, inset, inset, 0),
              child: Row(
                spacing: Sp.x3,
                children: [
                  Expanded(
                    child: heading == null
                        ? const SizedBox.shrink()
                        : Semantics(
                            header: true,
                            child: Text(heading, style: th.text.title.copyWith(color: c.ink)),
                          ),
                  ),
                  ?side,
                ],
              ),
            ),
          if (bar != null) Padding(padding: EdgeInsets.fromLTRB(inset, hasHeader ? Sp.x2 : 0, inset, 0), child: bar),
          Padding(padding: EdgeInsets.all(inset), child: body),
          if (actions.isNotEmpty)
            DecoratedBox(
              decoration: BoxDecoration(
                border: Border(
                  top: BorderSide(color: c.rule, width: Th.border),
                ),
              ),
              child: Padding(
                padding: EdgeInsets.symmetric(horizontal: inset, vertical: Sp.x3),
                child: Wrap(
                  alignment: WrapAlignment.end,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: Sp.x2,
                  runSpacing: Sp.x2,
                  children: actions,
                ),
              ),
            ),
        ],
      ),
    );
  }
}
