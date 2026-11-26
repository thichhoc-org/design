import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import '../widgets/text_field.dart' show ThFieldSize, ThFieldVariant;
import 'field.dart';
import 'field_menu.dart' show fieldMenuMaxHeight, markedSpan;
import 'metrics.dart';
import 'pressable.dart';

// The pieces every choice field shares (ThSelect, ThMultiSelect, ThCascader,
// ThTreeSelect): the field box that opens a menu, removable chips, and the
// menu's surface, headings and rows. Spec: docs/components/select.md.
// Not exported.

/// Fill and edge of a choice field's box for [variant], as a text field's.
/// [active] = focused or open.
(Color fill, Color edge) selectColors(
  ThThemeData th,
  ThFieldVariant variant, {
  required bool enabled,
  required bool error,
  required bool active,
  bool hovered = false,
  bool readOnly = false,
}) {
  final c = th.colors;
  final muted = !enabled || readOnly;
  return switch (variant) {
    ThFieldVariant.outlined => (
      muted ? c.paperShade : c.paperCard,
      !enabled ? c.rule : (error ? c.danger : (active ? c.accent : c.ruleStrong)),
    ),
    ThFieldVariant.filled => (
      c.paperShade,
      !enabled
          ? Th.transparent
          : (error ? c.danger : (active ? c.accent : (hovered && !readOnly ? c.ruleStrong : Th.transparent))),
    ),
    ThFieldVariant.borderless => (
      Th.transparent,
      !enabled ? Th.transparent : (error ? c.danger : (active ? c.accent : Th.transparent)),
    ),
  };
}

/// The box of a choice field: [child] (the value, chips or an input), then
/// [trailing] (spinner, clear) and a chevron that turns over while [open].
class SelectBox extends StatelessWidget {
  const SelectBox({
    required this.child,
    required this.enabled,
    required this.error,
    required this.active,
    required this.open,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.hovered = false,
    this.readOnly = false,
    this.trailing = const [],
    this.chevron = true,
    super.key,
  });

  final Widget child;
  final bool enabled;
  final bool error;
  final bool active;
  final bool open;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool hovered;
  final bool readOnly;
  final List<Widget> trailing;
  final bool chevron;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final height = fieldHeight(th, size);
    final (fill, edge) = selectColors(
      th,
      variant,
      enabled: enabled,
      error: error,
      active: active,
      hovered: hovered,
      readOnly: readOnly,
    );
    return AnimatedContainer(
      duration: th.duration(ThMotion.durationFast),
      constraints: BoxConstraints(minHeight: height),
      padding: EdgeInsets.symmetric(horizontal: size == ThFieldSize.lg ? Sp.x4 : Sp.x3, vertical: fieldPadY(height)),
      decoration: BoxDecoration(
        color: fill,
        borderRadius: fieldRadius(context),
        border: Border.all(color: edge, width: Th.border),
      ),
      child: Row(
        spacing: Sp.x2,
        children: [
          Expanded(child: child),
          ...trailing,
          if (chevron)
            AnimatedRotation(
              turns: open ? .5 : 0,
              duration: th.duration(ThMotion.durationFast),
              child: Icon(ThIcons.chevronDown, size: ThSize.icon, color: open ? c.accent : c.inkFaint),
            ),
        ],
      ),
    );
  }
}

/// A chosen value inside a field: its label and, when [onRemove] is set, a
/// × named "Bỏ <label>" (strings `removeItem`).
class SelectChip extends StatelessWidget {
  const SelectChip({required this.label, this.onRemove, this.semanticsLabel, this.onShade = false, super.key});

  final String label;
  final VoidCallback? onRemove;

  /// Read instead of [label] (the "+3" chip reads "Đã chọn 5").
  final String? semanticsLabel;

  /// The field is `paperShade` itself (the filled variant): the chip is
  /// `paperCard` so it still shows.
  final bool onShade;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final remove = onRemove;
    return Container(
      constraints: const BoxConstraints(minHeight: Sp.x6 + Sp.x1),
      padding: EdgeInsetsDirectional.only(start: Sp.x2, end: remove == null ? Sp.x2 : Sp.x1),
      decoration: BoxDecoration(
        color: onShade ? c.paperCard : c.paperShade,
        borderRadius: BorderRadius.circular(ThRadius.sm),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x1,
        children: [
          Flexible(
            child: Semantics(
              label: semanticsLabel,
              excludeSemantics: semanticsLabel != null,
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: th.text.small.copyWith(color: c.ink),
              ),
            ),
          ),
          if (remove != null)
            HitInflate(
              child: Pressable(
                onPressed: remove,
                label: thFormat(th.strings.removeItem, {'label': label}),
                builder: (context, s) => FocusRing(
                  visible: s.focused,
                  radius: ThRadius.sm,
                  child: Container(
                    width: Sp.x5,
                    height: Sp.x5,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: s.hovered || s.pressed ? c.rule : Th.transparent,
                      borderRadius: BorderRadius.circular(ThRadius.sm),
                    ),
                    child: Icon(ThIcons.close, size: ThSize.iconSm, color: c.inkSoft),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// The menu's surface: `paperCard`, a `rule` border, elevation 2, at most
/// [fieldMenuMaxHeight] tall unless [maxHeight] says otherwise.
class SelectMenuSurface extends StatelessWidget {
  const SelectMenuSurface({required this.child, this.label, this.maxHeight = fieldMenuMaxHeight, super.key});

  final Widget child;

  /// Names the list for screen readers.
  final String? label;
  final double maxHeight;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Container(
      constraints: BoxConstraints(maxHeight: maxHeight),
      padding: const EdgeInsets.all(Sp.x1),
      decoration: BoxDecoration(
        color: c.paperCard,
        borderRadius: BorderRadius.circular(ThRadius.md),
        border: Border.all(color: c.rule, width: Th.border),
        boxShadow: thShadow(2, dark: th.isDark),
      ),
      child: Semantics(explicitChildNodes: true, label: label, child: child),
    );
  }
}

/// A group heading inside a menu: `small`, `inkFaint`, not focusable.
class SelectHeading extends StatelessWidget {
  const SelectHeading(this.label, {super.key});

  final String label;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Semantics(
      header: true,
      child: Container(
        constraints: const BoxConstraints(minHeight: Sp.x8),
        alignment: AlignmentDirectional.bottomStart,
        padding: const EdgeInsets.fromLTRB(Sp.x3, Sp.x2, Sp.x3, Sp.x1),
        child: Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: th.text.small.copyWith(color: th.colors.inkFaint),
        ),
      ),
    );
  }
}

/// A line of text in a menu (loading, no results).
class SelectMessage extends StatelessWidget {
  const SelectMessage(this.message, {super.key});

  final String message;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Container(
      constraints: const BoxConstraints(minHeight: ThSize.hit),
      alignment: AlignmentDirectional.centerStart,
      padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
      child: Text(message, style: th.text.body.copyWith(color: th.colors.inkFaint)),
    );
  }
}

/// One option of a menu whose focus stays in the field: [label] (the part
/// matching [query] marked), [description], shaded while
/// [highlighted], `accent` + check while [selected]. [trailing] replaces the
/// check (a cascader's ›). [singleLine] keeps it one line ([ThSize.hit]
/// tall) for virtual lists.
class SelectMenuRow extends StatelessWidget {
  const SelectMenuRow({
    required this.label,
    required this.onTap,
    this.query = '',
    this.description,
    this.leading,
    this.trailing,
    this.selected = false,
    this.highlighted = false,
    this.enabled = true,
    this.singleLine = false,
    this.onHover,
    this.semanticsHint,
    this.expanded,
    super.key,
  });

  final String label;

  /// Marked in the label (accent-insensitive); '' marks nothing.
  final String query;
  final String? description;
  final Widget? leading;
  final Widget? trailing;
  final bool selected;
  final bool highlighted;
  final bool enabled;
  final bool singleLine;
  final VoidCallback onTap;
  final VoidCallback? onHover;
  final String? semanticsHint;

  /// A branch: open (true) or closed (false); null = a leaf.
  final bool? expanded;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final style = th.text.body.copyWith(
      fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
      color: selected ? c.accent : c.ink,
    );
    final text = Text.rich(
      markedSpan(context, label, query, style),
      maxLines: singleLine ? 1 : 2,
      overflow: TextOverflow.ellipsis,
    );
    return MouseRegion(
      onEnter: onHover == null ? null : (_) => onHover!(),
      child: ExcludeFocus(
        child: Pressable(
          onPressed: enabled ? onTap : null,
          semantics: SemanticsProperties(
            button: true,
            selected: selected,
            expanded: expanded,
            label: label,
            hint: [?description, ?semanticsHint].join('. ').nullIfEmpty,
          ),
          builder: (context, s) => Opacity(
            opacity: s.enabled ? 1 : Th.disabledOpacity,
            child: Container(
              constraints: singleLine
                  ? const BoxConstraints.tightFor(height: ThSize.hit)
                  : const BoxConstraints(minHeight: ThSize.hit),
              padding: EdgeInsets.symmetric(horizontal: Sp.x3, vertical: singleLine ? 0 : Sp.x2),
              decoration: BoxDecoration(
                color: s.enabled && (highlighted || s.pressed || s.hovered) ? c.paperShade : null,
                borderRadius: BorderRadius.circular(ThRadius.sm),
              ),
              child: Row(
                spacing: Sp.x2,
                children: [
                  ?leading,
                  Expanded(
                    child: description == null || singleLine
                        ? text
                        : Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              text,
                              Text(
                                description!,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: th.text.small.copyWith(color: c.inkFaint),
                              ),
                            ],
                          ),
                  ),
                  trailing ??
                      Opacity(
                        opacity: selected ? 1 : 0,
                        child: Icon(ThIcons.check, size: ThSize.icon, color: c.accent),
                      ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

extension on String {
  String? get nullIfEmpty => isEmpty ? null : this;
}
