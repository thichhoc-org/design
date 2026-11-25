import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../icons.dart';
import '../../strings.dart';
import '../../theme.dart';
import '../../tokens.g.dart';

/// Where a step stands.
enum ThStepStatus {
  /// Not reached yet.
  wait,

  /// Being done now.
  process,

  /// Done.
  finish,

  /// Failed; needs attention.
  error,
}

/// [ThSteps] markers.
enum ThStepsVariant {
  /// Numbered circles (a tick when done, a cross on error). The default.
  number,

  /// Progress dots.
  dot,
}

/// One stage of a [ThSteps].
@immutable
class ThStepItem {
  const ThStepItem({required this.title, this.description, this.status, this.icon, this.enabled = true});

  final String title;
  final String? description;

  /// Overrides the status derived from `current`.
  final ThStepStatus? status;

  /// Replaces the number.
  final IconData? icon;

  /// false → not clickable even when the steps are.
  final bool enabled;
}

/// The stages of a task and where the user is in it. Horizontal turns
/// vertical below `sm` of its own width. Spec: docs/components/steps.md.
class ThSteps extends StatelessWidget {
  const ThSteps({
    required this.items,
    this.current = 0,
    this.status = ThStepStatus.process,
    this.axis = Axis.horizontal,
    this.variant = ThStepsVariant.number,
    this.onChanged,
    this.label,
    super.key,
  });

  final List<ThStepItem> items;

  /// Index of the current step: earlier steps finish, later ones wait.
  final int current;

  /// Status of the current step.
  final ThStepStatus status;
  final Axis axis;
  final ThStepsVariant variant;

  /// Given → every enabled step is a button.
  final ValueChanged<int>? onChanged;

  /// Name of the list for screen readers.
  final String? label;

  /// The status step [i] is drawn with.
  ThStepStatus statusOf(int i) =>
      items[i].status ??
      (i < current
          ? ThStepStatus.finish
          : i == current
          ? status
          : ThStepStatus.wait);

  @override
  Widget build(BuildContext context) {
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: label,
      child: LayoutBuilder(
        builder: (context, box) {
          final vertical = axis == Axis.vertical || box.maxWidth < ThBreakpoint.sm;
          return vertical ? _vertical(context) : _horizontal(context);
        },
      ),
    );
  }

  double get _markerBox => variant == ThStepsVariant.number ? Sp.x8 : ThSize.icon;

  Widget _connector(BuildContext context, int i, Axis direction) {
    final c = context.th.colors;
    final done = statusOf(i) == ThStepStatus.finish;
    final thickness = done ? Th.borderStrong : Th.border;
    final line = ColoredBox(color: done ? c.accent : c.rule);
    return direction == Axis.horizontal
        ? Padding(
            padding: EdgeInsets.only(top: (_markerBox - thickness) / 2),
            child: SizedBox(height: thickness, child: line),
          )
        : Center(
            child: SizedBox(width: thickness, child: line),
          );
  }

  Widget _step(BuildContext context, int i, Widget child) {
    final th = context.th;
    final item = items[i];
    final st = statusOf(i);
    final statusText = thStepStatusLabel(th.strings, st);
    final name = [item.title, ?item.description, statusText].join(', ');
    final change = onChanged;
    if (change == null) {
      return Semantics(
        container: true,
        selected: i == current,
        label: name,
        child: ExcludeSemantics(child: child),
      );
    }
    return Pressable(
      onPressed: item.enabled ? () => change(i) : null,
      semantics: SemanticsProperties(button: true, selected: i == current, label: name),
      builder: (context, s) => FocusRing(
        visible: s.focused,
        radius: ThRadius.md,
        child: AnimatedContainer(
          duration: th.duration(ThMotion.durationFast),
          constraints: const BoxConstraints(minHeight: ThSize.hit),
          decoration: BoxDecoration(
            color: s.enabled && (s.hovered || s.pressed) ? th.colors.paperShade : Th.transparent,
            borderRadius: BorderRadius.circular(ThRadius.md),
          ),
          child: Opacity(opacity: s.enabled ? 1 : Th.disabledOpacity, child: child),
        ),
      ),
    );
  }

  Widget _texts(BuildContext context, int i) {
    final th = context.th;
    final c = th.colors;
    final st = statusOf(i);
    final item = items[i];
    final titleColor = switch (st) {
      ThStepStatus.wait => c.inkSoft,
      ThStepStatus.error => c.danger,
      _ => c.ink,
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          height: _markerBox,
          child: Align(
            alignment: AlignmentDirectional.centerStart,
            child: Text(
              item.title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: th.text.label.copyWith(color: titleColor),
            ),
          ),
        ),
        if (item.description != null) Text(item.description!, style: th.text.small.copyWith(color: c.inkSoft)),
      ],
    );
  }

  Widget _horizontal(BuildContext context) {
    final children = <Widget>[];
    for (var i = 0; i < items.length; i++) {
      final last = i == items.length - 1;
      final body = Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x2,
        children: [
          _Marker(status: statusOf(i), index: i, icon: items[i].icon, variant: variant, current: i == current),
          Flexible(child: _texts(context, i)),
        ],
      );
      final step = _step(
        context,
        i,
        Padding(
          padding: const EdgeInsets.only(right: Sp.x2),
          child: body,
        ),
      );
      if (last) {
        children.add(Flexible(child: step));
      } else {
        children.add(
          Expanded(
            // The step takes the room its text needs (at most three
            // quarters of its slot); the connector fills the rest.
            child: LayoutBuilder(
              builder: (context, box) => Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ConstrainedBox(
                    constraints: BoxConstraints(maxWidth: box.maxWidth * .75),
                    child: step,
                  ),
                  Expanded(child: _connector(context, i, Axis.horizontal)),
                  const SizedBox(width: Sp.x2),
                ],
              ),
            ),
          ),
        );
      }
    }
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: children);
  }

  Widget _vertical(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var i = 0; i < items.length; i++)
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: Sp.x3,
              children: [
                SizedBox(
                  width: Sp.x8,
                  child: Column(
                    children: [
                      _Marker(
                        status: statusOf(i),
                        index: i,
                        icon: items[i].icon,
                        variant: variant,
                        current: i == current,
                      ),
                      if (i < items.length - 1)
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: Sp.x1),
                            child: _connector(context, i, Axis.vertical),
                          ),
                        ),
                    ],
                  ),
                ),
                Expanded(
                  child: Padding(
                    padding: EdgeInsets.only(bottom: i < items.length - 1 ? Sp.x6 : 0),
                    child: Align(
                      alignment: AlignmentDirectional.topStart,
                      child: _step(
                        context,
                        i,
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: Sp.x2),
                          child: _texts(context, i),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class _Marker extends StatelessWidget {
  const _Marker({
    required this.status,
    required this.index,
    required this.icon,
    required this.variant,
    required this.current,
  });

  final ThStepStatus status;
  final int index;
  final IconData? icon;
  final ThStepsVariant variant;
  final bool current;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    if (variant == ThStepsVariant.dot) {
      final color = switch (status) {
        ThStepStatus.wait => c.inkFaint,
        ThStepStatus.error => c.danger,
        _ => c.accent,
      };
      return SizedBox.square(
        dimension: ThSize.icon,
        child: Center(
          child: Container(
            width: Sp.x2 + (current ? Sp.x2 : 0),
            height: Sp.x2 + (current ? Sp.x2 : 0),
            decoration: BoxDecoration(
              color: color,
              shape: BoxShape.circle,
              border: current ? Border.all(color: c.accentSoft, width: Sp.x1) : null,
            ),
          ),
        ),
      );
    }
    final (Color bg, Color fg, Color? edge) = switch (status) {
      ThStepStatus.wait => (Th.transparent, c.inkSoft, c.ruleStrong),
      ThStepStatus.process => (c.accent, c.onAccent, null),
      ThStepStatus.finish => (c.accentSoft, c.accent, null),
      ThStepStatus.error => (c.dangerSoft, c.danger, null),
    };
    final glyph = switch (status) {
      ThStepStatus.finish when icon == null => ThIcons.check,
      ThStepStatus.error when icon == null => ThIcons.close,
      _ => icon,
    };
    return Container(
      width: Sp.x8,
      height: Sp.x8,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: bg,
        shape: BoxShape.circle,
        border: edge == null ? null : Border.all(color: edge, width: Th.border),
      ),
      child: glyph != null
          ? Icon(glyph, size: ThSize.iconSm, color: fg)
          : Text('${index + 1}', style: th.text.label.copyWith(color: fg, height: 1)),
    );
  }
}

/// The status names of [ThStepStatus] in [s], for tests and custom layouts.
String thStepStatusLabel(ThStrings s, ThStepStatus status) => switch (status) {
  ThStepStatus.wait => s.stepWait,
  ThStepStatus.process => s.stepProcess,
  ThStepStatus.finish => s.stepFinish,
  ThStepStatus.error => s.stepError,
};
