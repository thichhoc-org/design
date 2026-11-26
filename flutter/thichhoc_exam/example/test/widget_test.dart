import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart' show MaterialApp;
import 'package:thichhoc_exam/thichhoc_exam.dart';
import 'package:thichhoc_exam_example/main.dart';

/// The demo on a phone in each mode, light and dark, as screenshots for
/// people to look at (`flutter test --update-goldens` in example/).
void main() {
  late Exam exam;
  setUpAll(() async => exam = Exam.parse(await rootBundle.loadString(examAsset)));
  final start = DateTime.utc(2026, 11, 26, 8);
  const answers = <String, ExamAnswer>{
    '1-1': McqAnswer('B'),
    '1-2': McqAnswer('C'),
    '2-5': TrueFalseAnswer({'a': true, 'b': true, 'c': true, 'd': true}),
    '3-6': TextAnswer('4'),
  };

  for (final mode in ExamMode.values) {
    for (final dark in [false, true]) {
      final name = '${mode.name}.${dark ? 'dark' : 'light'}';
      testWidgets('demo renders $name', (tester) async {
        tester.view
          ..physicalSize = const Size(390 * 2, 844 * 2)
          ..devicePixelRatio = 2;
        addTearDown(tester.view.reset);
        debugDisableShadows = false;
        try {
          await tester.pumpWidget(
            ExamDemoApp(
              exam: exam,
              initialMode: mode,
              initialDark: dark,
              initialAnswers: answers,
              startedAt: start,
              clock: () => start.add(const Duration(minutes: 25)),
            ),
          );
          await tester.pump(const Duration(milliseconds: 500));
          expect(find.text(exam.title), findsOneWidget);
          await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/demo_$name.png'));
        } finally {
          debugDisableShadows = true;
        }
      });
    }
  }

  testWidgets('submitting switches the demo to review', (tester) async {
    tester.view
      ..physicalSize = const Size(390 * 2, 844 * 2)
      ..devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(ExamDemoApp(exam: exam, startedAt: start, clock: () => start));
    await tester.tap(find.text('Nộp bài'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Nộp bài').last);
    await tester.pumpAndSettle();
    expect(find.text('Điểm'), findsOneWidget);
  });
}
