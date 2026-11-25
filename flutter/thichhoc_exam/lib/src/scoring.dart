/// Scoring for the screen modes: framework-free (no widgets), the same
/// rules as the React exam UI.
///
/// The rules follow the 2025 format of the Vietnamese graduation exam
/// (Bộ GD&ĐT, Phụ lục quy chế thi tốt nghiệp THPT từ 2025):
///
/// - **Points of a question** — `points` when the document gives it,
///   otherwise the 2025 default for its type: `mcq` 0,25; `true_false` 1;
///   `short_answer` 0,5 in Toán and 0,25 in every other subject; `essay`
///   the sum of its sub-parts' points (0 when none are given).
/// - **`mcq`** — the full points for the key, 0 otherwise.
/// - **`true_false`** — partial points by the number of statements answered
///   correctly. With the standard four statements: 1 → 10 %, 2 → 25 %,
///   3 → 50 %, 4 → 100 % of the question's points (0,1 / 0,25 / 0,5 / 1
///   điểm for a 1-point question). An unanswered statement is not correct.
///   With another number of statements (the schema allows 2–6) the share is
///   proportional: correct / total.
/// - **`short_answer`** — right when the normalised answer equals the
///   normalised key or one of `accept` ([normalizeShortAnswer]). There is no
///   numeric equivalence (`4` ≠ `4,0` unless `accept` lists it): the answer
///   sheet is matched as written.
/// - **`essay`** — never scored here ([QuestionStatus.ungraded]).
/// - A question whose document has no key is [QuestionStatus.ungraded].
///
/// Points are rounded to 1/1000 to keep float noise (0,1 × 0,25) out of
/// sums.
library;

import 'package:flutter/foundation.dart';

import 'answers.dart';
import 'model.dart';
import 'short_answer.dart';

/// How a question went.
enum QuestionStatus {
  /// Full points.
  correct,

  /// Some points (a true/false question with 1–3 correct statements).
  partial,

  /// Answered, no points.
  incorrect,

  /// Not answered.
  unanswered,

  /// Not marked by the renderer: essays, questions without a key.
  ungraded,
}

/// The result of one question.
@immutable
class QuestionScore {
  const QuestionScore({
    required this.question,
    required this.status,
    required this.earned,
    required this.max,
    this.correctStatements,
  });

  final Question question;
  final QuestionStatus status;

  /// Points earned (0 when ungraded).
  final double earned;

  /// The question's points.
  final double max;

  /// True/false only: how many statements were answered correctly.
  final int? correctStatements;

  /// Counts towards the "Câu sai" filter: not full marks and gradable.
  bool get isWrong =>
      status == QuestionStatus.incorrect || status == QuestionStatus.partial || status == QuestionStatus.unanswered;
}

/// The result of one part.
@immutable
class PartScore {
  const PartScore({required this.part, required this.earned, required this.max, required this.ungradedMax});

  final ExamPart part;
  final double earned;

  /// Points of the gradable questions.
  final double max;

  /// Points of the questions the renderer does not mark (essays).
  final double ungradedMax;
}

/// The result of an exam.
@immutable
class ExamScore {
  const ExamScore({required this.questions, required this.parts, required this.earned, required this.max});

  /// By question id.
  final Map<String, QuestionScore> questions;
  final List<PartScore> parts;
  final double earned;

  /// Points of the gradable questions.
  final double max;

  /// Points left to a human marker (essays).
  double get ungradedMax => parts.fold(0, (s, p) => s + p.ungradedMax);
}

/// The 2025 share of a true/false question's points for [correct] correct
/// statements out of [total].
double trueFalseShare(int correct, int total) {
  if (total <= 0 || correct <= 0) return 0;
  if (correct >= total) return 1;
  if (total == 4) return const [0.0, 0.1, 0.25, 0.5, 1.0][correct];
  return correct / total;
}

/// The points [question] is worth in an exam of [subject].
double questionPoints(Question question, {String? subject}) {
  if (question.points case final p?) return p;
  return switch (question) {
    McqQuestion() => 0.25,
    TrueFalseQuestion() => 1,
    ShortAnswerQuestion() => _isMath(subject) ? 0.5 : 0.25,
    EssayQuestion(:final subparts) => _round(subparts.fold(0.0, (s, p) => s + (p.points ?? 0))),
  };
}

bool _isMath(String? subject) => subject != null && subject.trim().toLowerCase() == 'toán';

double _round(double v) => (v * 1000).roundToDouble() / 1000;

/// Whether [question] has a key the renderer can mark against.
bool hasKey(Question question) => switch (question) {
  McqQuestion(:final answer) => answer != null,
  ShortAnswerQuestion(:final answer) => answer != null,
  TrueFalseQuestion(:final answer, :final statements) =>
    answer != null && statements.every((s) => answer[s.key] != null),
  EssayQuestion() => false,
};

/// Scores one question.
QuestionScore scoreQuestion(Question question, ExamAnswer? answer, {String? subject}) {
  final max = questionPoints(question, subject: subject);
  QuestionScore result(QuestionStatus status, [double earned = 0, int? statements]) => QuestionScore(
    question: question,
    status: status,
    earned: _round(earned),
    max: max,
    correctStatements: statements,
  );
  if (!hasKey(question)) return result(QuestionStatus.ungraded);
  final unanswered = answerStatus(question, answer) == AnswerStatus.unanswered;
  switch (question) {
    case TrueFalseQuestion(answer: final key!, :final statements):
      final picks = answer is TrueFalseAnswer ? answer.values : const <String, bool>{};
      final correct = statements.where((s) => picks[s.key] != null && picks[s.key] == key[s.key]).length;
      final status = unanswered
          ? QuestionStatus.unanswered
          : correct == statements.length
          ? QuestionStatus.correct
          : correct > 0
          ? QuestionStatus.partial
          : QuestionStatus.incorrect;
      return result(status, max * trueFalseShare(correct, statements.length), correct);
    case _ when unanswered:
      return result(QuestionStatus.unanswered);
    case McqQuestion(answer: final key):
      return answer is McqAnswer && answer.key == key
          ? result(QuestionStatus.correct, max)
          : result(QuestionStatus.incorrect);
    case ShortAnswerQuestion():
      return answer is TextAnswer && matchesShortAnswer(question, answer.text)
          ? result(QuestionStatus.correct, max)
          : result(QuestionStatus.incorrect);
    case EssayQuestion():
      return result(QuestionStatus.ungraded);
  }
}

/// Scores [exam] against [answers] (question id → answer).
ExamScore scoreExam(Exam exam, Map<String, ExamAnswer> answers) {
  final byId = <String, QuestionScore>{};
  final parts = <PartScore>[];
  for (final part in exam.parts) {
    var earned = 0.0;
    var max = 0.0;
    var ungraded = 0.0;
    for (final q in part.questions) {
      final s = scoreQuestion(q, answers[q.id], subject: exam.subject);
      byId[q.id] = s;
      if (s.status == QuestionStatus.ungraded) {
        ungraded += s.max;
      } else {
        earned += s.earned;
        max += s.max;
      }
    }
    parts.add(PartScore(part: part, earned: _round(earned), max: _round(max), ungradedMax: _round(ungraded)));
  }
  return ExamScore(
    questions: byId,
    parts: parts,
    earned: _round(parts.fold(0, (s, p) => s + p.earned)),
    max: _round(parts.fold(0, (s, p) => s + p.max)),
  );
}

/// [points] in Vietnamese notation: decimal comma, no trailing zeros
/// (`0,25`, `1`, `0,1`).
String formatPoints(double points) {
  var s = _round(points).toStringAsFixed(3);
  s = s.replaceFirst(RegExp(r'0+$'), '').replaceFirst(RegExp(r'\.$'), '');
  return s.replaceAll('.', ',');
}
