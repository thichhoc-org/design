import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../foundation/choice_row.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// An on/off switch for a setting that applies immediately, with its label
/// (and optional description) before it. The whole row is the hit target.
class ThSwitch extends StatelessWidget {
  const ThSwitch({required this.value, required this.onChanged, required this.label, this.description, super.key});

  final bool value;

  /// null → disabled.
  final ValueChanged<bool>? onChanged;
  final String label;

  /// A second line under the label.
  final String? description;

  /// Track: [ThSize.hit] wide; thumb: [ThSize.icon]; inset 3 → 26 tall.
  static const double _inset = ThSpace.unit * .75;
  static const double _trackWidth = ThSize.hit;
  static const double _trackHeight = ThSize.icon + 2 * _inset;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final change = onChanged;
    final duration = th.duration(ThMotion.durationBase);
    return Pressable(
      onPressed: change == null ? null : () => change(!value),
      semantics: SemanticsProperties(toggled: value, label: label, hint: description),
      builder: (context, s) => Opacity(
        opacity: s.enabled ? 1 : Th.disabledOpacity,
        child: ChoiceRow(
          label: label,
          description: description,
          controlAtEnd: true,
          control: FocusRing(
            visible: s.focused,
            radius: ThRadius.pill,
            child: AnimatedContainer(
              duration: duration,
              curve: ThMotion.easeStandard,
              width: _trackWidth,
              height: _trackHeight,
              padding: const EdgeInsets.all(_inset),
              decoration: BoxDecoration(
                color: value ? (s.pressed || s.hovered ? c.accentStrong : c.accent) : c.ruleStrong,
                borderRadius: BorderRadius.circular(ThRadius.pill),
              ),
              child: AnimatedAlign(
                duration: duration,
                curve: ThMotion.easeStandard,
                alignment: value ? AlignmentDirectional.centerEnd : AlignmentDirectional.centerStart,
                child: Container(
                  width: ThSize.icon,
                  height: ThSize.icon,
                  decoration: BoxDecoration(
                    color: value ? c.onAccent : c.paperCard,
                    shape: BoxShape.circle,
                    boxShadow: thShadow(1, dark: th.isDark),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
