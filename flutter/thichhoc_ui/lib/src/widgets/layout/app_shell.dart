import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../icons.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../icon_button.dart';
import 'frame.dart';

/// One destination of the app's navigation: the side nav from `lg`, the
/// bottom bar below it.
@immutable
class ThAppShellNavItem {
  const ThAppShellNavItem({required this.label, required this.icon, required this.onPressed, this.current = false});

  /// Short, one or two words: it is also the bottom bar's caption.
  final String label;
  final IconData icon;
  final VoidCallback? onPressed;

  /// The screen being shown: selected for screen readers and drawn selected.
  final bool current;
}

/// The frame of an app or site: header, collapsible side nav (from `lg`),
/// content, footer, and on phones a bottom navigation bar. Lay it out as a
/// route's whole screen. Spec: docs/components/app-shell.md.
class ThAppShell extends StatefulWidget {
  const ThAppShell({
    required this.body,
    this.brand,
    this.actions = const [],
    this.nav = const [],
    this.navLabel = 'Điều hướng chính',
    this.navCollapsed,
    this.initialNavCollapsed = false,
    this.onNavCollapsedChanged,
    this.width = ThFrameWidth.page,
    this.footer,
    this.scrollable = true,
    this.toggleLabels = const ('Thu gọn thanh bên', 'Mở rộng thanh bên'),
    super.key,
  });

  /// The screen's content. Framed: centred, capped at [width], padded by the
  /// page gutter.
  final Widget body;

  /// Start of the header: the logo or wordmark, on the page gutter — the
  /// content's edge.
  final Widget? brand;

  /// End of the header: a few links, an avatar, a primary action.
  final List<Widget> actions;

  /// The app's main destinations (3–5 for the bottom bar). Empty: a site
  /// with header links only.
  final List<ThAppShellNavItem> nav;

  /// Name of the navigation for screen readers.
  final String navLabel;

  /// The side nav shows icons only (controlled). Null: the shell keeps its own.
  final bool? navCollapsed;
  final bool initialNavCollapsed;
  final ValueChanged<bool>? onNavCollapsedChanged;
  final ThFrameWidth width;

  /// Under the content, in a page-width frame on the shaded surface.
  final Widget? footer;

  /// The shell scrolls [body] and [footer]. Off: [body] fills the space and
  /// scrolls itself (a list, a map).
  final bool scrollable;

  /// Names of the side-nav toggle: (collapse, expand).
  final (String, String) toggleLabels;

  @override
  State<ThAppShell> createState() => _ThAppShellState();
}

class _ThAppShellState extends State<ThAppShell> {
  late bool _inner = widget.initialNavCollapsed;

  bool get _collapsed => widget.navCollapsed ?? _inner;

  void _toggle() {
    final v = !_collapsed;
    if (widget.navCollapsed == null) setState(() => _inner = v);
    widget.onNavCollapsedChanged?.call(v);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    final padding = MediaQuery.paddingOf(context);
    final hasNav = widget.nav.isNotEmpty;

    return LayoutBuilder(
      builder: (context, box) {
        final gutter = thPageGutter(box.maxWidth);
        final wide = box.maxWidth >= ThBreakpoint.lg;

        // With a side nav the header spans the window; without, it is the
        // page frame — either way its start edge is the page gutter.
        Widget bar = Row(
          spacing: Sp.x4,
          children: [
            Expanded(
              child: Align(alignment: AlignmentDirectional.centerStart, child: widget.brand ?? const SizedBox.shrink()),
            ),
            if (widget.actions.isNotEmpty)
              Row(mainAxisSize: MainAxisSize.min, spacing: Sp.x2, children: widget.actions),
          ],
        );
        bar = Padding(
          padding: EdgeInsets.symmetric(horizontal: gutter),
          child: bar,
        );
        if (!hasNav) {
          bar = Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: ThSize.pageWidth),
              child: bar,
            ),
          );
        }
        final header = Container(
          padding: EdgeInsets.only(top: padding.top, left: padding.left, right: padding.right),
          decoration: BoxDecoration(
            color: c.paper,
            border: Border(
              bottom: BorderSide(color: c.rule, width: Th.border),
            ),
          ),
          child: SizedBox(height: ThSize.headerHeight, child: bar),
        );

        final Widget content;
        final framed = Padding(
          padding: const EdgeInsets.symmetric(vertical: Sp.x8),
          child: ThFrame(width: widget.width, child: widget.body),
        );
        final footer = widget.footer == null
            ? null
            : DecoratedBox(
                decoration: BoxDecoration(
                  color: c.paperShade,
                  border: Border(
                    top: BorderSide(color: c.rule, width: Th.border),
                  ),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: Sp.x8),
                  child: ThFrame(child: widget.footer!),
                ),
              );
        if (widget.scrollable) {
          // At least the viewport tall, so a short page keeps its footer at
          // the bottom (no intrinsics: the body may hold LayoutBuilders).
          content = LayoutBuilder(
            builder: (context, viewport) => SingleChildScrollView(
              child: ConstrainedBox(
                constraints: BoxConstraints(minHeight: viewport.maxHeight),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [framed, ?footer],
                ),
              ),
            ),
          );
        } else {
          content = Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(child: framed),
              ?footer,
            ],
          );
        }

        return ColoredBox(
          color: c.paper,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              header,
              Expanded(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (hasNav && wide)
                      _SideNav(
                        items: widget.nav,
                        label: widget.navLabel,
                        collapsed: _collapsed,
                        onToggle: _toggle,
                        toggleLabel: _collapsed ? widget.toggleLabels.$2 : widget.toggleLabels.$1,
                      ),
                    Expanded(
                      child: MediaQuery.removePadding(context: context, removeTop: true, child: content),
                    ),
                  ],
                ),
              ),
              if (hasNav && !wide) _BottomNav(items: widget.nav, label: widget.navLabel),
            ],
          ),
        );
      },
    );
  }
}

class _SideNav extends StatelessWidget {
  const _SideNav({
    required this.items,
    required this.label,
    required this.collapsed,
    required this.onToggle,
    required this.toggleLabel,
  });

  final List<ThAppShellNavItem> items;
  final String label;
  final bool collapsed;
  final VoidCallback onToggle;
  final String toggleLabel;

  /// Icons only: a 44 target and the nav's padding on each side.
  static const railWidth = ThSize.hit + Sp.x3 * 2;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: label,
      child: AnimatedContainer(
        duration: th.duration(ThMotion.durationBase),
        curve: ThMotion.easeStandard,
        width: collapsed ? railWidth : ThSize.navWidth,
        // nav padding x3 + item padding x3 = gutter-wide: the icons line up
        // with the logo above
        padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x4),
        clipBehavior: Clip.hardEdge,
        decoration: BoxDecoration(
          border: BorderDirectional(
            end: BorderSide(color: c.rule, width: Th.border),
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: Sp.x1,
          children: [
            for (final item in items) _SideItem(item: item, collapsed: collapsed),
            const Spacer(),
            ThIconButton(
              icon: collapsed ? ThIcons.navExpand : ThIcons.navCollapse,
              label: toggleLabel,
              onPressed: onToggle,
            ),
          ],
        ),
      ),
    );
  }
}

class _SideItem extends StatelessWidget {
  const _SideItem({required this.item, required this.collapsed});

  final ThAppShellNavItem item;
  final bool collapsed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Pressable(
      onPressed: item.onPressed,
      semantics: SemanticsProperties(button: true, selected: item.current, label: item.label),
      builder: (context, s) {
        final fg = item.current ? c.accent : (s.hovered || s.pressed ? c.ink : c.inkSoft);
        final bg = item.current ? c.accentSoft : (s.hovered || s.pressed ? c.paperShade : Th.transparent);
        final icon = Icon(item.icon, size: ThSize.icon, color: fg);
        return FocusRing(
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
              child: collapsed
                  ? icon
                  : Row(
                      children: [
                        icon,
                        // the gap lives inside the flexible part, so the row
                        // never overflows while the nav animates open
                        Flexible(
                          child: Padding(
                            padding: const EdgeInsetsDirectional.only(start: Sp.x3),
                            child: Text(
                              item.label,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              softWrap: false,
                              style: th.text.label.copyWith(color: fg),
                            ),
                          ),
                        ),
                      ],
                    ),
            ),
          ),
        );
      },
    );
  }
}

class _BottomNav extends StatelessWidget {
  const _BottomNav({required this.items, required this.label});

  final List<ThAppShellNavItem> items;
  final String label;

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    final padding = MediaQuery.paddingOf(context);
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: label,
      child: Container(
        // the home indicator sits under the bar
        padding: EdgeInsets.only(bottom: padding.bottom, left: padding.left, right: padding.right),
        decoration: BoxDecoration(
          color: c.paperCard,
          border: Border(
            top: BorderSide(color: c.rule, width: Th.border),
          ),
        ),
        child: SizedBox(
          height: ThSize.bottomNavHeight,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [for (final item in items) Expanded(child: _BottomItem(item: item))],
          ),
        ),
      ),
    );
  }
}

class _BottomItem extends StatelessWidget {
  const _BottomItem({required this.item});

  final ThAppShellNavItem item;

  /// The pill behind the icon.
  static const _pillWidth = Sp.x14;
  static const _pillHeight = Sp.x6 + Sp.x1;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Pressable(
      onPressed: item.onPressed,
      semantics: SemanticsProperties(button: true, selected: item.current, label: item.label),
      builder: (context, s) {
        final active = s.hovered || s.pressed;
        final fg = item.current ? c.accent : (active ? c.ink : c.inkSoft);
        return FocusRing(
          visible: s.focused,
          radius: ThRadius.md,
          inside: true,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            spacing: Sp.x1,
            children: [
              AnimatedContainer(
                duration: th.duration(ThMotion.durationFast),
                width: _pillWidth,
                height: _pillHeight,
                decoration: BoxDecoration(
                  color: item.current ? c.accentSoft : (active ? c.paperShade : Th.transparent),
                  borderRadius: BorderRadius.circular(ThRadius.pill),
                ),
                child: Icon(item.icon, size: ThSize.icon, color: fg),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: Sp.x1),
                child: Text(
                  item.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: th.text.caption.copyWith(color: fg),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
