import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../foundation/choice_row.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// A checkbox with its label; the whole row is the hit target.
///
/// [indeterminate] draws a dash (some of a group is checked) and wins over
/// [value]; pressing it checks the box.
class ThCheckbox extends StatelessWidget {
  const ThCheckbox({
    required this.value,
    required this.onChanged,
    required this.label,
    this.description,
    this.indeterminate = false,
    super.key,
  });

  final bool value;

  /// null → disabled.
  final ValueChanged<bool>? onChanged;
  final String label;

  /// A second line under the label.
  final String? description;
  final bool indeterminate;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final on = value || indeterminate;
    final change = onChanged;
    return Pressable(
      onPressed: change == null ? null : () => change(indeterminate ? true : !value),
      semantics: SemanticsProperties(
        checked: indeterminate ? null : value,
        mixed: indeterminate ? true : null,
        label: label,
        hint: description,
      ),
      builder: (context, s) {
        final (Color fill, Color edge) = switch ((s.enabled, on)) {
          (true, true) => (c.accent, c.accent),
          (true, false) => (c.paperCard, s.hovered ? c.accent : c.ruleStrong),
          (false, true) => (c.ruleStrong, c.ruleStrong),
          (false, false) => (c.paperShade, c.rule),
        };
        return FocusRing(
          visible: s.focused,
          radius: ThRadius.sm,
          child: ChoiceRow(
            label: label,
            description: description,
            enabled: s.enabled,
            control: AnimatedContainer(
              duration: th.duration(ThMotion.durationFast),
              width: ThSize.icon,
              height: ThSize.icon,
              decoration: BoxDecoration(
                color: fill,
                borderRadius: BorderRadius.circular(ThRadius.sm),
                border: Border.all(color: edge, width: Th.borderStrong),
              ),
              child: on
                  ? Icon(indeterminate ? ThIcons.minus : ThIcons.check, size: ThSize.iconSm, color: c.onAccent)
                  : null,
            ),
          ),
        );
      },
    );
  }
}
