import 'package:flutter/foundation.dart';

import 'strings.dart';

/// What a date picker picks; its value is the first day of that unit.
/// React `DatePickerType`.
enum ThDatePickerType {
  /// One day: `26/11/2026`.
  date,

  /// A Monday-first ISO week (its Monday): "Tuần 48, 2026".
  week,

  /// A month (its 1st): `11/2026`.
  month,

  /// A quarter (the 1st of its first month): "Quý 4/2026".
  quarter,

  /// A year (1 January): `2026`.
  year,
}

/// A range of dates; either end may still be open (null). React
/// `DateRange` (`[start, end]`).
@immutable
class ThDateRange {
  const ThDateRange(this.start, this.end);

  final DateTime? start;
  final DateTime? end;

  /// Neither end is set.
  bool get isEmpty => start == null && end == null;

  @override
  bool operator ==(Object other) => other is ThDateRange && other.start == start && other.end == end;

  @override
  int get hashCode => Object.hash(start, end);

  @override
  String toString() => 'ThDateRange($start, $end)';
}

/// A range of times of day (`"HH:mm"`); either end may be open. React
/// `TimeRange` (`[start, end]`).
@immutable
class ThTimeRange {
  const ThTimeRange(this.start, this.end);

  final String? start;
  final String? end;

  @override
  bool operator ==(Object other) => other is ThTimeRange && other.start == start && other.end == end;

  @override
  int get hashCode => Object.hash(start, end);

  @override
  String toString() => 'ThTimeRange($start, $end)';
}

/// Date and time helpers shared by the pickers and [ThCalendar]: local
/// dates at 00:00, weeks starting on Monday, ISO week numbers, the
/// `dd/mm/yyyy` format. React: `formatDate`, `parseDate`, `isoWeek`,
/// `parseTime` (date-utils.ts), with the same test table.
abstract final class ThDates {
  /// [d] at 00:00 local time.
  static DateTime dateOnly(DateTime d) => DateTime(d.year, d.month, d.day);

  /// Today at 00:00.
  static DateTime today() => dateOnly(DateTime.now());

  /// [d] moved by [days] calendar days (safe across daylight-saving changes).
  static DateTime addDays(DateTime d, int days) => DateTime(d.year, d.month, d.day + days);

  /// [d] moved by [months], the day clamped to the target month's length.
  static DateTime addMonths(DateTime d, int months) {
    final first = DateTime(d.year, d.month + months);
    final day = d.day.clamp(1, daysInMonth(first.year, first.month));
    return DateTime(first.year, first.month, day);
  }

  /// Number of days in [month] of [year].
  static int daysInMonth(int year, int month) => DateTime(year, month + 1, 0).day;

  /// Same calendar day.
  static bool sameDay(DateTime? a, DateTime? b) =>
      a != null && b != null && a.year == b.year && a.month == b.month && a.day == b.day;

  /// The Monday of [d]'s week.
  static DateTime startOfWeek(DateTime d) => DateTime(d.year, d.month, d.day - (d.weekday - 1));

  /// The first day of the [type] unit holding [d]: the day, its Monday, the
  /// 1st of its month, of its quarter, 1 January.
  static DateTime startOf(DateTime d, ThDatePickerType type) => switch (type) {
    ThDatePickerType.date => dateOnly(d),
    ThDatePickerType.week => startOfWeek(d),
    ThDatePickerType.month => DateTime(d.year, d.month),
    ThDatePickerType.quarter => DateTime(d.year, (d.month - 1) ~/ 3 * 3 + 1),
    ThDatePickerType.year => DateTime(d.year),
  };

  /// The last day of the [type] unit holding [d].
  static DateTime endOf(DateTime d, ThDatePickerType type) => switch (type) {
    ThDatePickerType.date => dateOnly(d),
    ThDatePickerType.week => addDays(startOfWeek(d), 6),
    ThDatePickerType.month => DateTime(d.year, d.month + 1, 0),
    ThDatePickerType.quarter => DateTime(d.year, (d.month - 1) ~/ 3 * 3 + 4, 0),
    ThDatePickerType.year => DateTime(d.year, 12, 31),
  };

  /// The Thursday of [d]'s ISO week: its year is the week's year.
  static DateTime _thursday(DateTime d) {
    final utc = DateTime.utc(d.year, d.month, d.day);
    return utc.add(Duration(days: DateTime.thursday - utc.weekday));
  }

  /// ISO 8601 week number (1–53): weeks start on Monday, week 1 holds the
  /// year's first Thursday.
  static int isoWeek(DateTime d) {
    final thu = _thursday(d);
    final jan1 = DateTime.utc(thu.year);
    return thu.difference(jan1).inDays ~/ 7 + 1;
  }

  /// The year [isoWeek] counts in (1 January 2027 is in week 53 of 2026).
  static int isoWeekYear(DateTime d) => _thursday(d).year;

  static String _two(int n) => n.toString().padLeft(2, '0');

  /// [d] as the picker of [type] shows it: `26/11/2026`, "Tuần 48, 2026",
  /// `11/2026`, "Quý 4/2026", `2026`.
  static String format(DateTime d, {ThDatePickerType type = ThDatePickerType.date, ThStrings strings = ThStrings.vi}) =>
      switch (type) {
        ThDatePickerType.date => '${_two(d.day)}/${_two(d.month)}/${d.year}',
        ThDatePickerType.week => thFormat(strings.weekValue, {'week': isoWeek(d), 'year': isoWeekYear(d)}),
        ThDatePickerType.month => '${_two(d.month)}/${d.year}',
        ThDatePickerType.quarter => thFormat(strings.quarterValue, {'quarter': (d.month - 1) ~/ 3 + 1, 'year': d.year}),
        ThDatePickerType.year => '${d.year}',
      };

  /// `yyyy-mm-dd`, the form-submission format.
  static String iso(DateTime d) => '${d.year.toString().padLeft(4, '0')}-${_two(d.month)}-${_two(d.day)}';

  static final _dmy = RegExp(r'^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4})$');
  static final _digits = RegExp(r'^(\d{2})(\d{2})(\d{4})$');

  /// A typed date: `d/m/yyyy`, `dd/mm/yyyy` (`/`, `-`, `.` or a space
  /// between) or `ddmmyyyy`. Null when it is not a real date.
  static DateTime? parse(String text) {
    final t = text.trim();
    final m = _dmy.firstMatch(t) ?? _digits.firstMatch(t);
    if (m == null) return null;
    final day = int.parse(m[1]!);
    final month = int.parse(m[2]!);
    final year = int.parse(m[3]!);
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
    return DateTime(year, month, day);
  }

  static final _hm = RegExp(r'^(\d{1,2})(?:[:hg.](\d{2})?)?$');
  static final _hhmm = RegExp(r'^(\d{2})(\d{2})$');

  /// A typed time: `7:30`, `07:30`, `0730`, `7h30`, `7g30`, `7` (07:00).
  /// Returns `"HH:mm"`, or null when it is not a time of day.
  static String? parseTime(String text) {
    final t = text.trim().toLowerCase();
    final m = _hhmm.firstMatch(t) ?? _hm.firstMatch(t);
    if (m == null) return null;
    final h = int.parse(m[1]!);
    final min = m[2] == null ? 0 : int.parse(m[2]!);
    if (h > 23 || min > 59) return null;
    return '${_two(h)}:${_two(min)}';
  }

  /// Minutes since midnight of an `"HH:mm"` string; null when malformed.
  static int? minutesOf(String? hhmm) {
    if (hhmm == null) return null;
    final p = parseTime(hhmm);
    if (p == null) return null;
    return int.parse(p.substring(0, 2)) * 60 + int.parse(p.substring(3));
  }

  /// `"HH:mm"` for [minutes] since midnight.
  static String timeOf(int minutes) => '${_two(minutes ~/ 60)}:${_two(minutes % 60)}';
}
