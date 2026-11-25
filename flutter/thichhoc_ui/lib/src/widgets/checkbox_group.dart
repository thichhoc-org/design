import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../theme.dart';
import 'checkbox.dart';

/// One choice of a [ThCheckboxGroup].
@immutable
class ThCheckboxOption<T> {
  const ThCheckboxOption({required this.value, required this.label, this.description, this.enabled = true});

  final T value;
  final String label;

  /// A second line under the label.
  final String? description;

  /// false → shown dimmed, cannot be ticked or unticked.
  final bool enabled;
}

/// Pick any number of [options], under a visible [label] (the question).
///
/// [selectAll] adds a parent checkbox ("Chọn tất cả", or [selectAllLabel])
/// that ticks or unticks every enabled option; it is checked when every
/// enabled option is ticked and indeterminate when only some are. [value]
/// is reported back in option order. [error] replaces [hint], shows in
/// danger and is announced. Spec: docs/components/checkbox-group.md.
class ThCheckboxGroup<T> extends StatelessWidget {
  const ThCheckboxGroup({
    required this.label,
    required this.options,
    required this.value,
    required this.onChanged,
    this.selectAll = false,
    this.selectAllLabel,
    this.orientation = Axis.vertical,
    this.hint,
    this.error,
    this.hideLabel = false,
    super.key,
  });

  /// The question, shown above the options and naming the group.
  final String label;

  /// Keep [label] for screen readers only (a [ThFormField] draws it).
  final bool hideLabel;

  final List<ThCheckboxOption<T>> options;

  /// The ticked values.
  final List<T> value;

  /// null → the whole group is disabled.
  final ValueChanged<List<T>>? onChanged;

  /// Show the parent checkbox.
  final bool selectAll;

  /// The parent's label; defaults to the theme's `selectAll` string.
  final String? selectAllLabel;

  /// [Axis.horizontal] wraps short options onto as many lines as needed.
  final Axis orientation;

  /// Helper text under the group.
  final String? hint;

  /// Replaces [hint], shows in danger and is announced.
  final String? error;

  List<T> _ordered(Set<T> picked) => [
    for (final o in options)
      if (picked.contains(o.value)) o.value,
  ];

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final change = onChanged;
    final picked = value.toSet();
    final enabledValues = [
      for (final o in options)
        if (o.enabled) o.value,
    ];
    final tickedEnabled = enabledValues.where(picked.contains).length;
    final all = enabledValues.isNotEmpty && tickedEnabled == enabledValues.length;
    final some = tickedEnabled > 0 && !all;

    void toggle(T v, bool on) {
      final next = {...picked};
      on ? next.add(v) : next.remove(v);
      change?.call(_ordered(next));
    }

    void toggleAll(bool on) {
      final next = {...picked};
      on ? next.addAll(enabledValues) : next.removeAll(enabledValues);
      change?.call(_ordered(next));
    }

    final boxes = [
      for (final o in options)
        ThCheckbox(
          value: picked.contains(o.value),
          label: o.label,
          description: o.description,
          onChanged: change == null || !o.enabled ? null : (on) => toggle(o.value, on),
        ),
    ];
    final horizontal = orientation == Axis.horizontal;
    final list = horizontal
        // A row hugs its label here: the row's text would otherwise take the whole line.
        ? Wrap(
            spacing: Sp.x6,
            children: [for (final b in boxes) IntrinsicWidth(child: b)],
          )
        : Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: boxes);

    final error = this.error;
    final below = error ?? hint;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        // The group node below carries the label for screen readers.
        if (!hideLabel)
          ExcludeSemantics(
            child: Padding(
              padding: const EdgeInsets.only(bottom: Sp.x1 + Sp.x1 / 2),
              child: Text(label, style: th.text.label),
            ),
          ),
        Semantics(
          label: label,
          hint: below,
          container: true,
          explicitChildNodes: true,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              if (selectAll)
                ThCheckbox(
                  value: all,
                  indeterminate: some,
                  label: selectAllLabel ?? th.strings.selectAll,
                  onChanged: change == null || enabledValues.isEmpty ? null : (_) => toggleAll(!all),
                ),
              // Options sit under the parent's label: indented by the box and its gap.
              Padding(
                padding: EdgeInsetsDirectional.only(start: selectAll ? Sp.x8 : 0),
                child: list,
              ),
            ],
          ),
        ),
        if (below != null)
          Padding(
            padding: const EdgeInsets.only(top: Sp.x1 + Sp.x1 / 2),
            child: ExcludeSemantics(
              excluding: error == null,
              child: Semantics(
                liveRegion: error != null,
                child: Text(below, style: th.text.small.copyWith(color: error != null ? c.danger : c.inkFaint)),
              ),
            ),
          ),
      ],
    );
  }
}
