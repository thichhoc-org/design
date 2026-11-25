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

/// Pick exactly one of [options], under a visible [label] (the question).
/// With two or more options, leave [value] null until the user picks — do
/// not preselect for them. [error] shows under the group in danger, is
/// announced, and outlines cards in danger.
class ThRadioGroup<T> extends StatelessWidget {
  const ThRadioGroup({
    required this.label,
    required this.options,
    required this.value,
    required this.onChanged,
    this.layout = ThRadioLayout.list,
    this.error,
    super.key,
  });

  /// The question, shown above the options and naming the group.
  final String label;
  final List<ThRadioOption<T>> options;
  final T? value;

  /// null → the whole group is disabled.
  final ValueChanged<T>? onChanged;
  final ThRadioLayout layout;
  final String? error;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final cards = layout == ThRadioLayout.cards;
    final change = onChanged;
    final error = this.error;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        // The group node below carries the label for screen readers.
        ExcludeSemantics(
          child: Padding(
            padding: const EdgeInsets.only(bottom: Sp.x1 + Sp.x1 / 2),
            child: Text(label, style: th.text.label),
          ),
        ),
        Semantics(
          label: label,
          hint: error,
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
                  error: error != null,
                  onTap: change == null || !o.enabled ? null : () => change(o.value),
                ),
            ],
          ),
        ),
        if (error != null)
          Padding(
            padding: const EdgeInsets.only(top: Sp.x1 + Sp.x1 / 2),
            child: Semantics(
              liveRegion: true,
              child: Text(error, style: th.text.small.copyWith(color: th.colors.danger)),
            ),
          ),
      ],
    );
  }
}

class _Radio<T> extends StatelessWidget {
  const _Radio({
    required this.option,
    required this.selected,
    required this.cards,
    required this.error,
    required this.onTap,
  });

  final ThRadioOption<T> option;
  final bool selected;
  final bool cards;
  final bool error;
  final VoidCallback? onTap;

  /// The picked dot: 10 px, centred in the ring.
  static const double _dot = ThSpace.unit * 2.5;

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
        final hover = s.enabled && (s.hovered || s.pressed);
        final ring = AnimatedContainer(
          duration: duration,
          width: ThSize.icon,
          height: ThSize.icon,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: s.enabled ? c.paperCard : c.paperShade,
            border: Border.all(
              color: !s.enabled ? c.rule : (selected || hover ? c.accent : c.ruleStrong),
              width: Th.borderStrong,
            ),
          ),
          child: Center(
            child: AnimatedScale(
              duration: duration,
              scale: selected ? 1 : 0,
              child: Container(
                width: _dot,
                height: _dot,
                decoration: BoxDecoration(shape: BoxShape.circle, color: s.enabled ? c.accent : c.ruleStrong),
              ),
            ),
          ),
        );
        final row = ChoiceRow(
          label: option.label,
          description: option.description,
          enabled: s.enabled,
          strong: cards,
          softDescription: true,
          control: ring,
        );
        if (!cards) return FocusRing(visible: s.focused, radius: ThRadius.sm, child: row);
        final Color edge = selected
            ? c.accent
            : error
            ? c.danger
            : (hover ? c.accent : c.ruleStrong);
        return FocusRing(
          visible: s.focused,
          radius: ThRadius.lg,
          child: AnimatedContainer(
            duration: duration,
            padding: const EdgeInsets.symmetric(horizontal: Sp.x4, vertical: Sp.x2 - Sp.x1 / 2),
            decoration: BoxDecoration(
              color: selected ? c.accentSoft : c.paperCard,
              borderRadius: BorderRadius.circular(ThRadius.lg),
              border: Border.all(color: edge, width: Th.border),
            ),
            child: row,
          ),
        );
      },
    );
  }
}
