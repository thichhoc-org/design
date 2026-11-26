import 'dart:math' as math;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../dates.dart';
import '../foundation/calendar_grid.dart';
import '../foundation/field.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'sheet.dart';
import 'text_field.dart';

enum _PresetKey { today, yesterday, last7Days, last30Days, thisWeek, thisMonth }

/// A quick pick beside a date picker's calendar. The built-in ones
/// ([today], [yesterday], [last7Days], [last30Days], [thisWeek],
/// [thisMonth]) resolve against today when the popup opens and take their
/// label from the theme's strings; a range preset in a single-date picker is
/// left out. React: a `DatePresetKey` or `{ label, value }`.
@immutable
class ThDatePreset {
  /// One day.
  const ThDatePreset({required String this.label, required DateTime value}) : start = value, end = value, _key = null;

  /// A range of days.
  const ThDatePreset.range({required String this.label, required DateTime this.start, required DateTime this.end})
    : _key = null;

  const ThDatePreset._(this._key) : label = null, start = null, end = null;

  /// "Hôm nay".
  static const today = ThDatePreset._(_PresetKey.today);

  /// "Hôm qua".
  static const yesterday = ThDatePreset._(_PresetKey.yesterday);

  /// "7 ngày qua": the last seven days, today included (range pickers).
  static const last7Days = ThDatePreset._(_PresetKey.last7Days);

  /// "30 ngày qua" (range pickers).
  static const last30Days = ThDatePreset._(_PresetKey.last30Days);

  /// "Tuần này": Monday to today (range pickers).
  static const thisWeek = ThDatePreset._(_PresetKey.thisWeek);

  /// "Tháng này": the 1st to today (range pickers).
  static const thisMonth = ThDatePreset._(_PresetKey.thisMonth);

  /// The label; null = the built-in preset's string.
  final String? label;
  final DateTime? start;
  final DateTime? end;
  final _PresetKey? _key;

  /// Spans more than one day.
  bool get isRange => switch (_key) {
    null => !ThDates.sameDay(start, end),
    _PresetKey.today || _PresetKey.yesterday => false,
    _ => true,
  };

  /// The shown label.
  String labelIn(ThStrings s) =>
      label ??
      switch (_key!) {
        _PresetKey.today => s.today,
        _PresetKey.yesterday => s.yesterday,
        _PresetKey.last7Days => s.last7Days,
        _PresetKey.last30Days => s.last30Days,
        _PresetKey.thisWeek => s.thisWeek,
        _PresetKey.thisMonth => s.thisMonth,
      };

  /// The days it stands for, counted from [today].
  ThDateRange resolve(DateTime today) {
    final t = ThDates.dateOnly(today);
    return switch (_key) {
      null => ThDateRange(ThDates.dateOnly(start!), ThDates.dateOnly(end!)),
      _PresetKey.today => ThDateRange(t, t),
      _PresetKey.yesterday => ThDateRange(ThDates.addDays(t, -1), ThDates.addDays(t, -1)),
      _PresetKey.last7Days => ThDateRange(ThDates.addDays(t, -6), t),
      _PresetKey.last30Days => ThDateRange(ThDates.addDays(t, -29), t),
      _PresetKey.thisWeek => ThDateRange(ThDates.startOfWeek(t), t),
      _PresetKey.thisMonth => ThDateRange(DateTime(t.year, t.month), t),
    };
  }

  @override
  bool operator ==(Object other) =>
      other is ThDatePreset && other._key == _key && other.label == label && other.start == start && other.end == end;

  @override
  int get hashCode => Object.hash(_key, label, start, end);
}

/// A labelled field that picks a date, week, month, quarter or year from a
/// calendar popup. Spec: docs/components/date-picker.md.
///
/// [type] `date` is typed as well (`dd/mm/yyyy`, committed on Enter or when
/// the field loses focus; a wrong date shows strings `invalidDate` until it
/// is fixed); the other types are a button showing the value. The value is
/// the first day of the unit (a week's Monday, a month's 1st…) at 00:00.
/// Below the `sm` breakpoint the calendar opens in a bottom sheet
/// ([native] false keeps the anchored popup).
class ThDatePicker extends StatefulWidget {
  const ThDatePicker({
    required this.label,
    required this.value,
    required this.onChanged,
    this.type = ThDatePickerType.date,
    this.min,
    this.max,
    this.isDateDisabled,
    this.presets,
    this.placeholder,
    this.clearable = true,
    this.native = true,
    this.hideLabel = false,
    this.hint,
    this.error,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.readOnly = false,
    super.key,
  });

  final String label;
  final DateTime? value;

  /// null → disabled.
  final ValueChanged<DateTime?>? onChanged;
  final ThDatePickerType type;
  final DateTime? min;
  final DateTime? max;

  /// Days that cannot be picked (Sundays, holidays).
  final bool Function(DateTime day)? isDateDisabled;
  final List<ThDatePreset>? presets;

  /// null = strings `datePlaceholder` for a typed date.
  final String? placeholder;
  final bool clearable;

  /// Below `sm`, open in a bottom sheet instead of the anchored popup.
  final bool native;
  final bool hideLabel;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;

  @override
  State<ThDatePicker> createState() => _ThDatePickerState();
}

/// A labelled field that picks a range of dates (weeks, months…) from the
/// calendar: the first tap sets the start, the second the end (swapped when
/// earlier). Spec: docs/components/date-picker.md.
class ThDateRangePicker extends StatefulWidget {
  const ThDateRangePicker({
    required this.label,
    required this.value,
    required this.onChanged,
    this.type = ThDatePickerType.date,
    this.min,
    this.max,
    this.isDateDisabled,
    this.presets,
    this.placeholder,
    this.clearable = true,
    this.native = true,
    this.hideLabel = false,
    this.hint,
    this.error,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.readOnly = false,
    super.key,
  });

  final String label;
  final ThDateRange value;

  /// Once both ends are picked, on a preset, and on clear. null → disabled.
  final ValueChanged<ThDateRange>? onChanged;
  final ThDatePickerType type;
  final DateTime? min;
  final DateTime? max;
  final bool Function(DateTime day)? isDateDisabled;
  final List<ThDatePreset>? presets;
  final String? placeholder;
  final bool clearable;
  final bool native;
  final bool hideLabel;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;

  @override
  State<ThDateRangePicker> createState() => _ThDateRangePickerState();
}

/// Height the popup needs below (or above) the field before it flips.
const double _popupHeight = ThSize.hit * 8 + Sp.x8 + Sp.x4;

/// Opens a picker's panel anchored under the field, or in a bottom sheet on
/// phones; closes it on a pick, Esc or a tap outside.
mixin _PopupHost<T extends StatefulWidget> on State<T> {
  final overlay = OverlayPortalController();
  final link = LayerLink();
  final tapGroup = Object();
  final fieldKey = GlobalKey();
  final fieldFocus = FocusNode(debugLabel: 'ThDatePicker');
  bool up = false;
  BuildContext? sheetContext;

  bool get useSheet;
  bool get enabled;
  bool get isOpen => overlay.isShowing || sheetContext != null;
  String get title;

  /// The panel; [sheet] when it fills a bottom sheet.
  Widget panel(BuildContext context, {required bool sheet});

  /// Called before the panel shows.
  void willOpen() {}

  @override
  void dispose() {
    fieldFocus.dispose();
    super.dispose();
  }

  void open() {
    if (!enabled || isOpen) return;
    willOpen();
    if (useSheet) {
      ThSheet.show<void>(
        context,
        title: title,
        builder: (context) {
          sheetContext = context;
          return panel(context, sheet: true);
        },
      ).whenComplete(() {
        sheetContext = null;
        if (mounted) setState(() {});
      });
      setState(() {});
      return;
    }
    final box = fieldKey.currentContext?.findRenderObject() as RenderBox?;
    if (box != null && box.hasSize) {
      final top = box.localToGlobal(Offset.zero).dy;
      final bottom = top + box.size.height;
      final screen = MediaQuery.sizeOf(context).height;
      up = bottom + _popupHeight > screen && top - _popupHeight > 0;
    }
    setState(overlay.show);
  }

  void close({bool refocus = true}) {
    final sheet = sheetContext;
    if (sheet != null) {
      sheetContext = null;
      Navigator.of(sheet).pop();
    } else if (overlay.isShowing) {
      setState(overlay.hide);
    } else {
      return;
    }
    if (refocus) fieldFocus.requestFocus();
  }

  void toggle() => isOpen ? close() : open();

  Widget anchor(Widget field) => TapRegion(
    groupId: tapGroup,
    child: CompositedTransformTarget(
      key: fieldKey,
      link: link,
      child: OverlayPortal(controller: overlay, overlayChildBuilder: _popup, child: field),
    ),
  );

  Widget _popup(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return CompositedTransformFollower(
      link: link,
      showWhenUnlinked: false,
      targetAnchor: up ? Alignment.topLeft : Alignment.bottomLeft,
      followerAnchor: up ? Alignment.bottomLeft : Alignment.topLeft,
      offset: Offset(0, up ? -Sp.x1 : Sp.x1),
      child: Align(
        alignment: up ? Alignment.bottomLeft : Alignment.topLeft,
        child: TapRegion(
          groupId: tapGroup,
          onTapOutside: (_) => close(refocus: false),
          child: CallbackShortcuts(
            bindings: {const SingleActivator(LogicalKeyboardKey.escape): close},
            child: DefaultTextStyle(
              style: th.text.body.copyWith(color: c.ink),
              child: Container(
                padding: const EdgeInsets.all(Sp.x2),
                decoration: BoxDecoration(
                  color: c.paperCard,
                  borderRadius: BorderRadius.circular(ThRadius.md),
                  border: Border.all(color: c.rule, width: Th.border),
                  boxShadow: thShadow(2, dark: th.isDark),
                ),
                child: panel(context, sheet: false),
              ),
            ),
          ),
        ),
      ),
    );
  }

  /// The preset list: a column beside the calendar, a wrap above it in a sheet.
  Widget presetList(List<(String, VoidCallback)> items, {required bool sheet}) {
    final th = context.th;
    final rows = [for (final (label, onTap) in items) _PresetRow(label: label, onPressed: onTap, compact: sheet)];
    return Semantics(
      label: th.strings.presets,
      container: true,
      explicitChildNodes: true,
      child: sheet
          ? Wrap(spacing: Sp.x2, runSpacing: Sp.x2, children: rows)
          : IntrinsicWidth(
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: rows),
            ),
    );
  }

  /// Presets beside / above [calendar].
  Widget withPresets(Widget calendar, Widget? presets, {required bool sheet}) {
    if (presets == null) return calendar;
    final c = context.th.colors;
    if (sheet) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x3,
        children: [presets, calendar],
      );
    }
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          presets,
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Sp.x2),
            child: SizedBox(
              width: Th.border,
              child: ColoredBox(color: c.rule),
            ),
          ),
          calendar,
        ],
      ),
    );
  }
}

class _PresetRow extends StatelessWidget {
  const _PresetRow({required this.label, required this.onPressed, required this.compact});

  final String label;
  final VoidCallback onPressed;

  /// A bordered chip (sheet) instead of a menu row.
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Pressable(
      onPressed: onPressed,
      label: label,
      builder: (context, s) => FocusRing(
        visible: s.focused,
        radius: ThRadius.sm,
        child: Container(
          constraints: const BoxConstraints(minHeight: ThSize.hit),
          alignment: AlignmentDirectional.centerStart,
          padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
          decoration: BoxDecoration(
            color: s.hovered || s.pressed ? c.paperShade : null,
            borderRadius: BorderRadius.circular(ThRadius.sm),
            border: compact ? Border.all(color: c.rule, width: Th.border) : null,
          ),
          child: Text(label, style: th.text.body.copyWith(color: c.ink)),
        ),
      ),
    );
  }
}

bool _outOfBounds(DateTime start, DateTime end, DateTime? min, DateTime? max) =>
    (min != null && end.isBefore(ThDates.dateOnly(min))) || (max != null && start.isAfter(ThDates.dateOnly(max)));

class _ThDatePickerState extends State<ThDatePicker> with _PopupHost<ThDatePicker> {
  late final TextEditingController _text = TextEditingController(
    text: widget.value == null ? '' : ThDates.format(ThDates.startOf(widget.value!, widget.type), type: widget.type),
  );
  String? _typedError;

  /// The text of the last value committed or received, so a blur right
  /// after Enter does not report it twice.
  String _committed = '';

  bool get _typed => widget.type == ThDatePickerType.date;

  @override
  bool get enabled => widget.onChanged != null && !widget.readOnly;

  @override
  bool get useSheet => widget.native && MediaQuery.sizeOf(context).width < ThBreakpoint.sm;

  @override
  String get title => widget.label;

  @override
  void initState() {
    super.initState();
    fieldFocus.addListener(_onFocus);
    _committed = _text.text;
  }

  @override
  void didUpdateWidget(ThDatePicker old) {
    super.didUpdateWidget(old);
    if (old.value != widget.value || old.type != widget.type) {
      final text = _formatted(widget.value);
      if (_text.text != text) _text.text = text;
      _committed = text;
      _typedError = null;
    }
    if (!enabled && overlay.isShowing) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) close(refocus: false);
      });
    }
  }

  @override
  void dispose() {
    fieldFocus.removeListener(_onFocus);
    _text.dispose();
    super.dispose();
  }

  String _formatted(DateTime? d) => d == null ? '' : ThDates.format(d, type: widget.type, strings: _strings);

  ThStrings get _strings => mounted ? context.th.strings : ThStrings.vi;

  void _onFocus() {
    if (!fieldFocus.hasFocus && _typed && !isOpen) _commitText();
  }

  bool _disabledDay(DateTime d) =>
      _outOfBounds(d, d, widget.min, widget.max) || (widget.isDateDisabled?.call(d) ?? false);

  void _emit(DateTime? d) {
    final next = d == null ? null : ThDates.startOf(d, widget.type);
    setState(() => _typedError = null);
    _text.text = _committed = _formatted(next);
    if (next != widget.value) widget.onChanged?.call(next);
  }

  void _commitText() {
    final t = _text.text.trim();
    if (t == _committed) return;
    if (t.isEmpty) {
      _emit(null);
      return;
    }
    final d = ThDates.parse(t);
    if (d == null) {
      setState(() => _typedError = _strings.invalidDate);
    } else if (_disabledDay(d)) {
      setState(() => _typedError = _strings.dateUnavailable);
    } else {
      _emit(d);
    }
  }

  void _pick(DateTime d) {
    _emit(d);
    close();
  }

  @override
  Widget panel(BuildContext context, {required bool sheet}) {
    final s = context.th.strings;
    final presets = widget.presets?.where((p) => !p.isRange).toList() ?? const [];
    final today = ThDates.today();
    final v = widget.value;
    return withPresets(
      _Panel(
        type: widget.type,
        initial: v ?? today,
        min: widget.min,
        max: widget.max,
        isDateDisabled: widget.isDateDisabled,
        spans: v == null ? const [] : [(ThDates.startOf(v, widget.type), ThDates.endOf(v, widget.type))],
        band: null,
        onPick: _pick,
        expand: sheet,
      ),
      presets.isEmpty
          ? null
          : presetList([for (final p in presets) (p.labelIn(s), () => _pick(p.resolve(today).start!))], sheet: sheet),
      sheet: sheet,
    );
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    if (event.logicalKey == LogicalKeyboardKey.arrowDown && !isOpen) {
      open();
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final th = context.th;
    final s = th.strings;
    final error = w.error ?? _typedError;
    final calendarButton = FieldIconButton(
      icon: ThIcons.calendar,
      label: s.openCalendar,
      onPressed: enabled ? toggle : null,
    );
    if (_typed) {
      return FieldCore(
        label: w.label,
        controller: _text,
        focusNode: fieldFocus,
        hideLabel: w.hideLabel,
        placeholder: w.placeholder ?? s.datePlaceholder,
        hint: w.hint,
        error: error,
        size: w.size,
        variant: w.variant,
        clearable: w.clearable,
        onClear: () => _emit(null),
        enabled: w.onChanged != null,
        readOnly: w.readOnly,
        keyboardType: TextInputType.datetime,
        autocorrect: false,
        enableSuggestions: false,
        groupId: tapGroup,
        onKeyEvent: _key,
        onSubmitted: (_) => _commitText(),
        onChanged: (_) {
          if (_typedError != null) setState(() => _typedError = null);
        },
        suffix: calendarButton,
        frameWrapper: anchor,
      );
    }
    final v = w.value;
    return PickerField(
      label: w.label,
      hideLabel: w.hideLabel,
      text: v == null ? null : _formatted(v),
      placeholder: w.placeholder,
      hint: w.hint,
      error: error,
      size: w.size,
      variant: w.variant,
      enabled: w.onChanged != null,
      readOnly: w.readOnly,
      open: isOpen,
      focusNode: fieldFocus,
      icon: ThIcons.calendar,
      onPressed: enabled ? toggle : null,
      onClear: w.clearable && v != null && enabled ? () => _emit(null) : null,
      wrap: anchor,
    );
  }
}

class _ThDateRangePickerState extends State<ThDateRangePicker> with _PopupHost<ThDateRangePicker> {
  DateTime? _pending;
  DateTime? _hover;

  @override
  bool get enabled => widget.onChanged != null && !widget.readOnly;

  @override
  bool get useSheet => widget.native && MediaQuery.sizeOf(context).width < ThBreakpoint.sm;

  @override
  String get title => widget.label;

  @override
  void willOpen() {
    _pending = null;
    _hover = null;
  }

  String _fmt(DateTime d) => ThDates.format(d, type: widget.type, strings: context.th.strings);

  void _emit(ThDateRange r) {
    if (r != widget.value) widget.onChanged?.call(r);
  }

  void _pick(DateTime unit, StateSetter? rebuild) {
    final p = _pending;
    if (p == null) {
      void set() => _pending = unit;
      rebuild == null ? setState(set) : rebuild(set);
      setState(() {});
      return;
    }
    final a = p.isAfter(unit) ? unit : p;
    final b = p.isAfter(unit) ? p : unit;
    _pending = null;
    close();
    _emit(ThDateRange(ThDates.startOf(a, widget.type), ThDates.startOf(b, widget.type)));
  }

  @override
  Widget panel(BuildContext context, {required bool sheet}) {
    final s = context.th.strings;
    final today = ThDates.today();
    final presets = widget.presets ?? const [];
    // The sheet lives in another route: rebuild it through its own setter.
    return StatefulBuilder(
      builder: (context, rebuild) {
        void hover(DateTime? d) => rebuild(() => _hover = d);
        final type = widget.type;
        final List<(DateTime, DateTime)> spans;
        (DateTime, DateTime)? band;
        final p = _pending;
        if (p != null) {
          spans = [(ThDates.startOf(p, type), ThDates.endOf(p, type))];
          final h = _hover;
          if (h != null) {
            final a = p.isAfter(h) ? h : p;
            final b = p.isAfter(h) ? p : h;
            band = (ThDates.startOf(a, type), ThDates.endOf(b, type));
          }
        } else {
          final st = widget.value.start;
          final en = widget.value.end;
          spans = [
            if (st != null) (ThDates.startOf(st, type), ThDates.endOf(st, type)),
            if (en != null) (ThDates.startOf(en, type), ThDates.endOf(en, type)),
          ];
          if (st != null && en != null) band = (ThDates.startOf(st, type), ThDates.endOf(en, type));
        }
        return withPresets(
          _Panel(
            type: type,
            initial: _pending ?? widget.value.start ?? today,
            min: widget.min,
            max: widget.max,
            isDateDisabled: widget.isDateDisabled,
            spans: spans,
            band: band,
            onPick: (d) => _pick(d, sheet ? rebuild : null),
            onHover: p == null ? null : hover,
            expand: sheet,
          ),
          presets.isEmpty
              ? null
              : presetList([
                  for (final preset in presets)
                    (
                      preset.labelIn(s),
                      () {
                        final r = preset.resolve(today);
                        close();
                        _emit(ThDateRange(ThDates.startOf(r.start!, type), ThDates.startOf(r.end!, type)));
                      },
                    ),
                ], sheet: sheet),
          sheet: sheet,
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final s = context.th.strings;
    final v = w.value;
    final text = v.isEmpty ? null : '${v.start == null ? '…' : _fmt(v.start!)} – ${v.end == null ? '…' : _fmt(v.end!)}';
    return PickerField(
      label: w.label,
      hideLabel: w.hideLabel,
      text: text,
      semanticsValue: v.isEmpty
          ? null
          : '${s.rangeStart} ${v.start == null ? '' : _fmt(v.start!)} ${s.rangeEnd} ${v.end == null ? '' : _fmt(v.end!)}',
      placeholder: w.placeholder,
      hint: w.hint,
      error: w.error,
      size: w.size,
      variant: w.variant,
      enabled: w.onChanged != null,
      readOnly: w.readOnly,
      open: isOpen,
      focusNode: fieldFocus,
      icon: ThIcons.calendar,
      onPressed: enabled ? toggle : null,
      onClear: w.clearable && !v.isEmpty && enabled ? () => _emit(const ThDateRange(null, null)) : null,
      wrap: anchor,
    );
  }
}

/// A field-looking button that shows a picked value (the date picker's
/// non-typed types, the range picker): label, frame, hint / error. Shared
/// with the time pickers' siblings. Not exported.
class PickerField extends StatelessWidget {
  const PickerField({
    required this.label,
    required this.text,
    required this.focusNode,
    required this.onPressed,
    required this.icon,
    this.semanticsValue,
    this.hideLabel = false,
    this.placeholder,
    this.hint,
    this.error,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.enabled = true,
    this.readOnly = false,
    this.open = false,
    this.onClear,
    this.wrap,
    super.key,
  });

  final String label;
  final String? text;
  final String? semanticsValue;
  final FocusNode focusNode;
  final VoidCallback? onPressed;
  final IconData icon;
  final bool hideLabel;
  final String? placeholder;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool enabled;
  final bool readOnly;
  final bool open;
  final VoidCallback? onClear;
  final Widget Function(Widget field)? wrap;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final hasError = error != null;
    final height = fieldHeight(th, size);
    final padX = size == ThFieldSize.lg ? Sp.x4 : Sp.x3;
    final muted = !enabled || readOnly;
    final onClear = this.onClear;
    Widget frame = Shortcuts(
      shortcuts: const {SingleActivator(LogicalKeyboardKey.arrowDown): ActivateIntent()},
      child: Pressable(
        onPressed: onPressed,
        focusNode: focusNode,
        semantics: SemanticsProperties(
          button: true,
          expanded: open,
          label: label,
          value: semanticsValue ?? text ?? placeholder,
          hint: error,
        ),
        builder: (context, s) {
          final active = open || s.focused;
          final Color fill;
          final Color edge;
          switch (variant) {
            case ThFieldVariant.outlined:
              fill = muted ? c.paperShade : c.paperCard;
              edge = !enabled ? c.rule : (hasError ? c.danger : (active ? c.accent : c.ruleStrong));
            case ThFieldVariant.filled:
              fill = c.paperShade;
              edge = !enabled
                  ? Th.transparent
                  : (hasError ? c.danger : (active ? c.accent : (s.hovered ? c.ruleStrong : Th.transparent)));
            case ThFieldVariant.borderless:
              fill = Th.transparent;
              edge = !enabled ? Th.transparent : (hasError ? c.danger : (active ? c.accent : Th.transparent));
          }
          return FocusRing(
            visible: s.focused,
            radius: ThRadius.md,
            child: AnimatedContainer(
              duration: th.duration(ThMotion.durationFast),
              constraints: BoxConstraints(minHeight: height),
              padding: EdgeInsets.symmetric(horizontal: padX, vertical: math.max(0, fieldPadY(height))),
              decoration: BoxDecoration(
                color: fill,
                borderRadius: fieldRadius(context),
                border: Border.all(color: edge, width: Th.border),
              ),
              child: Row(
                spacing: Sp.x2,
                children: [
                  Expanded(
                    child: Text(
                      text ?? placeholder ?? '',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: th.text.body.copyWith(color: text == null || !enabled ? c.inkFaint : c.ink),
                    ),
                  ),
                  // The clear button sits on top of the press area; the
                  // Pressable below excludes its subtree's semantics, so it
                  // is announced on its own.
                  if (onClear != null) const SizedBox(width: Sp.x6),
                  Icon(icon, size: ThSize.icon, color: open ? c.accent : c.inkFaint),
                ],
              ),
            ),
          );
        },
      ),
    );
    if (onClear != null) {
      frame = Stack(
        alignment: AlignmentDirectional.centerEnd,
        children: [
          frame,
          PositionedDirectional(
            end: padX + ThSize.icon + Sp.x2,
            child: FieldIconButton(icon: ThIcons.clear, label: th.strings.clear, onPressed: onClear),
          ),
        ],
      );
    }
    if (wrap case final w?) frame = w(frame);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (!hideLabel) ExcludeSemantics(child: FieldLabel(label, onTap: onPressed)),
        frame,
        FieldBelow(hint: hint, error: error),
      ],
    );
  }
}

enum _View { days, months, quarters, years }

/// The calendar inside a picker: days, months, quarters or years, the header
/// to step pages and levels, and the keyboard. [spans] are drawn picked
/// (accent), [band] between them (accent-soft).
class _Panel extends StatefulWidget {
  const _Panel({
    required this.type,
    required this.initial,
    required this.spans,
    required this.band,
    required this.onPick,
    required this.expand,
    this.min,
    this.max,
    this.isDateDisabled,
    this.onHover,
  });

  final ThDatePickerType type;
  final DateTime initial;
  final List<(DateTime, DateTime)> spans;
  final (DateTime, DateTime)? band;
  final ValueChanged<DateTime> onPick;
  final ValueChanged<DateTime?>? onHover;

  /// Fill the width (a bottom sheet) instead of hit-sized cells.
  final bool expand;
  final DateTime? min;
  final DateTime? max;
  final bool Function(DateTime day)? isDateDisabled;

  @override
  State<_Panel> createState() => _PanelState();
}

class _PanelState extends State<_Panel> {
  final _focus = FocusNode(debugLabel: 'calendar');
  late _View _view = _startView;
  late DateTime _active = ThDates.startOf(widget.initial, _unitOf(_startView));
  DateTime? _hovered;

  _View get _startView => switch (widget.type) {
    ThDatePickerType.date || ThDatePickerType.week => _View.days,
    ThDatePickerType.month => _View.months,
    ThDatePickerType.quarter => _View.quarters,
    ThDatePickerType.year => _View.years,
  };

  ThDatePickerType _unitOf(_View v) => switch (v) {
    _View.days => ThDatePickerType.date,
    _View.months => ThDatePickerType.month,
    _View.quarters => ThDatePickerType.quarter,
    _View.years => ThDatePickerType.year,
  };

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }

  bool _unitDisabled(DateTime start, _View view) {
    final end = ThDates.endOf(start, _unitOf(view));
    if (_outOfBounds(start, end, widget.min, widget.max)) return true;
    return view == _View.days && (widget.isDateDisabled?.call(start) ?? false);
  }

  bool _inSpan(DateTime d) => widget.spans.any((s) => !d.isBefore(s.$1) && !d.isAfter(s.$2));

  bool _inBand(DateTime d) {
    final b = widget.band;
    return b != null && !d.isBefore(b.$1) && !d.isAfter(b.$2);
  }

  /// First unit of the page holding [d] in [view].
  DateTime _pageOf(DateTime d, _View view) => switch (view) {
    _View.days => DateTime(d.year, d.month),
    _View.months || _View.quarters => DateTime(d.year),
    _View.years => DateTime(d.year - d.year % 12),
  };

  DateTime _step(DateTime d, int pages) => switch (_view) {
    _View.days => ThDates.addMonths(d, pages),
    _View.months || _View.quarters => ThDates.addMonths(d, pages * 12),
    _View.years => ThDates.addMonths(d, pages * 144),
  };

  bool _pageDisabled(int pages) {
    final page = _pageOf(_step(_active, pages), _view);
    final end = switch (_view) {
      _View.days => ThDates.endOf(page, ThDatePickerType.month),
      _View.months || _View.quarters => ThDates.endOf(page, ThDatePickerType.year),
      _View.years => DateTime(page.year + 11, 12, 31),
    };
    return _outOfBounds(page, end, widget.min, widget.max);
  }

  void _press(DateTime unit) {
    if (_unitDisabled(unit, _view)) return;
    final type = widget.type;
    switch (_view) {
      case _View.days:
        widget.onPick(unit);
      case _View.months:
        if (type == ThDatePickerType.month) {
          widget.onPick(unit);
        } else {
          setState(() {
            _view = _View.days;
            _active = unit;
          });
        }
      case _View.quarters:
        widget.onPick(unit);
      case _View.years:
        if (type == ThDatePickerType.year) {
          widget.onPick(unit);
        } else {
          setState(() {
            _view = type == ThDatePickerType.quarter ? _View.quarters : _View.months;
            _active = DateTime(unit.year, type == ThDatePickerType.quarter ? 1 : _active.month);
          });
        }
    }
  }

  void _up() => setState(() {
    _view = switch (_view) {
      _View.days => _View.months,
      _View.months || _View.quarters => _View.years,
      _View.years => _View.years,
    };
    _active = ThDates.startOf(_active, _unitOf(_view));
  });

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (isActivateKey(event)) {
      _press(_active);
      return KeyEventResult.handled;
    }
    DateTime? next;
    if (_view == _View.days) {
      next = calendarDayMove(event, _active);
    } else if (event is KeyDownEvent || event is KeyRepeatEvent) {
      final (small, row) = switch (_view) {
        _View.months => (1, 3),
        _View.quarters => (3, 6),
        _ => (12, 36),
      };
      next = switch (event.logicalKey) {
        LogicalKeyboardKey.arrowLeft => ThDates.addMonths(_active, -small),
        LogicalKeyboardKey.arrowRight => ThDates.addMonths(_active, small),
        LogicalKeyboardKey.arrowUp => ThDates.addMonths(_active, -row),
        LogicalKeyboardKey.arrowDown => ThDates.addMonths(_active, row),
        LogicalKeyboardKey.pageUp => _step(_active, -1),
        LogicalKeyboardKey.pageDown => _step(_active, 1),
        _ => null,
      };
    }
    if (next == null) return KeyEventResult.ignored;
    final n = next;
    setState(() => _active = n);
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final s = th.strings;
    final focusShown = _focus.hasFocus && keyboardHighlight;
    final page = _pageOf(_active, _view);
    final weekNumbers = widget.type == ThDatePickerType.week && _view == _View.days;
    final (title, prev, next) = switch (_view) {
      _View.days => (calendarMonthTitle(page, s), s.previousMonth, s.nextMonth),
      _View.months || _View.quarters => ('${page.year}', s.previousYear, s.nextYear),
      _View.years => ('${page.year} – ${page.year + 11}', s.previousYears, s.nextYears),
    };
    final header = CalendarHeader(
      title: title,
      previousLabel: prev,
      nextLabel: next,
      onPrevious: _pageDisabled(-1) ? null : () => setState(() => _active = _step(_active, -1)),
      onNext: _pageDisabled(1) ? null : () => setState(() => _active = _step(_active, 1)),
      onTitle: _view == _View.years ? null : _up,
      titleLabel: _view == _View.days ? s.chooseMonth : s.chooseYear,
    );

    final Widget grid;
    if (_view == _View.days) {
      final hoverWeek = widget.type == ThDatePickerType.week ? _hovered : null;
      grid = CalendarDayGrid(
        month: page,
        active: _active,
        label: title,
        weekNumbers: weekNumbers,
        isDisabled: (d) => _unitDisabled(d, _View.days),
        isSelected: _inSpan,
        hovered: _hovered,
        onHover: (d) {
          setState(() => _hovered = d);
          widget.onHover?.call(d == null ? null : ThDates.startOf(d, widget.type));
        },
        onPressed: (d) {
          setState(() => _active = d);
          _press(d);
        },
        cellBuilder: (context, day) => _DayCell(
          day: day,
          picked: _inSpan(day.date),
          band: _inBand(day.date),
          weekHover:
              hoverWeek != null && ThDates.sameDay(ThDates.startOfWeek(day.date), ThDates.startOfWeek(hoverWeek)),
          ring: focusShown && day.active,
        ),
      );
    } else {
      final List<DateTime> units;
      final int columns;
      String label(DateTime u) => switch (_view) {
        _View.months => s.monthShort[u.month - 1],
        _View.quarters => thFormat(s.quarterValue, {'quarter': (u.month - 1) ~/ 3 + 1, 'year': u.year}),
        _ => '${u.year}',
      };
      String spoken(DateTime u) => switch (_view) {
        _View.months => calendarMonthTitle(u, s),
        _ => label(u),
      };
      switch (_view) {
        case _View.months:
          units = [for (var m = 1; m <= 12; m++) DateTime(page.year, m)];
          columns = 3;
        case _View.quarters:
          units = [for (var q = 0; q < 4; q++) DateTime(page.year, q * 3 + 1)];
          columns = 2;
        default:
          units = [for (var y = 0; y < 12; y++) DateTime(page.year + y)];
          columns = 3;
      }
      final today = ThDates.today();
      final unit = _unitOf(_view);
      grid = Semantics(
        label: title,
        container: true,
        explicitChildNodes: true,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (var r = 0; r < units.length / columns; r++)
              Row(
                children: [
                  for (final u in units.skip(r * columns).take(columns))
                    Expanded(
                      child: _UnitCell(
                        label: label(u),
                        spoken: spoken(u),
                        picked: _inSpan(u),
                        band: _inBand(u),
                        current: ThDates.sameDay(ThDates.startOf(today, unit), u),
                        disabled: _unitDisabled(u, _view),
                        ring: focusShown && ThDates.sameDay(u, ThDates.startOf(_active, unit)),
                        onPressed: () {
                          setState(() => _active = u);
                          _press(u);
                        },
                      ),
                    ),
                ],
              ),
          ],
        ),
      );
    }

    final width = (weekNumbers ? 8 : 7) * ThSize.hit;
    final body = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: Sp.x1,
      children: [header, grid],
    );
    return Focus(
      focusNode: _focus,
      autofocus: true,
      onKeyEvent: _key,
      onFocusChange: (_) => setState(() {}),
      child: widget.expand ? body : SizedBox(width: width, child: body),
    );
  }
}

class _DayCell extends StatelessWidget {
  const _DayCell({
    required this.day,
    required this.picked,
    required this.band,
    required this.weekHover,
    required this.ring,
  });

  final CalendarDay day;
  final bool picked;
  final bool band;
  final bool weekHover;
  final bool ring;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final Color? fill = picked
        ? c.accent
        : band
        ? c.accentSoft
        : (day.hovered || weekHover) && !day.disabled
        ? c.paperShade
        : null;
    final color = picked
        ? c.onAccent
        : day.inMonth
        ? c.ink
        : c.inkFaint;
    return Opacity(
      opacity: day.disabled ? Th.disabledOpacity : 1,
      child: Container(
        color: band && !picked ? fill : null,
        child: FocusRing(
          visible: ring,
          radius: ThRadius.sm,
          inside: true,
          child: Container(
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: band && !picked ? null : fill,
              borderRadius: BorderRadius.circular(ThRadius.sm),
              border: day.today && !picked ? Border.all(color: c.accent, width: Th.border) : null,
            ),
            child: Text(
              '${day.date.day}',
              style: th.text.body.copyWith(
                color: color,
                fontWeight: picked || day.today ? FontWeight.w600 : FontWeight.w400,
                decoration: day.disabled ? TextDecoration.lineThrough : null,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _UnitCell extends StatelessWidget {
  const _UnitCell({
    required this.label,
    required this.spoken,
    required this.picked,
    required this.band,
    required this.current,
    required this.disabled,
    required this.ring,
    required this.onPressed,
  });

  final String label;
  final String spoken;
  final bool picked;
  final bool band;
  final bool current;
  final bool disabled;
  final bool ring;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Semantics(
      button: true,
      selected: picked,
      enabled: !disabled,
      label: spoken,
      onTap: disabled ? null : onPressed,
      child: ExcludeSemantics(
        child: MouseRegion(
          cursor: disabled ? SystemMouseCursors.basic : SystemMouseCursors.click,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: disabled ? null : onPressed,
            child: Opacity(
              opacity: disabled ? Th.disabledOpacity : 1,
              child: Container(
                height: ThSize.hit,
                color: band && !picked ? c.accentSoft : null,
                padding: const EdgeInsets.all(Sp.x1 / 2),
                child: FocusRing(
                  visible: ring,
                  radius: ThRadius.sm,
                  inside: true,
                  child: Container(
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: picked ? c.accent : null,
                      borderRadius: BorderRadius.circular(ThRadius.sm),
                      border: current && !picked ? Border.all(color: c.accent, width: Th.border) : null,
                    ),
                    child: Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: th.text.body.copyWith(
                        color: picked ? c.onAccent : c.ink,
                        fontWeight: picked ? FontWeight.w600 : FontWeight.w400,
                      ),
                    ),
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
