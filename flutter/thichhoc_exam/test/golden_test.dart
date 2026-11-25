import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_exam/thichhoc_exam.dart';

import 'support/harness.dart';

/// Goldens for every question type in every mode, the chrome and whole
/// screens, light and dark (`flutter test --update-goldens --tags golden`).
void main() {
  final exam = mathExample();
  final answers = sampleAnswers();
  final start = DateTime.utc(2026, 11, 26, 8);

  Widget questions(ExamMode mode, {Set<String> checked = const {}}) => Surface([
    for (final part in exam.parts) ...[
      ExamPartHeading(part),
      for (final q in part.questions)
        ExamQuestionCard(
          question: q,
          part: part,
          mode: mode,
          subject: exam.subject,
          answer: answers[q.id],
          onAnswer: (_) {},
          flagged: q.id == '1-2',
          onFlag: () {},
          checked: checked.contains(q.id),
          onCheck: () {},
        ),
    ],
  ]);

  // Every question type, one golden per mode.
  goldenTest('questions_exam', () => questions(ExamMode.exam), size: const Size(400, 3300));
  goldenTest(
    'questions_practice',
    () => questions(ExamMode.practice, checked: {'1-1', '1-2', '2-5', '3-6'}),
    size: const Size(400, 3500),
  );
  goldenTest('questions_review', () => questions(ExamMode.review), size: const Size(400, 4000));

  goldenTest(
    'navigator',
    () => Surface([
      ExamNavigator(
        exam: exam,
        answers: {
          ...answers,
          '2-5': const TrueFalseAnswer({'a': true}),
        },
        flagged: const {'1-2', '3-6'},
        current: '1-3',
        onSelect: (_) {},
      ),
      ExamNavigator(exam: exam, answers: answers, score: scoreExam(exam, answers), current: '2-5', onSelect: (_) {}),
    ]),
    size: const Size(400, 700),
  );

  goldenTest(
    'top_bar',
    () => Surface([
      ExamTopBar(
        title: exam.title,
        timer: ExamTimer(
          startedAt: start,
          duration: const Duration(minutes: 90),
          clock: () => start.add(const Duration(minutes: 30)),
        ),
        answered: 5,
        total: 7,
        saveState: ExamSaveState.saved,
        onOpenNavigator: () {},
        onSubmit: () {},
      ),
      ExamTopBar(
        title: exam.title,
        timer: ExamTimer(
          startedAt: start,
          duration: const Duration(minutes: 90),
          clock: () => start.add(const Duration(minutes: 89, seconds: 15)),
        ),
        answered: 6,
        total: 7,
        saveState: ExamSaveState.error,
        onSubmit: () {},
      ),
      ExamTopBar(title: exam.title, score: scoreExam(exam, answers), onOpenNavigator: () {}),
    ]),
    size: const Size(400, 360),
  );

  Widget view(ExamMode mode, {Duration elapsed = const Duration(minutes: 20)}) => ExamView(
    exam: exam,
    mode: mode,
    answers: answers,
    onAnswer: (_, _) {},
    onSubmit: (_) {},
    startedAt: start,
    clock: () => start.add(elapsed),
    flagged: const {'1-2'},
    saveState: ExamSaveState.saved,
  );

  // Phones: one question per screen in exam mode, the paper otherwise.
  goldenTest('screen_exam_phone', () => view(ExamMode.exam), size: const Size(390, 844));
  goldenTest(
    'screen_exam_phone_last_minute',
    () => view(ExamMode.exam, elapsed: const Duration(minutes: 89, seconds: 20)),
    size: const Size(390, 844),
    setup: (tester) async {
      await tester.tap(find.text('Câu sau'));
      await tester.pumpAndSettle();
    },
  );
  goldenTest('screen_practice_phone', () => view(ExamMode.practice), size: const Size(390, 844));
  goldenTest('screen_review_phone', () => view(ExamMode.review), size: const Size(390, 1400));
  // From lg: the paper beside the navigator column.
  goldenTest('screen_exam_wide', () => view(ExamMode.exam), size: const Size(1280, 900));
  goldenTest('screen_review_wide', () => view(ExamMode.review), size: const Size(1280, 900));

  goldenTest(
    'submit_dialog',
    () => view(ExamMode.exam),
    size: const Size(390, 844),
    setup: (tester) async {
      await tester.tap(find.text('Nộp bài'));
      await tester.pumpAndSettle();
    },
  );
  goldenTest(
    'navigator_sheet',
    () => view(ExamMode.exam),
    size: const Size(390, 844),
    setup: (tester) async {
      await tester.tap(find.bySemanticsLabel('Danh sách câu'));
      await tester.pumpAndSettle();
    },
  );
}
