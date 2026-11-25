import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../theme.dart';
import '../../tokens.g.dart';

/// One entry of a [ThAnchor]: a label and the section it jumps to.
@immutable
class ThAnchorItem {
  const ThAnchorItem({required this.label, required this.target, this.children = const []});

  final String label;

  /// Key of the section's widget, inside the scrollable of the anchor's
  /// controller.
  final GlobalKey target;

  /// One nested level.
  final List<ThAnchorItem> children;
}

/// An in-page table of contents that follows the reader: the section on
/// screen is highlighted as [controller] scrolls (scroll spy), and a tap
/// scrolls to it. Spec: docs/components/anchor.md.
class ThAnchor extends StatefulWidget {
  const ThAnchor({
    required this.items,
    required this.controller,
    this.offset = 0,
    this.onChanged,
    this.label,
    super.key,
  });

  final List<ThAnchorItem> items;

  /// The scrollable holding the targets.
  final ScrollController controller;

  /// Room left above a section when scrolling to it and when deciding which
  /// one is current (a pinned header).
  final double offset;

  /// The current section changed (null: above the first).
  final ValueChanged<ThAnchorItem?>? onChanged;

  /// Name of the table of contents; null = the theme's `strings.toc`.
  final String? label;

  @override
  State<ThAnchor> createState() => _ThAnchorState();
}

/// Sub-pixel slack when comparing scroll offsets.
const double _tolerance = 1;

class _ThAnchorState extends State<ThAnchor> {
  ThAnchorItem? _current;

  List<ThAnchorItem> get _flat => [
    for (final i in widget.items) ...[i, ...i.children],
  ];

  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_spy);
    WidgetsBinding.instance.addPostFrameCallback((_) => _spy());
  }

  @override
  void didUpdateWidget(ThAnchor old) {
    super.didUpdateWidget(old);
    if (old.controller != widget.controller) {
      old.controller.removeListener(_spy);
      widget.controller.addListener(_spy);
    }
  }

  @override
  void dispose() {
    widget.controller.removeListener(_spy);
    super.dispose();
  }

  /// The scroll offset at which [item]'s section top reaches the viewport's
  /// top; null while it is not laid out.
  double? _revealOffset(ThAnchorItem item) {
    final object = item.target.currentContext?.findRenderObject();
    if (object == null || !object.attached) return null;
    final viewport = RenderAbstractViewport.maybeOf(object);
    if (viewport == null) return null;
    return viewport.getOffsetToReveal(object, 0).offset;
  }

  void _spy() {
    if (!mounted || !widget.controller.hasClients) return;
    final position = widget.controller.position;
    final flat = _flat;
    ThAnchorItem? next;
    if (position.maxScrollExtent > 0 && position.pixels >= position.maxScrollExtent - _tolerance) {
      next = flat.isEmpty ? null : flat.last;
    } else {
      for (final item in flat) {
        final at = _revealOffset(item);
        if (at != null && at <= position.pixels + widget.offset + _tolerance) next = item;
      }
    }
    if (!identical(next, _current)) {
      setState(() => _current = next);
      widget.onChanged?.call(next);
    }
  }

  void _go(ThAnchorItem item) {
    final at = _revealOffset(item);
    if (at == null || !widget.controller.hasClients) return;
    final position = widget.controller.position;
    final to = (at - widget.offset).clamp(position.minScrollExtent, position.maxScrollExtent);
    final duration = context.th.duration(ThMotion.durationSlow);
    if (duration == Duration.zero) {
      widget.controller.jumpTo(to);
    } else {
      widget.controller.animateTo(to, duration: duration, curve: ThMotion.easeStandard);
    }
    // The section takes the screen reader's focus.
    item.target.currentContext?.findRenderObject()?.sendSemanticsEvent(const FocusSemanticEvent());
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: widget.label ?? th.strings.toc,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final item in widget.items) ...[
            _Entry(item: item, current: identical(item, _current), nested: false, onTap: () => _go(item)),
            for (final child in item.children)
              _Entry(item: child, current: identical(child, _current), nested: true, onTap: () => _go(child)),
          ],
        ],
      ),
    );
  }
}

class _Entry extends StatelessWidget {
  const _Entry({required this.item, required this.current, required this.nested, required this.onTap});

  final ThAnchorItem item;
  final bool current;
  final bool nested;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Pressable(
      onPressed: onTap,
      semantics: SemanticsProperties(link: true, selected: current, label: item.label),
      builder: (context, s) {
        final fg = current ? c.accent : (s.hovered || s.pressed ? c.ink : c.inkSoft);
        return FocusRing(
          visible: s.focused,
          radius: ThRadius.sm,
          inside: true,
          child: AnimatedContainer(
            duration: th.duration(ThMotion.durationFast),
            constraints: const BoxConstraints(minHeight: ThSize.hit),
            padding: EdgeInsetsDirectional.only(start: nested ? Sp.x6 : Sp.x3, end: Sp.x2),
            alignment: AlignmentDirectional.centerStart,
            decoration: BoxDecoration(
              border: BorderDirectional(
                start: BorderSide(color: current ? c.accent : c.rule, width: Th.borderStrong),
              ),
            ),
            child: Text(item.label, style: th.text.small.copyWith(color: fg)),
          ),
        );
      },
    );
  }
}
