import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../icons.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../icon_button.dart';
import '../navigation/bottom_nav.dart';
import '../navigation/nav_menu.dart';
import 'frame.dart';

/// One destination of the app's navigation: the side nav from `lg`, the
/// bottom bar below it.
@immutable
class ThAppShellNavItem {
  const ThAppShellNavItem({
    required this.label,
    required this.icon,
    required this.onPressed,
    this.current = false,
    this.badge = 0,
    this.dot = false,
  });

  /// Short, one or two words: it is also the bottom bar's caption.
  final String label;
  final IconData icon;
  final VoidCallback? onPressed;

  /// The screen being shown: selected for screen readers and drawn selected.
  final bool current;

  /// A count bubble (`99+` above 99); 0 shows nothing.
  final int badge;

  /// A dot instead of a count: "something new".
  final bool dot;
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
    this.floatButton,
    this.scrollController,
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

  /// A [ThFloatButton] (or group): placed at the content's bottom-end corner,
  /// one gutter in, above the bottom nav and inside the safe area.
  final Widget? floatButton;

  /// Controls the shell's scrolling when [scrollable] (a [ThBackToTop]
  /// listens to it).
  final ScrollController? scrollController;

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
              controller: widget.scrollController,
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
                      child: MediaQuery.removePadding(
                        context: context,
                        removeTop: true,
                        child: widget.floatButton == null
                            ? content
                            : Stack(
                                children: [
                                  Positioned.fill(child: content),
                                  PositionedDirectional(
                                    end: gutter,
                                    // the bottom nav already sits on the safe area
                                    bottom: gutter + (hasNav && !wide ? 0 : padding.bottom),
                                    child: widget.floatButton!,
                                  ),
                                ],
                              ),
                      ),
                    ),
                  ],
                ),
              ),
              if (hasNav && !wide)
                ThBottomNav(
                  label: widget.navLabel,
                  items: [
                    for (final item in widget.nav)
                      ThBottomNavItem(
                        label: item.label,
                        icon: item.icon,
                        onPressed: item.onPressed,
                        current: item.current,
                        badge: item.badge,
                        dot: item.dot,
                      ),
                  ],
                ),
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
            ThNavMenu(
              collapsed: collapsed,
              items: [
                for (final item in items)
                  ThNavMenuItem(
                    label: item.label,
                    icon: item.icon,
                    onPressed: item.onPressed,
                    current: item.current,
                    badge: item.badge,
                    dot: item.dot,
                  ),
              ],
            ),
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
