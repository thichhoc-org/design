import 'strings.dart';

/// Number formatting for [ThNumberField], the same characters the web gets
/// from `Intl.NumberFormat` (`vi-VN` / `en-US`): [ThLocale.vi] groups with a
/// dot and uses a decimal comma (`1.000.000`, `2,5`); [ThLocale.en] groups
/// with a comma and uses a decimal point (`1,000,000`, `2.5`).
abstract final class ThNumberFormat {
  /// [value] rounded to at most [decimals] fraction digits (trailing zeros
  /// dropped), grouped by thousands in [locale].
  static String format(num value, {int decimals = 0, ThLocale locale = ThLocale.vi}) {
    final (group, decimal) = _separators(locale);
    final fixed = value.abs().toStringAsFixed(decimals);
    final dot = fixed.indexOf('.');
    final whole = dot < 0 ? fixed : fixed.substring(0, dot);
    var fraction = dot < 0 ? '' : fixed.substring(dot + 1);
    while (fraction.endsWith('0')) {
      fraction = fraction.substring(0, fraction.length - 1);
    }
    final grouped = StringBuffer();
    for (var i = 0; i < whole.length; i++) {
      if (i > 0 && (whole.length - i) % 3 == 0) grouped.write(group);
      grouped.write(whole[i]);
    }
    final negative = value < 0 && (num.tryParse(fixed) ?? 0) != 0;
    return '${negative ? '-' : ''}$grouped${fraction.isEmpty ? '' : '$decimal$fraction'}';
  }

  /// The number in [text], or null when it is empty or not a number.
  ///
  /// Either separator style is accepted when it is unambiguous: with both a
  /// dot and a comma the last one is the decimal separator; a lone separator
  /// is [locale]'s decimal one, or — the other one — grouping when exactly
  /// three digits follow each occurrence, decimal otherwise ("2.5" in vi).
  static num? parse(String text, {ThLocale locale = ThLocale.vi}) {
    var s = text.replaceAll(RegExp(r'[\s  ]'), '');
    if (s.isEmpty) return null;
    var negative = false;
    if (s.startsWith('-') || s.startsWith('−')) {
      negative = true;
      s = s.substring(1);
    }
    if (!RegExp(r'^[0-9.,]+$').hasMatch(s) || !RegExp(r'[0-9]').hasMatch(s)) return null;
    final (group, decimal) = _separators(locale);
    final hasDot = s.contains('.');
    final hasComma = s.contains(',');
    String? decimalSep;
    if (hasDot && hasComma) {
      decimalSep = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',';
    } else if (hasDot || hasComma) {
      final sep = hasDot ? '.' : ',';
      final parts = s.split(sep);
      final grouping = parts.length > 1 && parts.skip(1).every((p) => p.length == 3) && parts.first.isNotEmpty;
      if (sep == decimal) {
        decimalSep = parts.length == 2 ? sep : null;
        if (decimalSep == null && !grouping) return null;
      } else if (sep == group) {
        decimalSep = grouping ? null : (parts.length == 2 ? sep : null);
        if (decimalSep == null && !grouping) return null;
      }
    }
    final String normal;
    if (decimalSep == null) {
      normal = s.replaceAll(RegExp('[.,]'), '');
    } else {
      final i = s.lastIndexOf(decimalSep);
      final whole = s.substring(0, i).replaceAll(RegExp('[.,]'), '');
      final fraction = s.substring(i + 1);
      if (fraction.contains(RegExp('[.,]'))) return null;
      normal = '${whole.isEmpty ? '0' : whole}.$fraction';
    }
    final n = num.tryParse(normal.endsWith('.') ? '${normal}0' : normal);
    if (n == null) return null;
    return negative ? -n : n;
  }

  /// (grouping, decimal) separators of [locale].
  static (String, String) _separators(ThLocale locale) => switch (locale) {
    ThLocale.vi => ('.', ','),
    ThLocale.en => (',', '.'),
  };
}
