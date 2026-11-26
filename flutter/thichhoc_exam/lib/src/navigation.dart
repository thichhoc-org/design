/// Navigator, answered count, submit summary and stepping — the same rules
/// as React's `logic/navigator.ts` (docs/exam.md §12).
library;

import 'package:flutter/foundation.dart';

import 'answers.dart';
import 'model.dart';

/// One button of the navigator grid.
@immutable
class NavigatorItem {
  const NavigatorItem({
    required this.id,
    required this.n,
    required this.status,
    required this.flagged,
    required this.current,
  });

  final String id;
  final int n;
  final AnswerStatus status;
  final bool flagged;
  final bool current;
}

/// One part of the navigator grid.
@immutable
class NavigatorGroup {
  const NavigatorGroup({required this.part, required this.items});

  final ExamPart part;
  final List<NavigatorItem> items;
}

/// The navigator grid: one group per part, one item per question.
List<NavigatorGroup> navigatorGroups(
  Exam exam,
  Map<String, ExamAnswer> answers, {
  Iterable<String> flagged = const [],
  String? current,
}) {
  final flags = flagged.toSet();
  return [
    for (final part in exam.parts)
      NavigatorGroup(
        part: part,
        items: [
          for (final q in part.questions)
            NavigatorItem(
              id: q.id,
              n: q.n,
              status: answerStatus(q, answers[q.id]),
              flagged: flags.contains(q.id),
              current: q.id == current,
            ),
        ],
      ),
  ];
}

/// `answered` of `total` questions are complete (the "12/40" of the top bar).
({int answered, int total}) answeredCount(Exam exam, Map<String, ExamAnswer> answers) {
  final qs = exam.questions;
  return (answered: qs.where((q) => answerStatus(q, answers[q.id]) == AnswerStatus.answered).length, total: qs.length);
}

/// What the submit dialog lists. A partly answered true/false question
/// counts as unanswered; flags of unknown ids are ignored.
({int total, int answered, int unanswered, int flagged}) submitSummary(
  Exam exam,
  Map<String, ExamAnswer> answers, [
  Iterable<String> flagged = const [],
]) {
  final (:answered, :total) = answeredCount(exam, answers);
  final ids = {for (final q in exam.questions) q.id};
  return (
    total: total,
    answered: answered,
    unanswered: total - answered,
    flagged: flagged.toSet().where(ids.contains).length,
  );
}

/// The id [step] questions away from [id] in paper order (−1 previous, +1
/// next), or null past either end. Among [ids] only, when given (the "Câu
/// sai" filter).
String? stepQuestion(Exam exam, String id, int step, [List<String>? ids]) {
  final order = ids ?? [for (final q in exam.questions) q.id];
  final i = order.indexOf(id);
  if (i == -1) return order.isEmpty ? null : order.first;
  final j = i + step;
  return j < 0 || j >= order.length ? null : order[j];
}
