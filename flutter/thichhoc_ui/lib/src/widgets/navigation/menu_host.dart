import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../icons.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import 'dropdown_menu.dart';

// The popup behind ThDropdownMenu, and the flyouts of ThNavMenu and
// ThBreadcrumb. Not exported.

/// Where the popup opens relative to its anchor.
enum MenuPlacement {
  bottom,
  top,

  /// Beside the anchor on its end side (a collapsed rail's flyout).
  end,
}

/// The narrowest a menu is drawn: 48 space units (192).
const double menuMinWidth = ThSpace.unit * 48;

/// Owns the overlay of one menu: [builder] draws the trigger and gets this
/// state as its [ThDropdownMenuController].
class MenuHost extends StatefulWidget {
  const MenuHost({
    required this.entries,
    required this.builder,
    this.openOn = ThDropdownOpenOn.click,
    this.placement = MenuPlacement.bottom,
    this.alignEnd = false,
    this.label,
    this.current = const {},
    super.key,
  });

  final List<ThDropdownMenuEntry> entries;
  final Widget Function(BuildContext context, ThDropdownMenuController menu) builder;
  final ThDropdownOpenOn openOn;
  final MenuPlacement placement;
  final bool alignEnd;
  final String? label;

  /// Items drawn as the current destination (nav flyouts): accent, selected.
  final Set<ThDropdownMenuItem> current;

  @override
  State<MenuHost> createState() => _MenuHostState();
}

class _MenuHostState extends State<MenuHost> implements ThDropdownMenuController {
  final _overlay = OverlayPortalController();
  final _tapGroup = Object();
  final _triggerKey = GlobalKey();
  Rect _anchor = Rect.zero;
  FocusNode? _returnFocus;
  bool _focusFirst = true;
  Timer? _hoverClose;

  @override
  bool get isOpen => _overlay.isShowing;

  @override
  void dispose() {
    _hoverClose?.cancel();
    super.dispose();
  }

  RenderBox? get _overlayBox => Overlay.maybeOf(context)?.context.findRenderObject() as RenderBox?;

  Rect _triggerRect() {
    final box = _triggerKey.currentContext?.findRenderObject() as RenderBox?;
    final overlay = _overlayBox;
    if (box == null || !box.hasSize || overlay == null) return Rect.zero;
    final topLeft = box.localToGlobal(Offset.zero, ancestor: overlay);
    return topLeft & box.size;
  }

  void _openAt({Offset? globalPoint, bool focusFirst = true}) {
    _hoverClose?.cancel();
    if (isOpen) return;
    _returnFocus = FocusManager.instance.primaryFocus;
    _focusFirst = focusFirst;
    final overlay = _overlayBox;
    _anchor = globalPoint != null && overlay != null
        ? Rect.fromPoints(overlay.globalToLocal(globalPoint), overlay.globalToLocal(globalPoint))
        : _triggerRect();
    setState(_overlay.show);
  }

  @override
  void open() => _openAt();

  @override
  void close({bool refocus = true}) {
    _hoverClose?.cancel();
    if (!isOpen) return;
    setState(_overlay.hide);
    final back = _returnFocus;
    _returnFocus = null;
    if (refocus && back != null && back.context != null && back.canRequestFocus) back.requestFocus();
  }

  @override
  void toggle() => isOpen ? close() : open();

  void _scheduleClose() {
    _hoverClose?.cancel();
    _hoverClose = Timer(context.th.duration(ThMotion.durationBase), () {
      if (mounted) close(refocus: false);
    });
  }

  void _pick(ThDropdownMenuItem item) {
    close();
    item.onPressed?.call();
  }

  @override
  Widget build(BuildContext context) {
    Widget trigger = widget.builder(context, this);
    switch (widget.openOn) {
      case ThDropdownOpenOn.click:
        break;
      case ThDropdownOpenOn.hover:
        trigger = MouseRegion(
          onEnter: (_) => _openAt(focusFirst: false),
          onExit: (_) => _scheduleClose(),
          child: trigger,
        );
      case ThDropdownOpenOn.context:
        trigger = GestureDetector(
          behavior: HitTestBehavior.translucent,
          onSecondaryTapUp: (d) => _openAt(globalPoint: d.globalPosition),
          onLongPressStart: (d) => _openAt(globalPoint: d.globalPosition),
          child: trigger,
        );
    }
    final portal = KeyedSubtree(
      key: _triggerKey,
      child: OverlayPortal(controller: _overlay, overlayChildBuilder: _menu, child: trigger),
    );
    // A context area is not part of the menu: a tap on it closes the menu.
    if (widget.openOn == ThDropdownOpenOn.context) return portal;
    return TapRegion(groupId: _tapGroup, child: portal);
  }

  Widget _menu(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final enabled = <ThDropdownMenuItem>[
      for (final e in widget.entries)
        ...switch (e) {
          ThDropdownMenuItem() => [e],
          ThDropdownMenuGroup() => e.items,
          ThDropdownMenuDivider() => const <ThDropdownMenuItem>[],
        },
    ].where((i) => i.onPressed != null);
    final first = _focusFirst ? enabled.firstOrNull : null;

    Widget tile(ThDropdownMenuItem item) => MenuItemTile(
      item: item,
      current: widget.current.contains(item),
      autofocus: identical(item, first),
      onTap: item.onPressed == null ? null : () => _pick(item),
    );

    final children = <Widget>[
      for (final e in widget.entries)
        switch (e) {
          ThDropdownMenuItem() => tile(e),
          ThDropdownMenuGroup() => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              Semantics(
                header: true,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(Sp.x3, Sp.x2, Sp.x3, Sp.x1),
                  child: Text(e.label, style: th.text.caption.copyWith(color: c.inkFaint)),
                ),
              ),
              for (final i in e.items) tile(i),
            ],
          ),
          ThDropdownMenuDivider() => Padding(
            padding: const EdgeInsets.symmetric(vertical: Sp.x1),
            child: SizedBox(
              height: Th.border,
              child: ColoredBox(color: c.rule),
            ),
          ),
        },
    ];

    final panel = Container(
      constraints: const BoxConstraints(minWidth: menuMinWidth),
      padding: const EdgeInsets.all(Sp.x1),
      decoration: BoxDecoration(
        color: c.paperCard,
        borderRadius: BorderRadius.circular(ThRadius.md),
        border: Border.all(color: c.rule, width: Th.border),
        boxShadow: thShadow(2, dark: th.isDark),
      ),
      child: Semantics(
        explicitChildNodes: true,
        label: widget.label,
        child: SingleChildScrollView(
          child: IntrinsicWidth(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              children: children,
            ),
          ),
        ),
      ),
    );

    final padding = MediaQuery.paddingOf(context);
    return CustomSingleChildLayout(
      delegate: _MenuLayout(anchor: _anchor, placement: widget.placement, alignEnd: widget.alignEnd, safe: padding),
      child: TapRegion(
        groupId: _tapGroup,
        onTapOutside: (_) => close(refocus: false),
        child: MouseRegion(
          onEnter: (_) => _hoverClose?.cancel(),
          onExit: widget.openOn == ThDropdownOpenOn.hover ? (_) => _scheduleClose() : null,
          child: CallbackShortcuts(
            bindings: {const SingleActivator(LogicalKeyboardKey.escape): close},
            child: Shortcuts(
              shortcuts: const {
                SingleActivator(LogicalKeyboardKey.arrowDown): NextFocusIntent(),
                SingleActivator(LogicalKeyboardKey.arrowUp): PreviousFocusIntent(),
              },
              child: FocusScope(
                child: TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0, end: 1),
                  duration: th.duration(ThMotion.durationFast),
                  curve: ThMotion.easeEnter,
                  builder: (context, t, child) => Opacity(
                    opacity: t,
                    child: Transform.scale(scale: .95 + .05 * t, child: child),
                  ),
                  child: panel,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Places the popup next to [anchor] (overlay coordinates), flipping to the
/// other side when it does not fit and keeping it on screen.
class _MenuLayout extends SingleChildLayoutDelegate {
  _MenuLayout({required this.anchor, required this.placement, required this.alignEnd, required this.safe});

  final Rect anchor;
  final MenuPlacement placement;
  final bool alignEnd;
  final EdgeInsets safe;

  static const _gap = Sp.x1;
  static const _margin = Sp.x2;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) {
    final size = constraints.biggest;
    final top = safe.top + _margin;
    final bottom = size.height - safe.bottom - _margin;
    final maxHeight = placement == MenuPlacement.end
        ? bottom - top
        : math.max(anchor.top - _gap - top, bottom - anchor.bottom - _gap);
    return BoxConstraints(
      maxWidth: math.max(0, size.width - safe.horizontal - _margin * 2),
      maxHeight: math.max(0, maxHeight),
    );
  }

  @override
  Offset getPositionForChild(Size size, Size child) {
    final left = safe.left + _margin;
    final right = size.width - safe.right - _margin;
    final top = safe.top + _margin;
    final bottom = size.height - safe.bottom - _margin;
    double x;
    double y;
    if (placement == MenuPlacement.end) {
      x = anchor.right + _gap;
      if (x + child.width > right) x = anchor.left - _gap - child.width;
      y = anchor.top - Sp.x1;
    } else {
      final below = anchor.bottom + _gap;
      final above = anchor.top - _gap - child.height;
      final fitsBelow = below + child.height <= bottom;
      final fitsAbove = above >= top;
      if (placement == MenuPlacement.bottom) {
        y = fitsBelow || !fitsAbove ? below : above;
      } else {
        y = fitsAbove || !fitsBelow ? above : below;
      }
      x = alignEnd ? anchor.right - child.width : anchor.left;
    }
    x = x.clamp(left, math.max(left, right - child.width));
    y = y.clamp(top, math.max(top, bottom - child.height));
    return Offset(x, y);
  }

  @override
  bool shouldRelayout(_MenuLayout old) =>
      old.anchor != anchor || old.placement != placement || old.alignEnd != alignEnd || old.safe != safe;
}

/// One row of a menu: icon, label, shortcut or tick; `hit` tall.
class MenuItemTile extends StatelessWidget {
  const MenuItemTile({
    required this.item,
    required this.onTap,
    this.current = false,
    this.autofocus = false,
    super.key,
  });

  final ThDropdownMenuItem item;
  final VoidCallback? onTap;
  final bool current;
  final bool autofocus;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final fg = item.danger ? c.danger : (current ? c.accent : c.ink);
    final shortcut = item.shortcut;
    return Pressable(
      onPressed: onTap,
      autofocus: autofocus && onTap != null,
      semantics: SemanticsProperties(
        button: true,
        label: item.label,
        checked: item.checked,
        selected: current ? true : null,
        hint: shortcut,
      ),
      builder: (context, s) {
        final highlight = s.enabled && (s.hovered || s.focused || s.pressed);
        return Opacity(
          opacity: s.enabled ? 1 : Th.disabledOpacity,
          child: Container(
            constraints: const BoxConstraints(minHeight: ThSize.hit),
            padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x2),
            decoration: BoxDecoration(
              color: highlight ? (item.danger ? c.dangerSoft : c.paperShade) : null,
              borderRadius: BorderRadius.circular(ThRadius.sm),
            ),
            child: Row(
              spacing: Sp.x2,
              children: [
                if (item.icon != null) Icon(item.icon, size: ThSize.icon, color: item.danger ? c.danger : c.inkSoft),
                Expanded(
                  child: Text(
                    item.label,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: th.text.body.copyWith(color: fg, fontWeight: current ? FontWeight.w600 : FontWeight.w400),
                  ),
                ),
                if (shortcut != null)
                  Padding(
                    padding: const EdgeInsetsDirectional.only(start: Sp.x4),
                    child: Text(shortcut, style: th.text.small.copyWith(color: c.inkFaint)),
                  ),
                if (item.checked != null)
                  Opacity(
                    opacity: item.checked! ? 1 : 0,
                    child: Icon(ThIcons.check, size: ThSize.icon, color: c.accent),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}
