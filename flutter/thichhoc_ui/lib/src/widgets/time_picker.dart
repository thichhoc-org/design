import 'dart:math' as math;

import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../dates.dart';
import '../foundation/field.dart';
import '../foundation/field_menu.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'text_field.dart';

/// A labelled field for a time of day, 24-hour `"HH:mm"`: typed (`7:30`,
/// `0730`, `7h30`…, committed on Enter or blur) or picked from a list of
/// slots every [step] minutes between [min] and [max]. Spec:
/// docs/components/time-picker.md.
///
/// ↓ or the clock button opens the list; the focus stays in the field: ↑ /
/// ↓ move, Enter picks, Esc closes.
class ThTimePicker extends StatefulWidget {
  const ThTimePicker({
    required this.label,
    required this.value,
    required this.onChanged,
    this.step = 15,
    this.min,
    this.max,
    this.placeholder,
    this.clearable = true,
    this.hideLabel = false,
    this.hint,
    this.error,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.readOnly = false,
    super.key,
  }) : assert(step > 0);

  final String label;

  /// `"HH:mm"`; null = none.
  final String? value;

  /// null → disabled.
  final ValueChanged<String?>? onChanged;

  /// Minutes between slots in the list. Typing accepts any minute.
  final int step;

  /// `"HH:mm"`; null = `"00:00"`.
  final String? min;

  /// `"HH:mm"`; null = `"23:59"`.
  final String? max;

  /// null = strings `timePlaceholder`.
  final String? placeholder;
  final bool clearable;
  final bool hideLabel;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;

  @override
  State<ThTimePicker> createState() => _ThTimePickerState();
}

class _ThTimePickerState extends State<ThTimePicker> with FieldMenuHost<ThTimePicker> {
  final _focus = FocusNode(debugLabel: 'ThTimePicker');
  late final _text = TextEditingController(text: widget.value ?? '');
  ScrollController? _scroll;
  String? _typedError;
  int _highlighted = -1;

  /// The last value committed or received (see ThDatePicker).
  String _committed = '';

  bool get _enabled => widget.onChanged != null && !widget.readOnly;
  int get _min => ThDates.minutesOf(widget.min) ?? 0;
  int get _max => ThDates.minutesOf(widget.max) ?? 23 * 60 + 59;

  List<int> get _slots {
    final step = widget.step;
    final first = (_min + step - 1) ~/ step * step;
    return [for (var m = first; m <= _max; m += step) m];
  }

  @override
  void initState() {
    super.initState();
    _focus.addListener(_onFocus);
    _committed = _text.text;
  }

  @override
  void didUpdateWidget(ThTimePicker old) {
    super.didUpdateWidget(old);
    if (old.value != widget.value && _text.text != (widget.value ?? '')) {
      _text.text = widget.value ?? '';
      _committed = _text.text;
      _typedError = null;
    }
    if (!_enabled && menuOpen) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) setState(closeMenu);
      });
    }
  }

  @override
  void dispose() {
    _focus.removeListener(_onFocus);
    _focus.dispose();
    _text.dispose();
    _scroll?.dispose();
    super.dispose();
  }

  void _onFocus() {
    if (!_focus.hasFocus) {
      if (menuOpen) setState(closeMenu);
      _commit();
    }
  }

  void _emit(String? v) {
    setState(() => _typedError = null);
    _text.text = _committed = v ?? '';
    if (v != widget.value) widget.onChanged?.call(v);
  }

  void _commit() {
    final t = _text.text.trim();
    if (t == _committed) return;
    if (t.isEmpty) {
      _emit(null);
      return;
    }
    final parsed = ThDates.parseTime(t);
    final m = ThDates.minutesOf(parsed);
    if (parsed == null || m == null || m < _min || m > _max) {
      setState(() => _typedError = context.th.strings.invalidTime);
    } else {
      _emit(parsed);
    }
  }

  void _open() {
    if (!_enabled) return;
    final slots = _slots;
    final current = ThDates.minutesOf(ThDates.parseTime(_text.text)) ?? ThDates.minutesOf(widget.value);
    var at = current == null ? -1 : slots.indexWhere((m) => m >= current);
    if (at < 0 && current != null) at = slots.length - 1;
    _highlighted = at;
    _scroll?.dispose();
    _scroll = ScrollController(initialScrollOffset: math.max(0, (at - 2) * ThSize.hit));
    setState(() => openMenu(slots.length));
  }

  void _toggle() {
    if (menuOpen) {
      setState(closeMenu);
    } else {
      _open();
    }
    _focus.requestFocus();
  }

  void _pick(int minutes) {
    setState(closeMenu);
    _emit(ThDates.timeOf(minutes));
  }

  void _reveal(int index) {
    final s = _scroll;
    if (s == null || !s.hasClients) return;
    final top = index * ThSize.hit;
    final view = s.position.viewportDimension;
    if (top < s.offset) {
      s.jumpTo(top);
    } else if (top + ThSize.hit > s.offset + view) {
      s.jumpTo(top + ThSize.hit - view);
    }
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final slots = _slots;
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowDown:
        if (!menuOpen) {
          _open();
        } else if (slots.isNotEmpty) {
          setState(() => _highlighted = (_highlighted + 1) % slots.length);
          _reveal(_highlighted);
        }
        return KeyEventResult.handled;
      case LogicalKeyboardKey.arrowUp:
        if (menuOpen && slots.isNotEmpty) {
          setState(() => _highlighted = _highlighted <= 0 ? slots.length - 1 : _highlighted - 1);
          _reveal(_highlighted);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      case LogicalKeyboardKey.enter || LogicalKeyboardKey.numpadEnter:
        if (menuOpen && _highlighted >= 0 && _highlighted < slots.length) {
          _pick(slots[_highlighted]);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      case LogicalKeyboardKey.escape:
        if (menuOpen) {
          setState(closeMenu);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
    }
    return KeyEventResult.ignored;
  }

  Widget _popup(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final slots = _slots;
    final chosen = ThDates.minutesOf(widget.value);
    return Container(
      constraints: BoxConstraints(maxHeight: math.min(fieldMenuMaxHeight, slots.length * ThSize.hit + Sp.x2)),
      padding: const EdgeInsets.all(Sp.x1),
      decoration: BoxDecoration(
        color: c.paperCard,
        borderRadius: BorderRadius.circular(ThRadius.md),
        border: Border.all(color: c.rule, width: Th.border),
        boxShadow: thShadow(2, dark: th.isDark),
      ),
      child: Semantics(
        label: widget.label,
        explicitChildNodes: true,
        child: ListView.builder(
          controller: _scroll,
          padding: EdgeInsets.zero,
          itemExtent: ThSize.hit,
          itemCount: slots.length,
          itemBuilder: (context, i) => _Slot(
            label: ThDates.timeOf(slots[i]),
            chosen: slots[i] == chosen,
            highlighted: i == _highlighted,
            onTap: () => _pick(slots[i]),
            onHover: () => setState(() => _highlighted = i),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final s = context.th.strings;
    return FieldCore(
      label: w.label,
      controller: _text,
      focusNode: _focus,
      hideLabel: w.hideLabel,
      placeholder: w.placeholder ?? s.timePlaceholder,
      hint: w.hint,
      error: w.error ?? _typedError,
      size: w.size,
      variant: w.variant,
      clearable: w.clearable,
      onClear: () {
        setState(closeMenu);
        _emit(null);
      },
      enabled: w.onChanged != null,
      readOnly: w.readOnly,
      keyboardType: TextInputType.datetime,
      autocorrect: false,
      enableSuggestions: false,
      groupId: menuGroup,
      onKeyEvent: _key,
      onSubmitted: (_) => _commit(),
      onChanged: (_) {
        if (_typedError != null) setState(() => _typedError = null);
      },
      suffix: FieldIconButton(icon: ThIcons.clock, label: s.chooseTime, onPressed: _enabled ? _toggle : null),
      frameWrapper: (frame) => menuAnchor(frame, _popup),
    );
  }
}

class _Slot extends StatelessWidget {
  const _Slot({
    required this.label,
    required this.chosen,
    required this.highlighted,
    required this.onTap,
    required this.onHover,
  });

  final String label;
  final bool chosen;
  final bool highlighted;
  final VoidCallback onTap;
  final VoidCallback onHover;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return MouseRegion(
      onEnter: (_) => onHover(),
      child: ExcludeFocus(
        child: Pressable(
          onPressed: onTap,
          semantics: SemanticsProperties(button: true, selected: chosen, label: label),
          builder: (context, s) => Container(
            padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
            decoration: BoxDecoration(
              color: highlighted || s.pressed ? c.paperShade : null,
              borderRadius: BorderRadius.circular(ThRadius.sm),
            ),
            child: Row(
              spacing: Sp.x2,
              children: [
                Expanded(
                  child: Text(
                    label,
                    style: th.text.body.copyWith(
                      color: chosen ? c.accent : c.ink,
                      fontWeight: chosen ? FontWeight.w600 : FontWeight.w400,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ),
                if (chosen) Icon(ThIcons.check, size: ThSize.icon, color: c.accent),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Two time fields — "từ" and "đến" — in one labelled group; the end list
/// only offers slots after the start, and an end before the start shows
/// strings `invalidTime`. Spec: docs/components/time-picker.md.
class ThTimeRangePicker extends StatelessWidget {
  const ThTimeRangePicker({
    required this.label,
    required this.value,
    required this.onChanged,
    this.step = 15,
    this.min,
    this.max,
    this.clearable = true,
    this.hideLabel = false,
    this.hint,
    this.error,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.readOnly = false,
    super.key,
  });

  final String label;
  final ThTimeRange value;

  /// Every change of either end. null → disabled.
  final ValueChanged<ThTimeRange>? onChanged;
  final int step;
  final String? min;
  final String? max;
  final bool clearable;
  final bool hideLabel;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final s = th.strings;
    final start = ThDates.minutesOf(value.start);
    final end = ThDates.minutesOf(value.end);
    final wrong = start != null && end != null && end <= start;
    final onChanged = this.onChanged;
    ThTimePicker field(String part, String? v, ValueChanged<String?>? change, {String? min}) => ThTimePicker(
      label: '$label $part',
      hideLabel: true,
      value: v,
      onChanged: change,
      step: step,
      min: min,
      max: max,
      clearable: clearable,
      size: size,
      variant: variant,
      readOnly: readOnly,
    );
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: label,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (!hideLabel) ExcludeSemantics(child: FieldLabel(label)),
          Row(
            spacing: Sp.x2,
            children: [
              Expanded(
                child: field(
                  s.rangeStart,
                  value.start,
                  onChanged == null ? null : (v) => onChanged(ThTimeRange(v, value.end)),
                  min: min,
                ),
              ),
              ExcludeSemantics(
                child: Text('–', style: th.text.body.copyWith(color: th.colors.inkFaint)),
              ),
              Expanded(
                child: field(
                  s.rangeEnd,
                  value.end,
                  onChanged == null ? null : (v) => onChanged(ThTimeRange(value.start, v)),
                  min: start == null ? min : ThDates.timeOf(math.min(start + 1, 23 * 60 + 59)),
                ),
              ),
            ],
          ),
          FieldBelow(hint: hint, error: error ?? (wrong ? s.invalidTime : null)),
        ],
      ),
    );
  }
}
