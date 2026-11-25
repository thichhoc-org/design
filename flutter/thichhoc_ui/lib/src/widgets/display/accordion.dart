import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../icons.dart';
import '../../theme.dart';
import '../../tokens.g.dart';

/// One section of a [ThAccordion].
@immutable
class ThAccordionItem {
  const ThAccordionItem({required this.value, required this.title, required this.child, this.enabled = true});

  /// Identifies the section in [ThAccordion.value].
  final String value;
  final String title;

  /// The panel. Another [ThAccordion] (usually borderless) nests.
  final Widget child;
  final bool enabled;
}

/// [ThAccordion] looks.
enum ThAccordionVariant {
  /// A `paperCard` box, radius lg, `rule` border. The default.
  bordered,

  /// Only `rule` lines between sections, no side padding.
  borderless,
}

/// Sections that open and close under their headings — React's `Accordion`
/// (Ant's Collapse). Spec: docs/components/accordion.md.
///
/// One section open at a time unless [multiple]. Controlled with [value] +
/// [onChanged]; otherwise it keeps its own state, starting from
/// [initialValue].
class ThAccordion extends StatefulWidget {
  const ThAccordion({
    required this.items,
    this.multiple = false,
    this.value,
    this.initialValue = const {},
    this.onChanged,
    this.variant = ThAccordionVariant.bordered,
    super.key,
  });

  final List<ThAccordionItem> items;

  /// Several sections open at once.
  final bool multiple;

  /// The open sections (controlled); null = uncontrolled.
  final Set<String>? value;

  /// The open sections at first (uncontrolled).
  final Set<String> initialValue;
  final ValueChanged<Set<String>>? onChanged;
  final ThAccordionVariant variant;

  @override
  State<ThAccordion> createState() => _ThAccordionState();
}

class _ThAccordionState extends State<ThAccordion> {
  late Set<String> _open = {...widget.initialValue};

  Set<String> get _current => widget.value ?? _open;

  void _toggle(String v) {
    final now = _current.contains(v) ? ({..._current}..remove(v)) : (widget.multiple ? {..._current, v} : {v});
    if (widget.value == null) setState(() => _open = now);
    widget.onChanged?.call(now);
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final bordered = widget.variant == ThAccordionVariant.bordered;
    final side = bordered ? th.sizes.inset : 0.0;
    final open = _current;
    final sections = <Widget>[
      for (final (i, item) in widget.items.indexed)
        DecoratedBox(
          decoration: BoxDecoration(
            border: i == 0
                ? null
                : Border(
                    top: BorderSide(color: c.rule, width: Th.border),
                  ),
          ),
          child: _Section(
            item: item,
            open: open.contains(item.value),
            side: side,
            onToggle: item.enabled ? () => _toggle(item.value) : null,
          ),
        ),
    ];
    final column = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: sections,
    );
    if (!bordered) return column;
    return Container(
      decoration: BoxDecoration(
        color: c.paperCard,
        borderRadius: BorderRadius.circular(ThRadius.lg),
        border: Border.all(color: c.rule, width: Th.border),
      ),
      child: ClipRRect(borderRadius: BorderRadius.circular(ThRadius.lg - Th.border), child: column),
    );
  }
}

class _Section extends StatelessWidget {
  const _Section({required this.item, required this.open, required this.side, required this.onToggle});

  final ThAccordionItem item;
  final bool open;
  final double side;
  final VoidCallback? onToggle;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final duration = th.duration(ThMotion.durationBase);
    final header = Pressable(
      onPressed: onToggle,
      semantics: SemanticsProperties(button: true, header: true, expanded: open, label: item.title),
      builder: (context, s) => Opacity(
        opacity: s.enabled ? 1 : Th.disabledOpacity,
        child: FocusRing(
          visible: s.focused,
          radius: 0,
          inside: true,
          child: AnimatedContainer(
            duration: th.duration(ThMotion.durationFast),
            constraints: BoxConstraints(minHeight: th.sizes.row),
            padding: EdgeInsets.symmetric(horizontal: side, vertical: Sp.x2),
            color: s.enabled && (s.hovered || s.pressed) ? c.paperShade : Th.transparent,
            child: Row(
              spacing: Sp.x3,
              children: [
                Expanded(
                  child: Text(
                    item.title,
                    style: th.text.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                  ),
                ),
                AnimatedRotation(
                  turns: open ? 0.5 : 0,
                  duration: duration,
                  curve: ThMotion.easeStandard,
                  child: Icon(ThIcons.chevronDown, size: ThSize.icon, color: c.inkFaint),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    // The panel stays mounted and animates its height; closed, it is out of
    // the semantics tree and the focus order.
    final panel = ClipRect(
      child: AnimatedAlign(
        alignment: AlignmentDirectional.topStart,
        heightFactor: open ? 1 : 0,
        duration: duration,
        curve: ThMotion.easeStandard,
        child: ExcludeFocus(
          excluding: !open,
          child: ExcludeSemantics(
            excluding: !open,
            child: Padding(
              padding: EdgeInsets.fromLTRB(side, 0, side, Sp.x4),
              child: DefaultTextStyle.merge(
                style: th.text.body.copyWith(color: c.inkSoft),
                child: SizedBox(width: double.infinity, child: item.child),
              ),
            ),
          ),
        ),
      ),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [header, panel],
    );
  }
}
