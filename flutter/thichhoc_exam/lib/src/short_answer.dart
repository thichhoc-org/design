/// Short answers: normalising, validating and matching — the same rules as
/// React's `logic/short-answer.ts`.
library;

import 'model.dart';

/// The canonical form of a short answer, used for validation and matching:
///
/// - every charset: trimmed;
/// - `number`: all whitespace removed; U+2212 minus, U+2013 en dash and
///   U+2010 hyphen become `-`; `.` becomes `,` (a decimal point typed on an
///   English keyboard is a decimal comma); a leading `+` is dropped;
/// - `text`: runs of whitespace become one space; lower-cased.
///
/// (React also applies Unicode NFC first; Dart has no built-in normaliser,
/// and keyboards produce NFC Vietnamese, so composed input is assumed.)
String normalizeShortAnswer(String text, {AnswerCharset charset = AnswerCharset.number}) {
  final s = text.trim();
  if (charset == AnswerCharset.text) return s.replaceAll(RegExp(r'\s+'), ' ').toLowerCase();
  return s
      .replaceAll(RegExp(r'\s+'), '')
      .replaceAll(RegExp('[−–‐]'), '-')
      .replaceAll('.', ',')
      .replaceFirst(RegExp(r'^\+'), '');
}

/// Why a typed answer does not fit its `answerFormat`.
enum ShortAnswerProblem {
  /// A `number` answer has a character other than digits, `-` and `,`.
  charset,

  /// It has only those, but not as a number (`-` only first, at most one
  /// `,`, at least one digit).
  shape,

  /// More characters than `cells` (counted after normalising, so `-2.5` is 4).
  length,
}

/// The problem with [text] for [format], or null when it fits (or is empty).
ShortAnswerProblem? validateShortAnswer(String text, [AnswerFormat format = const AnswerFormat()]) {
  final s = normalizeShortAnswer(text, charset: format.charset);
  if (s.isEmpty) return null;
  if (format.charset == AnswerCharset.number) {
    if (!RegExp(r'^[0-9,-]+$').hasMatch(s)) return ShortAnswerProblem.charset;
    if (!RegExp(r'^-?\d*(,\d*)?$').hasMatch(s) || !RegExp(r'\d').hasMatch(s)) return ShortAnswerProblem.shape;
  }
  return s.runes.length > format.cells ? ShortAnswerProblem.length : null;
}

/// Whether [text] is the key of [question] or one of its `accept`
/// alternatives, compared in normalised form.
bool matchesShortAnswer(ShortAnswerQuestion question, String text) {
  final key = question.answer;
  if (key == null) return false;
  final charset = question.format.charset;
  final given = normalizeShortAnswer(text, charset: charset);
  if (given.isEmpty) return false;
  return [key, ...question.accept].any((k) => normalizeShortAnswer(k, charset: charset) == given);
}
