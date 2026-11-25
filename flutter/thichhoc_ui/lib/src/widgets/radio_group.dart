import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../foundation/choice_row.dart';
import '../foundation/join.dart';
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

  /// A row of joined buttons, the picked one filled accent (Ant's
  /// `Radio.Button`): 2–5 short options inside a form. Descriptions are not
  /// shown.
  buttons,
}

/// Height of a [ThRadioLayout.buttons] row: sm `controlSm` (hit area still
/// 44), md `controlMd`. Other layouts ignore it.
enum ThRadioSize {
  /// 36 drawn (32 compact), 44 hit area.
  sm,

  /// 44 (36 compact). The default.
  md,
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
    this.size = ThRadioSize.md,
    this.error,
    this.hideLabel = false,
    super.key,
  });

  /// The question, shown above the options and naming the group.
  final String label;

  /// Keep [label] for screen readers only (a [ThFormField] draws it).
  final bool hideLabel;

  final List<ThRadioOption<T>> options;
  final T? value;

  /// null → the whole group is disabled.
  final ValueChanged<T>? onChanged;
  final ThRadioLayout layout;

  /// Height of the [ThRadioLayout.buttons] row.
  final ThRadioSize size;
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
        if (!hideLabel)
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
          child: layout == ThRadioLayout.buttons
              ? Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: _RadioButtons<T>(
                    options: options,
                    value: value,
                    size: size,
                    error: error != null,
                    onChanged: change,
                  ),
                )
              : Column(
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

/// The [ThRadioLayout.buttons] row. Neighbours overlap by one border so two
/// borders never sit side by side; a second, inert copy of the row is painted
/// on top to draw the picked button's accent border and the keyboard focus
/// ring whole (in a Row a later sibling would cover them).
class _RadioButtons<T> extends StatefulWidget {
  const _RadioButtons({
    required this.options,
    required this.value,
    required this.size,
    required this.error,
    required this.onChanged,
  });

  final List<ThRadioOption<T>> options;
  final T? value;
  final ThRadioSize size;
  final bool error;
  final ValueChanged<T>? onChanged;

  @override
  State<_RadioButtons<T>> createState() => _RadioButtonsState<T>();
}

class _RadioButtonsState<T> extends State<_RadioButtons<T>> {
  final List<FocusNode> _nodes = [];

  @override
  void initState() {
    super.initState();
    FocusManager.instance.addHighlightModeListener(_onHighlight);
    _sync();
  }

  @override
  void didUpdateWidget(_RadioButtons<T> old) {
    super.didUpdateWidget(old);
    _sync();
  }

  void _sync() {
    while (_nodes.length < widget.options.length) {
      _nodes.add(FocusNode(debugLabel: 'ThRadioGroup button')..addListener(_onFocus));
    }
    while (_nodes.length > widget.options.length) {
      _nodes.removeLast().dispose();
    }
  }

  void _onFocus() => setState(() {});
  void _onHighlight(FocusHighlightMode _) => setState(() {});

  @override
  void dispose() {
    FocusManager.instance.removeHighlightModeListener(_onHighlight);
    for (final n in _nodes) {
      n.dispose();
    }
    super.dispose();
  }

  Widget _row({required bool overlay}) {
    final keyboard = FocusManager.instance.highlightMode == FocusHighlightMode.traditional;
    final options = widget.options;
    final change = widget.onChanged;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var i = 0; i < options.length; i++)
          () {
            final o = options[i];
            final button = _RadioButton(
              label: o.label,
              selected: o.value == widget.value,
              first: i == 0,
              last: i == options.length - 1,
              size: widget.size,
              error: widget.error,
              overlay: overlay,
              focused: overlay && keyboard && _nodes[i].hasFocus,
              enabled: change != null && o.enabled,
              focusNode: overlay ? null : _nodes[i],
              onTap: change == null || !o.enabled ? null : () => change(o.value),
            );
            return i == options.length - 1 ? button : JoinOverlap(axis: Axis.horizontal, child: button);
          }(),
      ],
    );
  }

  @override
  Widget build(BuildContext context) => Stack(
    children: [
      _row(overlay: false),
      Positioned.fill(
        child: IgnorePointer(child: ExcludeSemantics(child: _row(overlay: true))),
      ),
    ],
  );
}

class _RadioButton extends StatelessWidget {
  const _RadioButton({
    required this.label,
    required this.selected,
    required this.first,
    required this.last,
    required this.size,
    required this.error,
    required this.overlay,
    required this.focused,
    required this.enabled,
    required this.focusNode,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final bool enabled;
  final bool first;
  final bool last;
  final ThRadioSize size;
  final bool error;

  /// The inert top copy: draws only the picked border and the focus ring.
  final bool overlay;
  final bool focused;
  final FocusNode? focusNode;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final height = size == ThRadioSize.sm ? th.sizes.controlSm : th.sizes.controlMd;
    const r = Radius.circular(ThRadius.md);
    final radius = BorderRadiusDirectional.horizontal(start: first ? r : Radius.zero, end: last ? r : Radius.zero);
    final text = Text(
      label,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: th.text.label.copyWith(
        fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
        color: selected ? c.onAccent : c.inkSoft,
      ),
    );
    // Disabled, the whole button fades (a picked one too), in both copies.
    Widget box({required Color fill, required Color edge}) => Opacity(
      opacity: enabled ? 1 : Th.disabledOpacity,
      child: AnimatedContainer(
        duration: th.duration(ThMotion.durationFast),
        height: height,
        padding: const EdgeInsets.symmetric(horizontal: Sp.x4),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: fill,
          borderRadius: radius,
          border: Border.all(color: edge, width: Th.border),
        ),
        child: Opacity(opacity: overlay ? 0 : 1, child: text),
      ),
    );

    if (overlay) {
      final resolved = radius.resolve(Directionality.of(context));
      return HitPad(
        height: height,
        child: _OverlayRing(
          focused: focused,
          radius: resolved,
          child: box(fill: Th.transparent, edge: selected ? c.accent : Th.transparent),
        ),
      );
    }

    return Pressable(
      onPressed: onTap,
      focusNode: focusNode,
      semantics: SemanticsProperties(checked: selected, inMutuallyExclusiveGroup: true, label: label),
      builder: (context, s) {
        final hover = s.enabled && (s.hovered || s.pressed);
        final Color fill = selected ? c.accent : (hover ? c.paperShade : c.paperCard);
        final Color edge = selected ? c.accent : (error ? c.danger : c.ruleStrong);
        return HitPad(
          height: height,
          child: box(fill: fill, edge: edge),
        );
      },
    );
  }
}

/// [FocusRing] for a box whose corners differ: the ring follows the start
/// corner radius when it is the rounded one, else the end one.
class _OverlayRing extends StatelessWidget {
  const _OverlayRing({required this.focused, required this.radius, required this.child});

  final bool focused;
  final BorderRadius radius;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final r = [radius.topLeft.x, radius.topRight.x].reduce((a, b) => a > b ? a : b);
    return FocusRing(visible: focused, radius: r, child: child);
  }
}
