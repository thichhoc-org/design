import 'package:flutter/semantics.dart';

import 'package:flutter/widgets.dart';

import '../dates.dart';
import '../foundation/calendar_grid.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'button.dart';
import 'segmented_control.dart';

/// What a [ThCalendar] shows. React `"month" | "year"`.
enum ThCalendarView {
  /// Six weeks of days with events in the cells.
  month,

  /// Twelve month tiles with their event counts.
  year,
}

/// The soft fill of a calendar event (ink text on it); never the only cue —
/// every event has its title.
enum ThCalendarEventTone { neutral, accent, success, warning, danger }

/// One event in a [ThCalendar] cell.
@immutable
class ThCalendarEvent {
  const ThCalendarEvent({
    required this.id,
    required this.date,
    required this.title,
    this.tone = ThCalendarEventTone.accent,
  });

  final String id;

  /// The day (the time is ignored).
  final DateTime date;
  final String title;
  final ThCalendarEventTone tone;

  @override
  bool operator ==(Object other) =>
      other is ThCalendarEvent && other.id == id && other.date == date && other.title == title && other.tone == tone;

  @override
  int get hashCode => Object.hash(id, date, title, tone);
}

/// A month (or a year) of days with events in the cells — class schedules,
/// exam dates. Display, not a field: to pick a date use [ThDatePicker].
/// Spec: docs/components/calendar.md.
///
/// [month], [view] and [value] are where it starts; it follows them when
/// they change and keeps its own state in between, reporting through
/// [onMonthChanged], [onViewChanged] and [onChanged]. Narrower than the
/// `sm` breakpoint, cells show dots and the picked day's events are listed
/// under the grid. Keyboard: arrows, PageUp / PageDown (Shift: a year),
/// Home / End, Enter.
class ThCalendar extends StatefulWidget {
  const ThCalendar({
    this.events = const [],
    this.value,
    this.onChanged,
    this.month,
    this.onMonthChanged,
    this.view = ThCalendarView.month,
    this.onViewChanged,
    this.maxEvents = 3,
    this.onEventPressed,
    this.cellBuilder,
    this.isDateDisabled,
    this.min,
    this.max,
    this.label,
    super.key,
  });

  final List<ThCalendarEvent> events;

  /// The picked day.
  final DateTime? value;

  /// A day was activated (tap, Enter).
  final ValueChanged<DateTime>? onChanged;

  /// The month shown (any day in it); null = this month.
  final DateTime? month;

  /// Arrows, the today button, a year tile. Fetch that month's events here.
  final ValueChanged<DateTime>? onMonthChanged;
  final ThCalendarView view;
  final ValueChanged<ThCalendarView>? onViewChanged;

  /// Titles per cell before "+n nữa".
  final int maxEvents;

  /// Events become pressable.
  final ValueChanged<ThCalendarEvent>? onEventPressed;

  /// Extra content at the end of a day cell.
  final Widget? Function(BuildContext context, DateTime day)? cellBuilder;
  final bool Function(DateTime day)? isDateDisabled;
  final DateTime? min;
  final DateTime? max;

  /// Accessible name of the grid; null = the header title.
  final String? label;

  @override
  State<ThCalendar> createState() => _ThCalendarState();
}

class _ThCalendarState extends State<ThCalendar> {
  final _focus = FocusNode(debugLabel: 'ThCalendar');
  late DateTime _month = _monthOf(widget.month ?? widget.value ?? ThDates.today());
  late ThCalendarView _view = widget.view;
  late DateTime? _picked = widget.value == null ? null : ThDates.dateOnly(widget.value!);
  late DateTime _active = _picked ?? _defaultActive(_month);
  DateTime? _hovered;

  static DateTime _monthOf(DateTime d) => DateTime(d.year, d.month);

  static DateTime _defaultActive(DateTime month) {
    final today = ThDates.today();
    return today.year == month.year && today.month == month.month ? today : month;
  }

  @override
  void didUpdateWidget(ThCalendar old) {
    super.didUpdateWidget(old);
    if (widget.month != null && widget.month != old.month) {
      _month = _monthOf(widget.month!);
      if (!_inMonth(_active)) _active = _defaultActive(_month);
    }
    if (widget.view != old.view) _view = widget.view;
    if (widget.value != old.value) _picked = widget.value == null ? null : ThDates.dateOnly(widget.value!);
  }

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }

  bool _inMonth(DateTime d) => d.year == _month.year && d.month == _month.month;

  Map<DateTime, List<ThCalendarEvent>> get _byDay {
    final map = <DateTime, List<ThCalendarEvent>>{};
    for (final e in widget.events) {
      (map[ThDates.dateOnly(e.date)] ??= []).add(e);
    }
    return map;
  }

  bool _disabled(DateTime d) {
    final min = widget.min;
    final max = widget.max;
    return (min != null && d.isBefore(ThDates.dateOnly(min))) ||
        (max != null && d.isAfter(ThDates.dateOnly(max))) ||
        (widget.isDateDisabled?.call(d) ?? false);
  }

  void _showMonth(DateTime month) {
    final m = _monthOf(month);
    if (m == _month) return;
    setState(() => _month = m);
    widget.onMonthChanged?.call(m);
  }

  void _setView(ThCalendarView v) {
    if (v == _view) return;
    setState(() => _view = v);
    widget.onViewChanged?.call(v);
  }

  void _pick(DateTime d) {
    if (_disabled(d)) return;
    setState(() {
      _picked = d;
      _active = d;
    });
    if (!_inMonth(d)) _showMonth(d);
    widget.onChanged?.call(d);
  }

  void _step(int pages) {
    final next = _view == ThCalendarView.month
        ? ThDates.addMonths(_month, pages)
        : ThDates.addMonths(_month, pages * 12);
    _active = _view == ThCalendarView.month ? ThDates.addMonths(_active, pages) : _active;
    _showMonth(next);
  }

  void _today() {
    final t = ThDates.today();
    setState(() => _active = t);
    _setView(ThCalendarView.month);
    _showMonth(t);
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (isActivateKey(event)) {
      _pick(_active);
      return KeyEventResult.handled;
    }
    final next = calendarDayMove(event, _active);
    if (next == null) return KeyEventResult.ignored;
    setState(() => _active = next);
    if (!_inMonth(next)) _showMonth(next);
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final s = th.strings;
    return LayoutBuilder(
      builder: (context, constraints) {
        final narrow = constraints.maxWidth < ThBreakpoint.sm;
        final month = _view == ThCalendarView.month;
        final title = month ? calendarMonthTitle(_month, s) : '${_month.year}';
        final header = Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          spacing: Sp.x3,
          runSpacing: Sp.x2,
          children: [
            CalendarHeader(
              large: true,
              title: title,
              previousLabel: month ? s.previousMonth : s.previousYear,
              nextLabel: month ? s.nextMonth : s.nextYear,
              onPrevious: () => _step(-1),
              onNext: () => _step(1),
            ),
            Row(
              mainAxisSize: MainAxisSize.min,
              spacing: Sp.x2,
              children: [
                ThButton(label: s.today, variant: ThButtonVariant.secondary, size: ThButtonSize.sm, onPressed: _today),
                ThSegmentedControl<ThCalendarView>(
                  size: ThSegmentedControlSize.sm,
                  label: widget.label ?? title,
                  options: [
                    ThSegmentedOption(value: ThCalendarView.month, label: s.monthView),
                    ThSegmentedOption(value: ThCalendarView.year, label: s.yearView),
                  ],
                  value: _view,
                  onChanged: _setView,
                ),
              ],
            ),
          ],
        );
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          spacing: Sp.x3,
          children: [header, if (month) ..._monthView(context, narrow, title) else _yearView(context, narrow)],
        );
      },
    );
  }

  List<Widget> _monthView(BuildContext context, bool narrow, String title) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final byDay = _byDay;
    final focusShown = _focus.hasFocus && keyboardHighlight;
    final grid = Focus(
      focusNode: _focus,
      onKeyEvent: _key,
      onFocusChange: (_) => setState(() {}),
      child: Container(
        decoration: BoxDecoration(
          color: c.paperCard,
          borderRadius: BorderRadius.circular(ThRadius.lg),
          border: Border.all(color: c.rule, width: Th.border),
        ),
        clipBehavior: Clip.antiAlias,
        child: CalendarDayGrid(
          month: _month,
          active: _active,
          label: widget.label ?? title,
          lines: true,
          cellHeight: narrow ? ThSize.hit + Sp.x2 : ThSize.hit * 2.5,
          isDisabled: _disabled,
          isSelected: (d) => ThDates.sameDay(d, _picked),
          hovered: _hovered,
          onHover: (d) => setState(() => _hovered = d),
          cellHint: (d) {
            final list = byDay[d];
            if (list == null || list.isEmpty) return null;
            return '${thFormat(s.eventCount, {'count': list.length})}: ${list.map((e) => e.title).join(', ')}';
          },
          onPressed: (d) {
            _focus.requestFocus();
            _pick(d);
          },
          cellBuilder: (context, day) => _Cell(
            day: day,
            events: byDay[day.date] ?? const [],
            picked: ThDates.sameDay(day.date, _picked),
            ring: focusShown && day.active,
            dots: narrow,
            maxEvents: widget.maxEvents,
            onEventPressed: widget.onEventPressed,
            extra: widget.cellBuilder?.call(context, day.date),
          ),
        ),
      ),
    );
    if (!narrow) return [grid];
    final picked = _picked;
    final list = picked == null ? const <ThCalendarEvent>[] : (byDay[picked] ?? const []);
    return [
      grid,
      if (picked != null)
        Semantics(
          container: true,
          explicitChildNodes: true,
          label: calendarDayLabel(picked, s),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              ExcludeSemantics(
                child: Text(
                  '${calendarDayLabel(picked, s)} · ${thFormat(s.eventCount, {'count': list.length})}',
                  style: th.text.label.copyWith(color: c.ink),
                ),
              ),
              for (final e in list) _EventRow(event: e, onPressed: widget.onEventPressed),
            ],
          ),
        ),
    ];
  }

  Widget _yearView(BuildContext context, bool narrow) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final counts = List.filled(12, 0);
    for (final e in widget.events) {
      if (e.date.year == _month.year) counts[e.date.month - 1]++;
    }
    final today = ThDates.today();
    final columns = narrow ? 2 : 3;
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: widget.label ?? '${_month.year}',
      child: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x2,
        children: [
          for (var r = 0; r < 12 ~/ columns; r++)
            Row(
              spacing: Sp.x2,
              children: [
                for (var i = r * columns; i < (r + 1) * columns; i++)
                  Expanded(
                    child: Pressable(
                      onPressed: () {
                        setState(() => _active = _defaultActive(DateTime(_month.year, i + 1)));
                        _showMonth(DateTime(_month.year, i + 1));
                        _setView(ThCalendarView.month);
                      },
                      semantics: SemanticsProperties(
                        button: true,
                        label: s.monthNames[i],
                        value: thFormat(s.eventCount, {'count': counts[i]}),
                      ),
                      builder: (context, st) {
                        final current = today.year == _month.year && today.month == i + 1;
                        return FocusRing(
                          visible: st.focused,
                          radius: ThRadius.md,
                          child: Container(
                            constraints: const BoxConstraints(minHeight: ThSize.hit * 1.5),
                            padding: const EdgeInsets.all(Sp.x3),
                            decoration: BoxDecoration(
                              color: st.hovered || st.pressed ? c.paperShade : c.paperCard,
                              borderRadius: BorderRadius.circular(ThRadius.md),
                              border: Border.all(color: current ? c.accent : c.rule, width: Th.border),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisSize: MainAxisSize.min,
                              spacing: Sp.x1,
                              children: [
                                Text(s.monthNames[i], style: th.text.label.copyWith(color: current ? c.accent : c.ink)),
                                Text(
                                  thFormat(s.eventCount, {'count': counts[i]}),
                                  style: th.text.small.copyWith(color: c.inkFaint),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  ),
              ],
            ),
        ],
      ),
    );
  }
}

Color _soft(ThColors c, ThCalendarEventTone t) => switch (t) {
  ThCalendarEventTone.neutral => c.paperShade,
  ThCalendarEventTone.accent => c.accentSoft,
  ThCalendarEventTone.success => c.successSoft,
  ThCalendarEventTone.warning => c.warningSoft,
  ThCalendarEventTone.danger => c.dangerSoft,
};

Color _solid(ThColors c, ThCalendarEventTone t) => switch (t) {
  ThCalendarEventTone.neutral => c.inkFaint,
  ThCalendarEventTone.accent => c.accent,
  ThCalendarEventTone.success => c.success,
  ThCalendarEventTone.warning => c.warning,
  ThCalendarEventTone.danger => c.danger,
};

/// Diameter of an event dot (phones).
const double _dot = Sp.x1 + Sp.x1 / 2;

class _Cell extends StatelessWidget {
  const _Cell({
    required this.day,
    required this.events,
    required this.picked,
    required this.ring,
    required this.dots,
    required this.maxEvents,
    required this.onEventPressed,
    required this.extra,
  });

  final CalendarDay day;
  final List<ThCalendarEvent> events;
  final bool picked;
  final bool ring;
  final bool dots;
  final int maxEvents;
  final ValueChanged<ThCalendarEvent>? onEventPressed;
  final Widget? extra;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final number = Container(
      width: Sp.x6 + Sp.x1,
      height: Sp.x6 + Sp.x1,
      alignment: Alignment.center,
      decoration: day.today ? BoxDecoration(color: c.accent, shape: BoxShape.circle) : null,
      child: Text(
        '${day.date.day}',
        style: th.text.small.copyWith(
          color: day.today ? c.onAccent : (day.inMonth ? c.ink : c.inkFaint),
          fontWeight: day.today || picked ? FontWeight.w600 : FontWeight.w400,
          decoration: day.disabled ? TextDecoration.lineThrough : null,
        ),
      ),
    );
    final shown = events.length > maxEvents ? maxEvents - 1 : events.length;
    final content = dots
        ? Column(
            mainAxisSize: MainAxisSize.min,
            spacing: Sp.x1,
            children: [
              number,
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                spacing: Sp.x1 / 2,
                children: [
                  for (final e in events.take(3))
                    Container(
                      width: _dot,
                      height: _dot,
                      decoration: BoxDecoration(color: _solid(c, e.tone), shape: BoxShape.circle),
                    ),
                ],
              ),
            ],
          )
        : Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            spacing: Sp.x1 / 2,
            children: [
              Align(alignment: AlignmentDirectional.centerStart, child: number),
              for (final e in events.take(shown)) _Pill(event: e, onPressed: onEventPressed),
              if (shown < events.length)
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: Sp.x1),
                  child: Text(
                    thFormat(s.moreEvents, {'count': events.length - shown}),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: th.text.caption.copyWith(color: c.inkSoft),
                  ),
                ),
              ?extra,
            ],
          );
    return Opacity(
      opacity: day.disabled ? Th.disabledOpacity : 1,
      child: FocusRing(
        visible: ring,
        radius: 0,
        inside: true,
        child: Container(
          color: picked ? c.accentSoft : (day.hovered && !day.disabled ? c.paperShade : null),
          padding: const EdgeInsets.all(Sp.x1),
          child: ClipRect(
            child: OverflowBox(alignment: Alignment.topCenter, maxHeight: double.infinity, child: content),
          ),
        ),
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.event, required this.onPressed});

  final ThCalendarEvent event;
  final ValueChanged<ThCalendarEvent>? onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final pill = Container(
      padding: const EdgeInsets.symmetric(horizontal: Sp.x1, vertical: Sp.x1 / 2),
      decoration: BoxDecoration(color: _soft(c, event.tone), borderRadius: BorderRadius.circular(ThRadius.sm / 2)),
      child: Text(
        event.title,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: th.text.caption.copyWith(color: c.ink),
      ),
    );
    final onPressed = this.onPressed;
    if (onPressed == null) return pill;
    return MouseRegion(
      cursor: SystemMouseCursors.click,
      child: GestureDetector(onTap: () => onPressed(event), child: pill),
    );
  }
}

class _EventRow extends StatelessWidget {
  const _EventRow({required this.event, required this.onPressed});

  final ThCalendarEvent event;
  final ValueChanged<ThCalendarEvent>? onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final onPressed = this.onPressed;
    Widget row(bool shaded) => Container(
      constraints: const BoxConstraints(minHeight: ThSize.hit),
      padding: const EdgeInsets.symmetric(horizontal: Sp.x2),
      decoration: BoxDecoration(color: shaded ? c.paperShade : null, borderRadius: BorderRadius.circular(ThRadius.sm)),
      child: Row(
        spacing: Sp.x2,
        children: [
          Container(
            width: Sp.x2,
            height: Sp.x2,
            decoration: BoxDecoration(color: _solid(c, event.tone), shape: BoxShape.circle),
          ),
          Expanded(
            child: Text(event.title, style: th.text.body.copyWith(color: c.ink)),
          ),
        ],
      ),
    );
    if (onPressed == null) {
      return Semantics(
        label: event.title,
        child: ExcludeSemantics(child: row(false)),
      );
    }
    return Pressable(
      onPressed: () => onPressed(event),
      label: event.title,
      builder: (context, s) => FocusRing(visible: s.focused, radius: ThRadius.sm, child: row(s.hovered || s.pressed)),
    );
  }
}
