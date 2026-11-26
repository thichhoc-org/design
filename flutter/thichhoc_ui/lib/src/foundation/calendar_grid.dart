import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../dates.dart';
import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import '../widgets/icon_button.dart';
import 'metrics.dart';
import 'pressable.dart';

// The calendar grid shared by ThDatePicker / ThDateRangePicker (the popup)
// and ThCalendar (the display): Monday-first weeks, the header with its
// arrows, the keyboard. Spec: docs/components/date-picker.md, calendar.md.
// Not exported.

/// The 42 days (six Monday-first weeks) shown for [month].
List<DateTime> calendarDays(DateTime month) {
  final first = ThDates.startOfWeek(DateTime(month.year, month.month));
  return [for (var i = 0; i < 42; i++) ThDates.addDays(first, i)];
}

/// A day cell's accessible name: strings `dateLabel`.
String calendarDayLabel(DateTime d, ThStrings s) => thFormat(s.dateLabel, {
  'weekday': s.weekdayNames[d.weekday - 1],
  'day': d.day,
  'month': d.month,
  'monthName': s.monthNames[d.month - 1],
  'year': d.year,
});

/// The header title of a month: strings `monthYear`.
String calendarMonthTitle(DateTime d, ThStrings s) =>
    thFormat(s.monthYear, {'month': d.month, 'monthName': s.monthNames[d.month - 1], 'year': d.year});

/// What a day cell is, for its builder.
@immutable
class CalendarDay {
  const CalendarDay({
    required this.date,
    required this.inMonth,
    required this.today,
    required this.active,
    required this.disabled,
    required this.hovered,
  });

  final DateTime date;

  /// In the month shown (not a leading / trailing day of a neighbour).
  final bool inMonth;
  final bool today;

  /// The keyboard's cell, with the focus ring while the grid has keyboard focus.
  final bool active;
  final bool disabled;
  final bool hovered;
}

/// Where a key moves the active day of a day grid: ← → a day, ↑ ↓ a week,
/// PageUp / PageDown a month (Shift: a year), Home / End the week's ends.
/// Null for any other key.
DateTime? calendarDayMove(KeyEvent event, DateTime active) {
  if (event is! KeyDownEvent && event is! KeyRepeatEvent) return null;
  final shift = HardwareKeyboard.instance.isShiftPressed;
  return switch (event.logicalKey) {
    LogicalKeyboardKey.arrowLeft => ThDates.addDays(active, -1),
    LogicalKeyboardKey.arrowRight => ThDates.addDays(active, 1),
    LogicalKeyboardKey.arrowUp => ThDates.addDays(active, -7),
    LogicalKeyboardKey.arrowDown => ThDates.addDays(active, 7),
    LogicalKeyboardKey.pageUp => ThDates.addMonths(active, shift ? -12 : -1),
    LogicalKeyboardKey.pageDown => ThDates.addMonths(active, shift ? 12 : 1),
    LogicalKeyboardKey.home => ThDates.startOfWeek(active),
    LogicalKeyboardKey.end => ThDates.addDays(ThDates.startOfWeek(active), 6),
    _ => null,
  };
}

/// Enter / Space / numpad Enter.
bool isActivateKey(KeyEvent event) =>
    event is KeyDownEvent &&
    (event.logicalKey == LogicalKeyboardKey.enter ||
        event.logicalKey == LogicalKeyboardKey.numpadEnter ||
        event.logicalKey == LogicalKeyboardKey.space);

/// Whether keyboard focus highlights show (a hardware keyboard was used).
bool get keyboardHighlight => FocusManager.instance.highlightMode == FocusHighlightMode.traditional;

/// ‹ title › — the arrows step a page, the title (a button when [onTitle]
/// is set) steps up a level. [trailing] sits after the arrows (Calendar's
/// today button and view switch).
class CalendarHeader extends StatelessWidget {
  const CalendarHeader({
    required this.title,
    required this.previousLabel,
    required this.nextLabel,
    required this.onPrevious,
    required this.onNext,
    this.onTitle,
    this.titleLabel,
    this.large = false,
    super.key,
  });

  final String title;
  final String previousLabel;
  final String nextLabel;
  final VoidCallback? onPrevious;
  final VoidCallback? onNext;
  final VoidCallback? onTitle;

  /// Accessible name of the title button ("Chọn tháng"), read with [title].
  final String? titleLabel;

  /// Calendar's header: the title in `h3`, the arrows first.
  final bool large;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final style = large ? th.text.h3 : th.text.label;
    final onTitle = this.onTitle;
    final Widget titleWidget = onTitle == null
        ? Semantics(
            header: true,
            liveRegion: true,
            child: Text(title, style: style, maxLines: 1, overflow: TextOverflow.ellipsis),
          )
        : Pressable(
            onPressed: onTitle,
            semantics: SemanticsProperties(button: true, label: title, hint: titleLabel, liveRegion: true),
            builder: (context, s) => FocusRing(
              visible: s.focused,
              radius: ThRadius.sm,
              child: Container(
                constraints: const BoxConstraints(minHeight: ThSize.hit),
                alignment: Alignment.center,
                padding: const EdgeInsets.symmetric(horizontal: Sp.x2),
                decoration: BoxDecoration(
                  color: s.hovered || s.pressed ? c.paperShade : null,
                  borderRadius: BorderRadius.circular(ThRadius.sm),
                ),
                child: Text(title, style: style, maxLines: 1, overflow: TextOverflow.ellipsis),
              ),
            ),
          );
    final prev = ThIconButton(icon: ThIcons.back, label: previousLabel, onPressed: onPrevious, tooltip: false);
    final next = ThIconButton(icon: ThIcons.chevronRight, label: nextLabel, onPressed: onNext, tooltip: false);
    if (large) {
      return Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          prev,
          next,
          const SizedBox(width: Sp.x2),
          Flexible(child: titleWidget),
        ],
      );
    }
    return Row(
      children: [
        prev,
        Expanded(child: Center(child: titleWidget)),
        next,
      ],
    );
  }
}

/// Six Monday-first weeks of [month] under weekday heads, each cell drawn
/// by [cellBuilder]. Cells are buttons for screen readers and pointers; the
/// keyboard is the caller's (one focus for the whole grid, [active] marks
/// the keyboard's cell).
class CalendarDayGrid extends StatelessWidget {
  const CalendarDayGrid({
    required this.month,
    required this.active,
    required this.cellBuilder,
    required this.onPressed,
    required this.label,
    this.isDisabled,
    this.isSelected,
    this.cellHint,
    this.onHover,
    this.hovered,
    this.weekNumbers = false,
    this.cellHeight = ThSize.hit,
    this.lines = false,
    super.key,
  });

  /// Any day of the month shown.
  final DateTime month;
  final DateTime active;
  final Widget Function(BuildContext context, CalendarDay day) cellBuilder;
  final ValueChanged<DateTime> onPressed;

  /// Names the grid (the header title).
  final String label;
  final bool Function(DateTime day)? isDisabled;
  final bool Function(DateTime day)? isSelected;

  /// Read after a cell's name (Calendar's event count).
  final String? Function(DateTime day)? cellHint;
  final ValueChanged<DateTime?>? onHover;
  final DateTime? hovered;

  /// A first column with ISO week numbers (the week picker).
  final bool weekNumbers;
  final double cellHeight;

  /// Hairlines between cells (Calendar).
  final bool lines;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final days = calendarDays(month);
    final today = ThDates.today();
    final rule = BorderSide(color: c.rule, width: Th.border);
    final head = th.text.small.copyWith(color: c.inkFaint);

    Widget cell(DateTime d) {
      final disabled = isDisabled?.call(d) ?? false;
      final info = CalendarDay(
        date: d,
        inMonth: d.month == month.month,
        today: ThDates.sameDay(d, today),
        active: ThDates.sameDay(d, active),
        disabled: disabled,
        hovered: ThDates.sameDay(d, hovered),
      );
      final hint = cellHint?.call(d);
      return Semantics(
        button: true,
        enabled: !disabled,
        selected: isSelected?.call(d) ?? false,
        label: calendarDayLabel(d, s),
        hint: hint,
        onTap: disabled ? null : () => onPressed(d),
        child: MouseRegion(
          cursor: disabled ? SystemMouseCursors.basic : SystemMouseCursors.click,
          onEnter: onHover == null ? null : (_) => onHover!(d),
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            excludeFromSemantics: true,
            onTap: disabled ? null : () => onPressed(d),
            child: SizedBox(
              height: cellHeight,
              child: ExcludeSemantics(child: cellBuilder(context, info)),
            ),
          ),
        ),
      );
    }

    final rows = <Widget>[
      Row(
        children: [
          if (weekNumbers)
            SizedBox(
              width: ThSize.hit,
              height: Sp.x8,
              child: Center(
                child: ExcludeSemantics(child: Text(s.weekNumber, style: head)),
              ),
            ),
          for (var i = 0; i < 7; i++)
            Expanded(
              child: Container(
                height: Sp.x8,
                alignment: Alignment.center,
                decoration: lines ? BoxDecoration(border: Border(bottom: rule)) : null,
                child: Semantics(
                  label: s.weekdayNames[i],
                  child: ExcludeSemantics(child: Text(s.weekdayShort[i], style: head)),
                ),
              ),
            ),
        ],
      ),
      for (var w = 0; w < 6; w++)
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (weekNumbers)
              SizedBox(
                width: ThSize.hit,
                height: cellHeight,
                child: Center(
                  child: Semantics(
                    label: thFormat(s.weekValue, {
                      'week': ThDates.isoWeek(days[w * 7]),
                      'year': ThDates.isoWeekYear(days[w * 7]),
                    }),
                    child: ExcludeSemantics(child: Text('${ThDates.isoWeek(days[w * 7])}', style: head)),
                  ),
                ),
              ),
            for (var i = 0; i < 7; i++)
              Expanded(
                child: DecoratedBox(
                  position: DecorationPosition.foreground,
                  decoration: lines
                      ? BoxDecoration(
                          border: Border(bottom: w < 5 ? rule : BorderSide.none, right: i < 6 ? rule : BorderSide.none),
                        )
                      : const BoxDecoration(),
                  child: cell(days[w * 7 + i]),
                ),
              ),
          ],
        ),
    ];
    return Semantics(
      label: label,
      explicitChildNodes: true,
      container: true,
      child: MouseRegion(
        onExit: onHover == null ? null : (_) => onHover!(null),
        child: Column(mainAxisSize: MainAxisSize.min, children: rows),
      ),
    );
  }
}
