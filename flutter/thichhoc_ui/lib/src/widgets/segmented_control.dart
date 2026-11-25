import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// One segment of a [ThSegmentedControl].
@immutable
class ThSegmentedOption<T> {
  const ThSegmentedOption({required this.value, required this.label, this.enabled = true});

  final T value;
  final String label;

  /// false → dimmed, cannot be picked.
  final bool enabled;
}

/// [ThSegmentedControl] heights: sm [ThSize.controlSm] (hit area still 44),
/// md [ThSize.controlMd].
enum ThSegmentedControlSize {
  /// 36 drawn, 44 hit area.
  sm,

  /// 44.
  md,
}

/// Switches between 2–5 views of the same content (Tuần · Tháng · Năm). Not
/// for settings — use [ThSwitch] or [ThRadioGroup] for those. Read by screen
/// readers as a group of mutually exclusive options named [label].
class ThSegmentedControl<T> extends StatelessWidget {
  const ThSegmentedControl({
    required this.options,
    required this.value,
    required this.onChanged,
    this.label,
    this.size = ThSegmentedControlSize.md,
    this.expand = false,
    super.key,
  });

  final List<ThSegmentedOption<T>> options;
  final T value;

  /// null → the whole control is disabled.
  final ValueChanged<T>? onChanged;

  /// The group's name for screen readers.
  final String? label;
  final ThSegmentedControlSize size;

  /// Fill the width, segments equally wide.
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final track = size == ThSegmentedControlSize.md ? ThSize.controlMd : ThSize.controlSm;
    final outer = track >= ThSize.hit ? 0.0 : (ThSize.hit - track) / 2;
    final change = onChanged;
    Widget segment(ThSegmentedOption<T> o) => _Segment(
      label: o.label,
      selected: o.value == value,
      inset: outer + Sp.x1,
      textStyle: size == ThSegmentedControlSize.sm ? th.text.small : th.text.label,
      onTap: change == null || !o.enabled ? null : () => change(o.value),
    );
    return Semantics(
      label: label,
      container: true,
      explicitChildNodes: true,
      child: Stack(
        children: [
          Positioned.fill(
            top: outer,
            bottom: outer,
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: c.paperShade,
                borderRadius: BorderRadius.circular(ThRadius.md),
                border: th.isDark ? Border.all(color: c.rule, width: Th.border) : null,
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Sp.x1),
            child: Row(
              mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
              children: [for (final o in options) expand ? Expanded(child: segment(o)) : segment(o)],
            ),
          ),
        ],
      ),
    );
  }
}

class _Segment extends StatelessWidget {
  const _Segment({
    required this.label,
    required this.selected,
    required this.inset,
    required this.textStyle,
    required this.onTap,
  });

  final String label;
  final bool selected;

  /// Vertical space between the hit area's edge and the drawn pill.
  final double inset;
  final TextStyle textStyle;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Pressable(
      onPressed: onTap,
      semantics: SemanticsProperties(checked: selected, inMutuallyExclusiveGroup: true, label: label),
      builder: (context, s) => Opacity(
        opacity: s.enabled ? 1 : Th.disabledOpacity,
        child: Padding(
          padding: EdgeInsets.symmetric(vertical: inset),
          child: FocusRing(
            visible: s.focused,
            radius: ThRadius.sm,
            child: AnimatedContainer(
              duration: th.duration(ThMotion.durationFast),
              constraints: BoxConstraints(minHeight: ThSize.hit - 2 * inset),
              padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
              decoration: BoxDecoration(
                // Dark has no shadow to lift the selected segment: an accent
                // tint and a hairline carry it instead.
                color: selected
                    ? (th.isDark ? c.accentSoft : c.paperCard)
                    : (s.hovered || s.pressed ? c.rule : Th.transparent),
                border: selected && th.isDark ? Border.all(color: c.ruleStrong, width: Th.border) : null,
                borderRadius: BorderRadius.circular(ThRadius.sm),
                boxShadow: selected ? thShadow(1, dark: th.isDark) : null,
              ),
              child: Center(
                widthFactor: 1,
                heightFactor: 1,
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: textStyle.copyWith(fontWeight: FontWeight.w600, color: selected ? c.ink : c.inkSoft),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
