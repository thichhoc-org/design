import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../icons.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../icon_button.dart';
import 'dropdown_menu.dart';
import 'menu_host.dart';

/// One page of a [ThBreadcrumb] trail.
@immutable
class ThBreadcrumbItem {
  const ThBreadcrumbItem({required this.label, this.onPressed});

  final String label;

  /// Goes to the page. Ignored on the last item (the current page).
  final VoidCallback? onPressed;
}

/// When a [ThBreadcrumb] folds its earlier pages into a "⋯" menu.
enum ThBreadcrumbCollapse {
  /// Below `sm` of the trail's own width. The default.
  auto,

  /// Always.
  always,

  /// Never.
  never,
}

/// Where this page sits: the trail of pages above it, ending at the current
/// page. Collapsed, a "⋯" button holds every page but the last two. Goes in
/// [ThPageHeader]'s `breadcrumb` slot. Spec: docs/components/breadcrumb.md.
class ThBreadcrumb extends StatelessWidget {
  const ThBreadcrumb({
    required this.items,
    this.collapse = ThBreadcrumbCollapse.auto,
    this.separator,
    this.label,
    this.moreLabel,
    super.key,
  });

  /// Top first; the last is the current page.
  final List<ThBreadcrumbItem> items;
  final ThBreadcrumbCollapse collapse;

  /// Between items; default a small chevron.
  final Widget? separator;

  /// Name of the trail; null = the theme's `strings.breadcrumb`.
  final String? label;

  /// Name of the "⋯" button; null = the theme's `strings.showPath`.
  final String? moreLabel;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final sep = ExcludeSemantics(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: Sp.x1),
        child: separator ?? Icon(ThIcons.chevronRight, size: ThSize.iconSm, color: c.inkFaint),
      ),
    );
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: label ?? th.strings.breadcrumb,
      child: LayoutBuilder(
        builder: (context, box) {
          final folded =
              items.length > 2 &&
              switch (collapse) {
                ThBreadcrumbCollapse.always => true,
                ThBreadcrumbCollapse.never => false,
                ThBreadcrumbCollapse.auto => box.maxWidth < ThBreakpoint.sm,
              };
          final hidden = folded ? items.sublist(0, items.length - 2) : const <ThBreadcrumbItem>[];
          final shown = folded ? items.sublist(items.length - 2) : items;
          final maxItem = box.maxWidth.isFinite ? box.maxWidth / 3 : double.infinity;
          final children = <Widget>[];
          if (folded) {
            children.add(
              MenuHost(
                entries: [for (final i in hidden) ThDropdownMenuItem(label: i.label, onPressed: i.onPressed)],
                label: moreLabel ?? th.strings.showPath,
                builder: (context, menu) => ThIconButton(
                  icon: ThIcons.more,
                  label: moreLabel ?? th.strings.showPath,
                  size: ThIconButtonSize.sm,
                  tooltip: false,
                  onPressed: menu.toggle,
                ),
              ),
            );
          }
          for (var i = 0; i < shown.length; i++) {
            if (children.isNotEmpty) children.add(sep);
            final last = i == shown.length - 1;
            final crumb = ConstrainedBox(
              constraints: BoxConstraints(maxWidth: maxItem),
              child: last ? _Current(shown[i].label) : _Link(shown[i]),
            );
            children.add(box.maxWidth.isFinite ? Flexible(child: crumb) : crumb);
          }
          return Row(mainAxisSize: MainAxisSize.min, children: children);
        },
      ),
    );
  }
}

class _Current extends StatelessWidget {
  const _Current(this.label);

  final String label;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Semantics(
      selected: true,
      child: Text(
        label,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: th.text.small.copyWith(color: th.colors.ink),
      ),
    );
  }
}

class _Link extends StatelessWidget {
  const _Link(this.item);

  final ThBreadcrumbItem item;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Pressable(
      onPressed: item.onPressed,
      semantics: SemanticsProperties(link: true, label: item.label),
      builder: (context, s) {
        final active = s.hovered || s.pressed;
        return ConstrainedBox(
          // the hit area is 44 tall; the text keeps its own line
          constraints: const BoxConstraints(minHeight: ThSize.hit),
          child: Align(
            widthFactor: 1,
            child: FocusRing(
              visible: s.focused,
              radius: ThRadius.sm,
              child: Text(
                item.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: th.text.small.copyWith(
                  color: active ? c.ink : c.inkSoft,
                  decoration: active ? TextDecoration.underline : TextDecoration.none,
                  decorationColor: c.ink,
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
