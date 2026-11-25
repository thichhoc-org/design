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
      builder: (context, s) => Opacity(
        opacity: s.enabled ? 1 : Th.disabledOpacity,
        child: ChoiceRow(
          label: label,
          description: description,
          control: FocusRing(
            visible: s.focused,
            radius: ThRadius.sm / 2,
            child: AnimatedContainer(
              duration: th.duration(ThMotion.durationFast),
              width: ThSize.icon,
              height: ThSize.icon,
              decoration: BoxDecoration(
                color: on ? (s.pressed || s.hovered ? c.accentStrong : c.accent) : c.paperCard,
                borderRadius: BorderRadius.circular(ThRadius.sm / 2),
                border: on ? null : Border.all(color: s.hovered ? c.ink : c.ruleStrong, width: Th.borderStrong),
              ),
              child: on
                  ? Icon(indeterminate ? ThIcons.minus : ThIcons.check, size: ThSize.iconSm, color: c.onAccent)
                  : null,
            ),
          ),
        ),
      ),
    );
  }
}
