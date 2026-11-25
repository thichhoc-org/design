import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../icons.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import 'dropdown_menu.dart';
import 'menu_host.dart';
import 'nav_badge.dart';

/// One destination (or a sub-menu) of a [ThNavMenu].
@immutable
class ThNavMenuItem {
  const ThNavMenuItem({
    required this.label,
    this.icon,
    this.onPressed,
    this.current = false,
    this.badge = 0,
    this.dot = false,
    this.children = const [],
    this.initiallyOpen = false,
  });

  /// Short; the visible text and the accessible name.
  final String label;

  /// Needed for a useful collapsed rail.
  final IconData? icon;

  /// null on a leaf → disabled. Ignored on a parent (it toggles its
  /// [children]).
  final VoidCallback? onPressed;

  /// The screen being shown.
  final bool current;

  /// A count bubble (`99+` above 99); 0 shows nothing.
  final int badge;

  /// A dot instead of a count: "something new".
  final bool dot;

  /// A sub-menu (one level).
  final List<ThNavMenuItem> children;

  /// A vertical sub-menu starts open. It also starts open when a child is
  /// current.
  final bool initiallyOpen;

  bool get _isParent => children.isNotEmpty;
  bool get _holdsCurrent => current || children.any((c) => c.current);
}

/// A list of an app's or a section's destinations: vertical in a side panel,
/// horizontal in a header ([axis]), or a collapsed icon rail ([collapsed]).
/// [ThAppShell]'s side nav is one. Spec: docs/components/nav-menu.md.
class ThNavMenu extends StatelessWidget {
  const ThNavMenu({required this.items, this.axis = Axis.vertical, this.collapsed = false, this.label, super.key});

  final List<ThNavMenuItem> items;
  final Axis axis;

  /// Vertical only: icons only, labels kept for screen readers; sub-menus
  /// open as a flyout to the end side.
  final bool collapsed;

  /// Names the menu's semantics container.
  final String? label;

  @override
  Widget build(BuildContext context) {
    final Widget list;
    if (axis == Axis.horizontal) {
      list = SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          spacing: Sp.x1,
          children: [for (final item in items) _HorizontalItem(item: item)],
        ),
      );
    } else {
      list = Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x1,
        children: [
          for (final item in items)
            if (item._isParent && !collapsed)
              _SubMenu(item: item)
            else if (item._isParent)
              _flyout(item, (menu) => _VerticalItem(item: item, collapsed: true, onPressed: menu.toggle))
            else
              _VerticalItem(item: item, collapsed: collapsed, onPressed: item.onPressed),
        ],
      );
    }
    if (label == null) return list;
    return Semantics(container: true, explicitChildNodes: true, label: label, child: list);
  }

  static Widget _flyout(
    ThNavMenuItem parent,
    Widget Function(ThDropdownMenuController menu) trigger, {
    MenuPlacement placement = MenuPlacement.end,
  }) {
    final entries = [
      for (final child in parent.children)
        ThDropdownMenuItem(label: child.label, icon: child.icon, onPressed: child.onPressed),
    ];
    return MenuHost(
      entries: entries,
      placement: placement,
      label: parent.label,
      current: {
        for (var i = 0; i < entries.length; i++)
          if (parent.children[i].current) entries[i],
      },
      builder: (context, menu) => trigger(menu),
    );
  }
}

/// A vertical item, as AppShell's side nav draws it: `control-md` tall,
/// icon + label, current on `accent-soft`.
class _VerticalItem extends StatelessWidget {
  const _VerticalItem({
    required this.item,
    required this.collapsed,
    required this.onPressed,
    this.indent = false,
    this.expanded,
  });

  final ThNavMenuItem item;
  final bool collapsed;
  final VoidCallback? onPressed;

  /// A sub-menu child: its text lines up with the parent's label.
  final bool indent;

  /// A parent's open state (shows the chevron); null for a leaf.
  final bool? expanded;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final current = expanded == null ? item.current : (item._holdsCurrent && (collapsed || !expanded!));
    return Pressable(
      onPressed: onPressed,
      semantics: SemanticsProperties(
        button: true,
        selected: current,
        expanded: expanded,
        label: navItemLabel(th.strings, item.label, badge: item.badge, dot: item.dot),
      ),
      builder: (context, s) {
        final fg = current ? c.accent : (s.hovered || s.pressed ? c.ink : c.inkSoft);
        final bg = current ? c.accentSoft : (s.hovered || s.pressed ? c.paperShade : Th.transparent);
        final glyph = item.icon == null ? null : Icon(item.icon, size: ThSize.icon, color: fg);
        final hasBadge = item.badge > 0 || item.dot;
        final Widget content;
        if (collapsed) {
          content = glyph == null
              ? Text(item.label.characters.take(1).toString(), style: th.text.label.copyWith(color: fg))
              : NavIconWithBadge(icon: glyph, badge: item.badge, dot: item.dot);
        } else {
          final text = Text(
            item.label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            softWrap: false,
            style: th.text.label.copyWith(color: fg),
          );
          final trailing = <Widget>[
            if (hasBadge)
              Padding(
                padding: const EdgeInsetsDirectional.only(start: Sp.x2),
                child: NavBadge(badge: item.badge, dot: item.dot),
              ),
            if (expanded != null)
              Padding(
                padding: const EdgeInsetsDirectional.only(start: Sp.x2),
                child: AnimatedRotation(
                  turns: expanded! ? .5 : 0,
                  duration: th.duration(ThMotion.durationFast),
                  child: Icon(ThIcons.chevronDown, size: ThSize.iconSm, color: fg),
                ),
              ),
          ];
          final start = indent ? Sp.x3 + ThSize.icon : (glyph == null ? 0.0 : Sp.x3);
          content = Row(
            children: [
              ?glyph,
              // the gap lives inside the flexible part, so the row never
              // overflows while a side nav animates open
              if (trailing.isEmpty)
                Flexible(
                  child: Padding(
                    padding: EdgeInsetsDirectional.only(start: start),
                    child: text,
                  ),
                )
              else
                Expanded(
                  child: Padding(
                    padding: EdgeInsetsDirectional.only(start: start),
                    child: text,
                  ),
                ),
              ...trailing,
            ],
          );
        }
        return Opacity(
          opacity: s.enabled ? 1 : Th.disabledOpacity,
          child: FocusRing(
            visible: s.focused,
            radius: ThRadius.md,
            child: SizedBox(
              height: ThSize.controlMd,
              width: collapsed ? ThSize.hit : double.infinity,
              child: AnimatedContainer(
                duration: th.duration(ThMotion.durationFast),
                padding: collapsed ? EdgeInsets.zero : const EdgeInsets.symmetric(horizontal: Sp.x3),
                decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(ThRadius.md)),
                alignment: collapsed ? Alignment.center : AlignmentDirectional.centerStart,
                child: content,
              ),
            ),
          ),
        );
      },
    );
  }
}

/// A vertical parent with its children inline.
class _SubMenu extends StatefulWidget {
  const _SubMenu({required this.item});

  final ThNavMenuItem item;

  @override
  State<_SubMenu> createState() => _SubMenuState();
}

class _SubMenuState extends State<_SubMenu> {
  late bool _open = widget.item.initiallyOpen || widget.item.children.any((c) => c.current);

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x1,
      children: [
        _VerticalItem(item: item, collapsed: false, expanded: _open, onPressed: () => setState(() => _open = !_open)),
        AnimatedSize(
          duration: context.th.duration(ThMotion.durationFast),
          curve: ThMotion.easeStandard,
          alignment: AlignmentDirectional.topStart,
          child: _open
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  spacing: Sp.x1,
                  children: [
                    for (final child in item.children)
                      _VerticalItem(item: child, collapsed: false, indent: true, onPressed: child.onPressed),
                  ],
                )
              : const SizedBox(width: double.infinity),
        ),
      ],
    );
  }
}

/// A horizontal item: label (and a chevron on a parent), current in accent
/// with a 2-high accent bar under it.
class _HorizontalItem extends StatelessWidget {
  const _HorizontalItem({required this.item});

  final ThNavMenuItem item;

  @override
  Widget build(BuildContext context) {
    if (!item._isParent) return _HorizontalTile(item: item, onPressed: item.onPressed);
    return ThNavMenu._flyout(
      item,
      (menu) => _HorizontalTile(item: item, onPressed: menu.toggle, parent: true),
      placement: MenuPlacement.bottom,
    );
  }
}

class _HorizontalTile extends StatelessWidget {
  const _HorizontalTile({required this.item, required this.onPressed, this.parent = false});

  final ThNavMenuItem item;
  final VoidCallback? onPressed;
  final bool parent;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final current = item._holdsCurrent;
    final height = th.sizes.controlMd;
    return Pressable(
      onPressed: onPressed,
      semantics: SemanticsProperties(
        button: true,
        selected: current,
        label: navItemLabel(th.strings, item.label, badge: item.badge, dot: item.dot),
      ),
      builder: (context, s) {
        final active = s.hovered || s.pressed;
        final fg = current ? c.accent : (active ? c.ink : c.inkSoft);
        return Opacity(
          opacity: s.enabled ? 1 : Th.disabledOpacity,
          child: HitPad(
            height: height,
            child: FocusRing(
              visible: s.focused,
              radius: ThRadius.md,
              inside: true,
              child: AnimatedContainer(
                duration: th.duration(ThMotion.durationFast),
                constraints: BoxConstraints(minHeight: height),
                decoration: BoxDecoration(
                  color: active && !current ? c.paperShade : Th.transparent,
                  borderRadius: BorderRadius.circular(ThRadius.md),
                ),
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        spacing: Sp.x2,
                        children: [
                          if (item.icon != null) Icon(item.icon, size: ThSize.icon, color: fg),
                          Text(item.label, maxLines: 1, style: th.text.label.copyWith(color: fg)),
                          if (item.badge > 0 || item.dot) NavBadge(badge: item.badge, dot: item.dot),
                          if (parent) Icon(ThIcons.chevronDown, size: ThSize.iconSm, color: fg),
                        ],
                      ),
                    ),
                    Positioned(
                      left: Sp.x3,
                      right: Sp.x3,
                      bottom: 0,
                      height: Th.borderStrong,
                      child: AnimatedOpacity(
                        duration: th.duration(ThMotion.durationFast),
                        opacity: current ? 1 : 0,
                        child: ColoredBox(color: c.accent),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
