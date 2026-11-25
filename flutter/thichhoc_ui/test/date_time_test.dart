import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// Data entry II (#36): the date helpers, ThDatePicker, ThDateRangePicker,
/// ThTimePicker, ThTimeRangePicker and ThCalendar (#34, built on the same
/// calendar grid).
void main() {
  // Goldens and tests stay away from today's month, so the "today" ring
  // never moves a golden.
  final nov = DateTime(2025, 11, 26);

  Widget top(Widget child) => Align(
    alignment: Alignment.topLeft,
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: SizedBox(width: 320, child: child),
    ),
  );

  group('ThDates (same table as the web date-utils)', () {
    test('format by type', () {
      final d = DateTime(2026, 11, 26);
      expect(ThDates.format(d), '26/11/2026');
      expect(ThDates.format(d, type: ThDatePickerType.week), 'Tuần 48, 2026');
      expect(ThDates.format(d, type: ThDatePickerType.month), '11/2026');
      expect(ThDates.format(d, type: ThDatePickerType.quarter), 'Quý 4/2026');
      expect(ThDates.format(d, type: ThDatePickerType.year), '2026');
      expect(ThDates.format(d, type: ThDatePickerType.week, strings: ThStrings.en), 'Week 48, 2026');
      expect(ThDates.format(DateTime(2027), type: ThDatePickerType.week), 'Tuần 53, 2026');
    });

    test('parse accepts d/m/yyyy forms and rejects impossible dates', () {
      expect(ThDates.parse('26/11/2026'), DateTime(2026, 11, 26));
      expect(ThDates.parse('5/1/2026'), DateTime(2026, 1, 5));
      expect(ThDates.parse(' 05-01-2026 '), DateTime(2026, 1, 5));
      expect(ThDates.parse('05.01.2026'), DateTime(2026, 1, 5));
      expect(ThDates.parse('05 01 2026'), DateTime(2026, 1, 5));
      expect(ThDates.parse('05012026'), DateTime(2026, 1, 5));
      expect(ThDates.parse('29/02/2028'), DateTime(2028, 2, 29));
      for (final bad in ['31/02/2026', '29/02/2026', '1/13/2026', '0/1/2026', '5/1/26', '2026-01-05', '', 'abc']) {
        expect(ThDates.parse(bad), isNull, reason: bad);
      }
    });

    test('parseTime', () {
      const cases = {
        '7:30': '07:30',
        '07:30': '07:30',
        '0730': '07:30',
        '7h30': '07:30',
        '7g30': '07:30',
        '7': '07:00',
        '23:59': '23:59',
        '0:05': '00:05',
      };
      cases.forEach((input, out) => expect(ThDates.parseTime(input), out, reason: input));
      for (final bad in ['24:00', '7:60', '7:5', 'abc', '', '12345']) {
        expect(ThDates.parseTime(bad), isNull, reason: bad);
      }
    });

    test('ISO weeks and unit starts (weeks start on Monday)', () {
      expect(ThDates.isoWeek(DateTime(2026)), 1);
      expect(ThDates.isoWeek(DateTime(2027)), 53);
      expect(ThDates.isoWeekYear(DateTime(2027)), 2026);
      expect(ThDates.isoWeek(DateTime(2026, 11, 26)), 48);
      expect(ThDates.startOf(DateTime(2026, 11, 26), ThDatePickerType.week), DateTime(2026, 11, 23));
      expect(ThDates.startOf(DateTime(2026, 11, 29), ThDatePickerType.week), DateTime(2026, 11, 23));
      expect(ThDates.startOf(DateTime(2026, 11, 26), ThDatePickerType.quarter), DateTime(2026, 10));
      expect(ThDates.addMonths(DateTime(2026, 1, 31), 1), DateTime(2026, 2, 28));
    });
  });

  group('ThDatePicker', () {
    Widget picker({
      DateTime? value,
      ThDatePickerType type = ThDatePickerType.date,
      ValueChanged<DateTime?>? onChanged,
      List<ThDatePreset>? presets,
    }) => harness(
      top(
        ThDatePicker(
          label: 'Ngày thi',
          value: value,
          type: type,
          presets: presets,
          onChanged: onChanged ?? (_) {},
        ),
      ),
    );

    testWidgets('the calendar button opens the month of the value; a tap picks a day', (tester) async {
      DateTime? picked;
      await tester.pumpWidget(picker(value: nov, onChanged: (v) => picked = v));
      await tester.tap(find.bySemanticsLabel('Mở lịch'));
      await tester.pumpAndSettle();
      expect(find.text('Tháng 11, 2025'), findsOneWidget);
      await tester.tap(find.text('15'));
      await tester.pumpAndSettle();
      expect(picked, DateTime(2025, 11, 15));
      expect(find.text('Tháng 11, 2025'), findsNothing, reason: 'a pick closes the popup');
    });

    testWidgets('typing commits a valid date and flags a wrong one', (tester) async {
      DateTime? picked;
      var calls = 0;
      await tester.pumpWidget(
        picker(
          onChanged: (v) {
            calls++;
            picked = v;
          },
        ),
      );
      await tester.enterText(find.byType(EditableText), '5/1/2026');
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pump();
      expect(picked, DateTime(2026, 1, 5));
      expect(find.text('05/01/2026'), findsOneWidget);

      await tester.enterText(find.byType(EditableText), '31/02/2026');
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pump();
      expect(calls, 1);
      expect(find.text('Ngày chưa đúng, nhập theo dd/mm/yyyy'), findsOneWidget);
    });

    testWidgets('keyboard: arrows move, PageDown turns the month, Enter picks', (tester) async {
      DateTime? picked;
      await tester.pumpWidget(picker(value: nov, onChanged: (v) => picked = v));
      await tester.tap(find.bySemanticsLabel('Mở lịch'));
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.pageDown);
      await tester.pump();
      // 26/11 → 27/11 → 4/12 (the page follows) → 4/1/2026.
      expect(find.text('Tháng 1, 2026'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      // Home: the Monday of 4/1/2026's week.
      expect(picked, DateTime(2025, 12, 29));
    });

    testWidgets('Esc closes the popup', (tester) async {
      await tester.pumpWidget(picker(value: nov));
      await tester.tap(find.bySemanticsLabel('Mở lịch'));
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Tháng 11, 2025'), findsNothing);
    });

    testWidgets('week, month, quarter and year values are the first day of their unit', (tester) async {
      DateTime? picked;
      Future<void> pick(ThDatePickerType type, String cell) async {
        await tester.pumpWidget(picker(value: nov, type: type, onChanged: (v) => picked = v));
        await tester.tap(find.byType(ThDatePicker));
        await tester.pumpAndSettle();
        await tester.tap(find.text(cell).last);
        await tester.pumpAndSettle();
      }

      await pick(ThDatePickerType.week, '19');
      expect(picked, DateTime(2025, 11, 17));
      expect(find.text('Tuần 47, 2025'), findsNothing, reason: 'the parent did not update the value');
      await pick(ThDatePickerType.month, 'Th3');
      expect(picked, DateTime(2025, 3));
      await pick(ThDatePickerType.quarter, 'Quý 2/2025');
      expect(picked, DateTime(2025, 4));
      await pick(ThDatePickerType.year, '2020');
      expect(picked, DateTime(2020));
    });

    testWidgets('the title steps up to months, and a month back down to its days', (tester) async {
      await tester.pumpWidget(picker(value: nov));
      await tester.tap(find.bySemanticsLabel('Mở lịch'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Tháng 11, 2025'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Th2'));
      await tester.pumpAndSettle();
      expect(find.text('Tháng 2, 2025'), findsOneWidget);
    });

    testWidgets('a single picker shows only single-day presets', (tester) async {
      DateTime? picked;
      await tester.pumpWidget(
        picker(
          value: nov,
          presets: const [ThDatePreset.today, ThDatePreset.last7Days],
          onChanged: (v) => picked = v,
        ),
      );
      await tester.tap(find.bySemanticsLabel('Mở lịch'));
      await tester.pumpAndSettle();
      expect(find.text('7 ngày qua'), findsNothing);
      await tester.tap(find.text('Hôm nay'));
      await tester.pumpAndSettle();
      expect(picked, ThDates.today());
    });

    testWidgets('min and max disable days and stop the arrows', (tester) async {
      DateTime? picked;
      await tester.pumpWidget(
        harness(
          top(
            ThDatePicker(
              label: 'Ngày thi',
              value: nov,
              min: DateTime(2025, 11, 10),
              max: DateTime(2025, 11, 28),
              onChanged: (v) => picked = v,
            ),
          ),
        ),
      );
      await tester.tap(find.bySemanticsLabel('Mở lịch'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('5').first);
      await tester.pump();
      expect(picked, isNull);
      final prev = tester.widget<ThIconButton>(find.widgetWithIcon(ThIconButton, ThIcons.back));
      expect(prev.onPressed, isNull);
    });
  });

  group('ThDateRangePicker', () {
    testWidgets('two taps make a range, earlier end first', (tester) async {
      ThDateRange? range;
      await tester.pumpWidget(
        harness(
          top(
            ThDateRangePicker(
              label: 'Khoảng thời gian',
              value: ThDateRange(nov, nov),
              onChanged: (r) => range = r,
            ),
          ),
        ),
      );
      await tester.tap(find.byType(ThDateRangePicker));
      await tester.pumpAndSettle();
      await tester.tap(find.text('20'));
      await tester.pump();
      expect(range, isNull, reason: 'one end is not a range yet');
      await tester.tap(find.text('10'));
      await tester.pumpAndSettle();
      expect(range, ThDateRange(DateTime(2025, 11, 10), DateTime(2025, 11, 20)));
    });

    testWidgets('a preset picks its range', (tester) async {
      ThDateRange? range;
      await tester.pumpWidget(
        harness(
          top(
            ThDateRangePicker(
              label: 'Khoảng thời gian',
              value: const ThDateRange(null, null),
              presets: const [ThDatePreset.today, ThDatePreset.last7Days],
              onChanged: (r) => range = r,
            ),
          ),
        ),
      );
      await tester.tap(find.byType(ThDateRangePicker));
      await tester.pumpAndSettle();
      await tester.tap(find.text('7 ngày qua'));
      await tester.pumpAndSettle();
      final t = ThDates.today();
      expect(range, ThDateRange(ThDates.addDays(t, -6), t));
    });

    testWidgets('shows both ends and clears', (tester) async {
      ThDateRange? range;
      await tester.pumpWidget(
        harness(
          top(
            ThDateRangePicker(
              label: 'Khoảng thời gian',
              value: ThDateRange(DateTime(2025, 11, 1), nov),
              onChanged: (r) => range = r,
            ),
          ),
        ),
      );
      expect(find.text('01/11/2025 – 26/11/2025'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Xoá nội dung'));
      expect(range, const ThDateRange(null, null));
    });
  });

  group('ThTimePicker', () {
    testWidgets('typing commits a time; a wrong one shows the error', (tester) async {
      String? value;
      await tester.pumpWidget(
        harness(top(ThTimePicker(label: 'Giờ vào lớp', value: null, onChanged: (v) => value = v))),
      );
      await tester.enterText(find.byType(EditableText), '7h30');
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pump();
      expect(value, '07:30');
      await tester.enterText(find.byType(EditableText), '25:00');
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pump();
      expect(find.text('Giờ chưa đúng, nhập theo hh:mm'), findsOneWidget);
    });

    testWidgets('the list offers slots every step between min and max', (tester) async {
      String? value;
      await tester.pumpWidget(
        harness(
          top(
            ThTimePicker(
              label: 'Giờ vào lớp',
              value: '08:00',
              min: '07:00',
              max: '09:00',
              step: 30,
              onChanged: (v) => value = v,
            ),
          ),
        ),
      );
      await tester.tap(find.bySemanticsLabel('Chọn giờ'));
      await tester.pumpAndSettle();
      expect(find.text('07:00'), findsOneWidget);
      expect(find.text('09:00'), findsOneWidget);
      expect(find.text('06:30'), findsNothing);
      await tester.tap(find.text('08:30'));
      await tester.pumpAndSettle();
      expect(value, '08:30');
    });

    testWidgets('keyboard: ↓ opens, ↓ moves, Enter picks', (tester) async {
      String? value;
      await tester.pumpWidget(
        harness(top(ThTimePicker(label: 'Giờ', value: '10:00', step: 60, onChanged: (v) => value = v))),
      );
      await tester.tap(find.byType(EditableText));
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(value, '11:00');
    });

    testWidgets('a range whose end is before its start shows the error', (tester) async {
      await tester.pumpWidget(
        harness(
          top(ThTimeRangePicker(label: 'Ca học', value: const ThTimeRange('09:00', '08:00'), onChanged: (_) {})),
        ),
      );
      expect(find.text('Giờ chưa đúng, nhập theo hh:mm'), findsOneWidget);
    });

    testWidgets('the end list starts after the start', (tester) async {
      await tester.pumpWidget(
        harness(
          top(ThTimeRangePicker(label: 'Ca học', value: const ThTimeRange('09:00', null), step: 60, onChanged: (_) {})),
        ),
      );
      await tester.tap(find.bySemanticsLabel('Chọn giờ').last);
      await tester.pumpAndSettle();
      expect(find.text('09:00'), findsOneWidget, reason: 'only the start field shows 09:00');
      expect(find.text('10:00'), findsOneWidget);
    });
  });

  group('ThCalendar', () {
    final events = [
      ThCalendarEvent(id: '1', date: DateTime(2025, 11, 3), title: 'Toán'),
      ThCalendarEvent(id: '2', date: DateTime(2025, 11, 3), title: 'Ngữ văn', tone: ThCalendarEventTone.success),
      ThCalendarEvent(id: '3', date: DateTime(2025, 11, 3), title: 'Tiếng Anh', tone: ThCalendarEventTone.warning),
      ThCalendarEvent(id: '4', date: DateTime(2025, 11, 3), title: 'Họp phụ huynh', tone: ThCalendarEventTone.danger),
      ThCalendarEvent(id: '5', date: DateTime(2025, 11, 12), title: 'Kiểm tra 15 phút'),
      ThCalendarEvent(id: '6', date: DateTime(2025, 3, 8), title: 'Ngày hội'),
    ];

    Widget calendar({double width = 760, ValueChanged<DateTime>? onChanged, ValueChanged<DateTime>? onMonth}) =>
        harness(
          Align(
            alignment: Alignment.topLeft,
            child: SizedBox(
              width: width,
              child: SingleChildScrollView(
                child: ThCalendar(
                  events: events,
                  month: nov,
                  onChanged: onChanged,
                  onMonthChanged: onMonth,
                ),
              ),
            ),
          ),
          media: MediaQueryData(size: Size(width, 1200)),
        );

    testWidgets('cells show event titles and "+n nữa" beyond maxEvents', (tester) async {
      tester.view.physicalSize = const Size(800, 1200);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(calendar());
      expect(find.text('Tháng 11, 2025'), findsOneWidget);
      expect(find.text('Toán'), findsOneWidget);
      expect(find.text('Ngữ văn'), findsOneWidget);
      expect(find.text('+2 nữa'), findsOneWidget);
      expect(find.text('Kiểm tra 15 phút'), findsOneWidget);
    });

    testWidgets('a day tap reports it; arrows turn the month', (tester) async {
      tester.view.physicalSize = const Size(800, 1200);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      DateTime? picked;
      DateTime? month;
      await tester.pumpWidget(calendar(onChanged: (d) => picked = d, onMonth: (m) => month = m));
      await tester.tap(find.text('20'));
      expect(picked, DateTime(2025, 11, 20));
      await tester.tap(find.bySemanticsLabel('Tháng sau'));
      await tester.pump();
      expect(month, DateTime(2025, 12));
      expect(find.text('Tháng 12, 2025'), findsOneWidget);
    });

    testWidgets('on a phone cells show dots and the picked day lists its events', (tester) async {
      tester.view.physicalSize = const Size(360, 1200);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(calendar(width: 360));
      expect(find.text('Toán'), findsNothing);
      await tester.tap(find.text('3').first);
      await tester.pump();
      expect(find.text('Toán'), findsOneWidget);
      expect(find.text('Họp phụ huynh'), findsOneWidget);
    });

    testWidgets('year view: a month tile opens that month', (tester) async {
      tester.view.physicalSize = const Size(800, 1200);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      DateTime? month;
      await tester.pumpWidget(calendar(onMonth: (m) => month = m));
      await tester.tap(find.text('Năm'));
      await tester.pump();
      expect(find.text('2025'), findsOneWidget);
      expect(find.text('Tháng 3'), findsOneWidget);
      await tester.tap(find.text('Tháng 3'));
      await tester.pump();
      expect(month, DateTime(2025, 3));
      expect(find.text('Tháng 3, 2025'), findsOneWidget);
      expect(find.text('Ngày hội'), findsOneWidget);
    });
  });

  // ---- Goldens ----

  goldenTest(
    'date_picker',
    () => Samples(gap: 16, stretch: true, [
      ThDatePicker(label: 'Ngày sinh', value: DateTime(2012, 9, 5), onChanged: (_) {}),
      ThDatePicker(
        label: 'Tuần học',
        type: ThDatePickerType.week,
        value: DateTime(2025, 11, 17),
        onChanged: (_) {},
      ),
      ThDatePicker(
        label: 'Học kỳ',
        type: ThDatePickerType.quarter,
        value: null,
        placeholder: 'Chọn quý',
        error: 'Chọn một quý',
        onChanged: (_) {},
      ),
      ThDatePicker(label: 'Ngày khai giảng', value: DateTime(2025, 9, 5), onChanged: null),
      ThDatePicker(label: 'Ngày thi', value: nov, native: false, onChanged: (_) {}),
    ]),
    height: 900,
    wholeScreen: true,
    setup: (tester) async {
      await tester.tap(find.bySemanticsLabel('Mở lịch').last);
      await tester.pumpAndSettle();
    },
  );

  goldenTest(
    'date_picker_week',
    () => ThDatePicker(
      label: 'Tuần học',
      type: ThDatePickerType.week,
      value: DateTime(2025, 11, 17),
      native: false,
      onChanged: (_) {},
    ),
    width: 420,
    height: 520,
    wholeScreen: true,
    setup: (tester) async {
      await tester.tap(find.byType(ThDatePicker));
      await tester.pumpAndSettle();
    },
  );

  goldenTest(
    'date_range_picker',
    () => ThDateRangePicker(
      label: 'Khoảng thời gian',
      value: ThDateRange(DateTime(2025, 11, 10), DateTime(2025, 11, 20)),
      presets: const [ThDatePreset.today, ThDatePreset.last7Days, ThDatePreset.last30Days, ThDatePreset.thisMonth],
      native: false,
      onChanged: (_) {},
    ),
    width: 540,
    height: 520,
    wholeScreen: true,
    setup: (tester) async {
      await tester.tap(find.byType(ThDateRangePicker));
      await tester.pumpAndSettle();
    },
  );

  goldenTest(
    'time_picker',
    () => Samples(gap: 16, stretch: true, [
      ThTimeRangePicker(label: 'Ca học', value: const ThTimeRange('09:00', '08:00'), onChanged: (_) {}),
      const ThTimePicker(label: 'Giờ tan học', value: null, onChanged: null),
      ThTimePicker(label: 'Giờ vào lớp', value: '07:30', min: '06:00', max: '18:00', onChanged: (_) {}),
    ]),
    height: 640,
    wholeScreen: true,
    setup: (tester) async {
      await tester.tap(find.bySemanticsLabel('Chọn giờ').last);
      await tester.pumpAndSettle();
    },
  );

  final events = [
    ThCalendarEvent(id: '1', date: DateTime(2025, 11, 3), title: 'Toán'),
    ThCalendarEvent(id: '2', date: DateTime(2025, 11, 3), title: 'Ngữ văn', tone: ThCalendarEventTone.success),
    ThCalendarEvent(id: '3', date: DateTime(2025, 11, 3), title: 'Tiếng Anh', tone: ThCalendarEventTone.warning),
    ThCalendarEvent(id: '4', date: DateTime(2025, 11, 3), title: 'Họp phụ huynh', tone: ThCalendarEventTone.danger),
    ThCalendarEvent(id: '5', date: DateTime(2025, 11, 12), title: 'Kiểm tra 15 phút', tone: ThCalendarEventTone.neutral),
    ThCalendarEvent(id: '6', date: DateTime(2025, 11, 20), title: 'Ngày Nhà giáo'),
    ThCalendarEvent(id: '7', date: DateTime(2025, 3, 8), title: 'Ngày hội'),
  ];

  goldenTest(
    'calendar',
    () => ThCalendar(events: events, month: nov, value: DateTime(2025, 11, 12)),
    width: 760,
    height: 900,
  );

  goldenTest(
    'calendar_phone',
    () => ThCalendar(events: events, month: nov, value: DateTime(2025, 11, 3)),
    height: 900,
  );

  goldenTest(
    'calendar_year',
    () => ThCalendar(events: events, month: nov, view: ThCalendarView.year),
    width: 760,
    height: 600,
  );
}
