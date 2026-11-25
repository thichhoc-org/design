import 'package:flutter/foundation.dart';

import 'model.dart';

/// A student's answer to one question. The app owns the `answers` map
/// (question id → answer) and persists it; the widgets only report changes
/// through `onAnswer`.
///
/// [toJson] gives the plain value React uses too: a choice key (`"B"`), a
/// statement map (`{"a": true, "c": false}`) or a string.
@immutable
sealed class ExamAnswer {
  const ExamAnswer();

  /// Rebuilds an answer for [question] from [toJson]'s output. Returns null
  /// for a value of the wrong shape.
  static ExamAnswer? fromJson(Question question, Object? json) => switch ((question, json)) {
    (McqQuestion(), final String key) => McqAnswer(key),
    (TrueFalseQuestion(), final Map<Object?, Object?> m) => TrueFalseAnswer({
      for (final e in m.entries)
        if (e.key case final String k)
          if (e.value case final bool v) k: v,
    }),
    (ShortAnswerQuestion() || EssayQuestion(), final String text) => TextAnswer(text),
    _ => null,
  };

  Object toJson();
}

/// The picked choice of an MCQ.
final class McqAnswer extends ExamAnswer {
  const McqAnswer(this.key);

  /// `A`–`F`.
  final String key;

  @override
  Object toJson() => key;

  @override
  bool operator ==(Object other) => other is McqAnswer && other.key == key;

  @override
  int get hashCode => key.hashCode;

  @override
  String toString() => 'McqAnswer($key)';
}

/// Đúng/Sai per statement key. A statement not in the map is unanswered.
final class TrueFalseAnswer extends ExamAnswer {
  const TrueFalseAnswer(this.values);

  final Map<String, bool> values;

  /// This answer with [key] set to [value] (null clears it).
  TrueFalseAnswer withValue(String key, bool? value) {
    final next = {...values};
    value == null ? next.remove(key) : next[key] = value;
    return TrueFalseAnswer(next);
  }

  @override
  Object toJson() => Map<String, bool>.of(values);

  @override
  bool operator ==(Object other) => other is TrueFalseAnswer && mapEquals(other.values, values);

  @override
  int get hashCode => Object.hashAllUnordered(values.entries.map((e) => Object.hash(e.key, e.value)));

  @override
  String toString() => 'TrueFalseAnswer($values)';
}

/// The text of a short answer or an essay.
final class TextAnswer extends ExamAnswer {
  const TextAnswer(this.text);

  final String text;

  @override
  Object toJson() => text;

  @override
  bool operator ==(Object other) => other is TextAnswer && other.text == text;

  @override
  int get hashCode => text.hashCode;

  @override
  String toString() => 'TextAnswer($text)';
}

/// How far a question is answered.
enum AnswerStatus {
  /// Nothing given.
  unanswered,

  /// A true/false question with some statements still open. Counts as not
  /// answered (answered count, submit dialog) but shows in the navigator.
  partial,

  /// Complete.
  answered,
}

/// How far [answer] answers [question]. Whitespace-only text is unanswered;
/// an MCQ key that is not one of the choices too.
AnswerStatus answerStatus(Question question, ExamAnswer? answer) {
  switch ((question, answer)) {
    case (McqQuestion(:final choices), McqAnswer(:final key)):
      return choices.any((c) => c.key == key) ? AnswerStatus.answered : AnswerStatus.unanswered;
    case (TrueFalseQuestion(:final statements), TrueFalseAnswer(:final values)):
      final given = statements.where((s) => values[s.key] != null).length;
      if (given == 0) return AnswerStatus.unanswered;
      return given == statements.length ? AnswerStatus.answered : AnswerStatus.partial;
    case (ShortAnswerQuestion() || EssayQuestion(), TextAnswer(:final text)):
      return text.trim().isEmpty ? AnswerStatus.unanswered : AnswerStatus.answered;
    default:
      return AnswerStatus.unanswered;
  }
}
