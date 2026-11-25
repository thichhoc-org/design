import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../foundation/choice_row.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// One choice of a [ThRadioGroup].
@immutable
class ThRadioOption<T> {
  const ThRadioOption({required this.value, required this.label, this.description, this.enabled = true});

  final T value;
  final String label;

  /// A second line under the label.
  final String? description;

  /// false → shown dimmed, cannot be picked.
  final bool enabled;
}

/// How a [ThRadioGroup] lays out its options.
enum ThRadioLayout {
  /// Plain rows: dot, label, description.
  list,

  /// Bordered tiles; the picked one is outlined in accent (thichhoc-class
  /// `RadioCard`).
  cards,
}

/// Pick exactly one of [options]. With two or more options, leave [value]
/// null until the user picks — do not preselect for them.
class ThRadioGroup<T> extends StatelessWidget {
  const ThRadioGroup({
    required this.options,
    required this.value,
    required this.onChanged,
    this.label,
    this.layout = ThRadioLayout.list,
    super.key,
  });

  final List<ThRadioOption<T>> options;
  final T? value;

  /// null → the whole group is disabled.
  final ValueChanged<T>? onChanged;

  /// The group's name for screen readers (usually the heading above it).
  final String? label;
  final ThRadioLayout layout;

  @override
  Widget build(BuildContext context) {
    final cards = layout == ThRadioLayout.cards;
    final change = onChanged;
    return Semantics(
      label: label,
      container: true,
      explicitChildNodes: true,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: cards ? Sp.x2 : 0,
        children: [
          for (final o in options)
            _Radio(
              option: o,
              selected: o.value == value,
              cards: cards,
              onTap: change == null || !o.enabled ? null : () => change(o.value),
            ),
        ],
      ),
    );
  }
}

class _Radio<T> extends StatelessWidget {
  const _Radio({required this.option, required this.selected, required this.cards, required this.onTap});

  final ThRadioOption<T> option;
  final bool selected;
  final bool cards;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final duration = th.duration(ThMotion.durationFast);
    return Pressable(
      onPressed: onTap,
      semantics: SemanticsProperties(
        checked: selected,
        inMutuallyExclusiveGroup: true,
        label: option.label,
        hint: option.description,
      ),
      builder: (context, s) {
        final dot = AnimatedContainer(
          duration: duration,
          width: ThSize.icon,
          height: ThSize.icon,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: c.paperCard,
            border: Border.all(
              color: selected ? c.accent : (s.hovered ? c.ink : c.ruleStrong),
              // Selected: a thick accent ring around a small card-coloured
              // centre — the classic radio dot, drawn with one border.
              width: selected ? ThSize.icon * .3 : Th.borderStrong,
            ),
          ),
        );
        final row = ChoiceRow(
          label: option.label,
          description: option.description,
          control: cards ? dot : FocusRing(visible: s.focused, radius: ThRadius.pill, circle: true, child: dot),
        );
        Widget child = row;
        if (cards) {
          child = FocusRing(
            visible: s.focused,
            radius: ThRadius.lg,
            child: AnimatedContainer(
              duration: duration,
              padding: const EdgeInsets.symmetric(horizontal: Sp.x4, vertical: Sp.x1),
              decoration: BoxDecoration(
                color: selected ? c.accentSoft : (s.pressed || s.hovered ? c.paperShade : c.paperCard),
                borderRadius: BorderRadius.circular(ThRadius.lg),
                border: Border.all(color: selected ? c.accent : c.rule, width: selected ? Th.borderStrong : Th.border),
              ),
              // Keep the content still when the border thickens.
              child: Padding(padding: EdgeInsets.all(selected ? 0 : Th.borderStrong - Th.border), child: row),
            ),
          );
        }
        return Opacity(opacity: s.enabled ? 1 : Th.disabledOpacity, child: child);
      },
    );
  }
}
