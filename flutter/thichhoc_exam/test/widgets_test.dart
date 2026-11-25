import 'dart:ui' show CheckedState;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_exam/thichhoc_exam.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart' show ThLocale, ThThemeScope;

import 'support/harness.dart';

void main() {
  final exam = mathExample();
  final start = DateTime.utc(2026, 11, 26, 8);

  /// An app that owns the answers, like a real one.
  Widget app({
    ExamMode mode = ExamMode.exam,
    Map<String, ExamAnswer>? answers,
    List<ExamSubmitReason>? submits,
    DateTime Function()? clock,
    VoidCallback? onTimeUp,
    List<int>? warnings,
  }) {
    final state = answers ?? <String, ExamAnswer>{};
    return StatefulBuilder(
      builder: (context, setState) => ExamView(
        exam: exam,
        mode: mode,
        answers: Map.of(state),
        onAnswer: (id, a) => setState(() => a == null ? state.remove(id) : state[id] = a),
        onSubmit: submits?.add,
        startedAt: start,
        clock: clock ?? () => start,
        onTimeUp: onTimeUp,
        onTimeWarning: warnings?.add,
      ),
    );
  }

  void phone(WidgetTester tester, [Size size = const Size(390, 844)]) {
    tester.view
      ..physicalSize = size * 2
      ..devicePixelRatio = 2;
    addTearDown(tester.view.reset);
  }

  testWidgets('MCQ: tap and A–F keys pick, arrows move; labels name the question', (tester) async {
    final handle = tester.ensureSemantics();
    final picks = <String>[];
    final q = exam.question('1-1')! as McqQuestion;
    await tester.pumpWidget(
      harness(
        StatefulBuilder(
          builder: (context, setState) => ExamChoiceList(
            question: q,
            questionLabel: 'Câu 1',
            value: picks.lastOrNull,
            onChanged: (k) => setState(() => picks.add(k)),
          ),
        ),
      ),
    );
    final b = find.bySemanticsLabel(RegExp(r'^Câu 1, phương án B: \(1; cộng vô cực\)$'));
    expect(b, findsOneWidget);
    await tester.tap(b);
    await tester.pump();
    expect(picks, ['B']);
    expect(tester.getSemantics(b).flagsCollection.isChecked, CheckedState.isTrue);

    // Keyboard users reach the list with Tab.
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.sendKeyEvent(LogicalKeyboardKey.keyD);
    await tester.pump();
    expect(picks.last, 'D');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();
    expect(picks.last, 'C', reason: 'arrow up from D, then Space picks C');
    for (final row in tester.widgetList<Widget>(find.byType(ExamChoiceList))) {
      expect(tester.getSize(find.byWidget(row)).height, greaterThanOrEqualTo(4 * 44));
    }
    handle.dispose();
  });

  testWidgets('true/false: unanswered is empty; each statement is a named pair', (tester) async {
    final handle = tester.ensureSemantics();
    var value = <String, bool>{};
    final q = exam.question('2-5')! as TrueFalseQuestion;
    await tester.pumpWidget(
      harness(
        StatefulBuilder(
          builder: (context, setState) => ExamStatementList(
            question: q,
            questionLabel: 'Câu 5',
            value: value,
            onChanged: (k, v) => setState(() => value = {...value, k: v}),
          ),
        ),
      ),
    );
    final aTrue = find.bySemanticsLabel('Câu 5, ý a: Đúng');
    expect(tester.getSemantics(aTrue).flagsCollection.isChecked, CheckedState.isFalse);
    await tester.tap(aTrue);
    await tester.tap(find.bySemanticsLabel('Câu 5, ý c: Sai'));
    await tester.pump();
    expect(value, {'a': true, 'c': false});
    expect(tester.getSize(aTrue).height, greaterThanOrEqualTo(36));
    handle.dispose();
  });

  testWidgets('short answer: validates as typed, the ± button flips the sign', (tester) async {
    var text = '';
    final q = exam.question('3-6')! as ShortAnswerQuestion;
    await tester.pumpWidget(
      harness(
        StatefulBuilder(
          builder: (context, setState) => ExamShortAnswerField(
            question: q,
            questionLabel: 'Câu 6',
            value: text,
            onChanged: (s) => setState(() => text = s),
          ),
        ),
      ),
    );
    expect(find.text('Ví dụ: -2,5'), findsOneWidget);
    final field = find.byType(EditableText);
    expect(
      tester.widget<EditableText>(field).keyboardType,
      const TextInputType.numberWithOptions(decimal: true, signed: true),
    );
    await tester.enterText(field, '2.5');
    await tester.pump();
    await tester.tap(find.bySemanticsLabel('Đổi dấu'));
    await tester.pump();
    expect(text, '-2.5');
    expect(find.text('Ví dụ: -2,5'), findsOneWidget, reason: '-2.5 is 4 cells after normalising');
    await tester.enterText(field, '1/2');
    await tester.pump();
    expect(find.text('Chỉ dùng chữ số, dấu trừ (-) và dấu phẩy (,).'), findsOneWidget);
    await tester.enterText(field, '12,75');
    await tester.pump();
    expect(find.text('Tối đa 4 ký tự.'), findsOneWidget);
  });

  testWidgets('phone exam mode: one question per screen, swipe and Câu sau', (tester) async {
    phone(tester);
    final current = <String>[];
    await tester.pumpWidget(
      harness(
        ExamView(
          exam: exam,
          mode: ExamMode.exam,
          answers: const {},
          startedAt: start,
          clock: () => start,
          onCurrentChange: current.add,
        ),
      ),
    );
    expect(find.text('Câu 1.'), findsOneWidget);
    expect(find.text('Câu 2.'), findsNothing);
    expect(find.text('1/7'), findsOneWidget);
    await tester.tap(find.text('Câu sau'));
    await tester.pumpAndSettle();
    expect(find.text('2/7'), findsOneWidget);
    await tester.fling(find.byType(PageView), const Offset(-300, 0), 1000);
    await tester.pumpAndSettle();
    expect(find.text('3/7'), findsOneWidget);
    expect(current, ['1-2', '1-3']);
  });

  testWidgets('the navigator sheet jumps to a question and names its states', (tester) async {
    phone(tester);
    final handle = tester.ensureSemantics();
    await tester.pumpWidget(
      harness(
        app(
          answers: {
            '1-1': const McqAnswer('A'),
            '2-5': const TrueFalseAnswer({'a': true}),
          },
        ),
      ),
    );
    await tester.tap(find.bySemanticsLabel('Danh sách câu'));
    await tester.pumpAndSettle();
    expect(find.bySemanticsLabel('Câu 1, đã trả lời'), findsOneWidget);
    expect(find.bySemanticsLabel('Câu 5, trả lời chưa đủ'), findsOneWidget);
    await tester.tap(find.bySemanticsLabel('Câu 6, chưa trả lời'));
    await tester.pumpAndSettle();
    expect(find.text('6/7'), findsOneWidget);
    handle.dispose();
  });

  testWidgets('submit: the dialog lists what is open and time left, then onSubmit(manual)', (tester) async {
    phone(tester);
    final submits = <ExamSubmitReason>[];
    await tester.pumpWidget(
      harness(
        app(
          submits: submits,
          answers: {'1-1': const McqAnswer('B')},
          clock: () => start.add(const Duration(minutes: 77, seconds: 30)),
        ),
      ),
    );
    await tester.tap(find.text('Nộp bài'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Còn 6 câu chưa trả lời.'), findsOneWidget);
    expect(find.textContaining('Vẫn còn 12:30.'), findsOneWidget);
    await tester.tap(find.text('Làm tiếp'));
    await tester.pumpAndSettle();
    expect(submits, isEmpty);
    await tester.tap(find.text('Nộp bài'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Nộp bài').last);
    await tester.pumpAndSettle();
    expect(submits, [ExamSubmitReason.manual]);
  });

  testWidgets('the clock warns at 10 and 1 minutes, then time up locks and submits', (tester) async {
    phone(tester);
    var now = start.add(const Duration(minutes: 79, seconds: 59));
    final submits = <ExamSubmitReason>[];
    final warnings = <int>[];
    final announced = <String>[];
    tester.binding.defaultBinaryMessenger.setMockDecodedMessageHandler<Object?>(SystemChannels.accessibility, (
      m,
    ) async {
      final data = (m! as Map<Object?, Object?>)['data']! as Map<Object?, Object?>;
      announced.add(data['message']! as String);
      return null;
    });
    addTearDown(
      () => tester.binding.defaultBinaryMessenger.setMockDecodedMessageHandler<Object?>(
        SystemChannels.accessibility,
        null,
      ),
    );

    await tester.pumpWidget(harness(app(submits: submits, warnings: warnings, clock: () => now)));
    await tester.pump(const Duration(seconds: 1));
    now = start.add(const Duration(minutes: 80, seconds: 1));
    await tester.pump(const Duration(seconds: 1));
    expect(warnings, [10]);
    expect(find.text('9:59'), findsOneWidget);
    now = start.add(const Duration(minutes: 89, seconds: 30));
    await tester.pump(const Duration(seconds: 1));
    expect(warnings, [10, 1]);
    expect(find.text('Còn 1 phút'), findsOneWidget);
    expect(announced, ['Còn 10 phút', 'Còn 1 phút']);

    now = start.add(const Duration(minutes: 90));
    await tester.pump(const Duration(seconds: 1));
    expect(submits, [ExamSubmitReason.timeout]);
    expect(find.text('Nộp bài'), findsNothing);
    // Answers are locked.
    final handle = tester.ensureSemantics();
    await tester.tap(find.bySemanticsLabel(RegExp('^Câu 1, phương án A')));
    handle.dispose();
    await tester.pump();
    expect(find.text('Đã làm 0/7 câu'), findsOneWidget);
  });

  testWidgets('practice: Kiểm tra reveals marks and locks; Xem lời giải toggles', (tester) async {
    tester.view
      ..physicalSize = const Size(390, 2400) * 2
      ..devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    final checked = <String>[];
    await tester.pumpWidget(
      harness(
        ExamView(
          exam: exam,
          mode: ExamMode.practice,
          answers: const {'1-1': McqAnswer('C')},
          onAnswer: (_, _) {},
          onCheck: checked.add,
        ),
      ),
    );
    expect(find.text('Xem lời giải'), findsWidgets);
    await tester.tap(find.text('Kiểm tra').first);
    await tester.pumpAndSettle();
    expect(checked, ['1-1']);
    expect(find.text('Sai'), findsWidgets);
    expect(find.text('Bạn chọn'), findsOneWidget);
    await tester.tap(find.text('Xem lời giải').first);
    await tester.pumpAndSettle();
    expect(find.text('Lời giải'), findsOneWidget);
  });

  testWidgets('review: score per part and the Câu sai filter', (tester) async {
    tester.view
      ..physicalSize = const Size(1280, 900) * 2
      ..devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(harness(ExamView(exam: exam, mode: ExamMode.review, answers: sampleAnswers())));
    expect(find.text('1 điểm tự luận chấm sau.'), findsOneWidget);
    expect(find.text('Câu sai (3)'), findsOneWidget);
    expect(find.text('Câu 1.'), findsOneWidget);
    await tester.tap(find.text('Câu sai (3)'));
    await tester.pumpAndSettle();
    expect(find.text('Câu 1.'), findsNothing);
    expect(find.text('Câu 2.'), findsOneWidget);
    expect(find.text('Nộp bài'), findsNothing);
  });

  testWidgets('figures come from the app, never fetched by the view', (tester) async {
    final asked = <String>[];
    await tester.pumpWidget(
      harness(
        ExamScope(
          strings: ExamStrings.vi,
          figureBuilder: (context, f) {
            asked.add(f.src);
            return const SizedBox(height: 40);
          },
          child: const ExamFigureView(ExamFigure(src: 'figures/bbt-1.svg', alt: 'Bảng biến thiên')),
        ),
      ),
    );
    expect(asked, ['figures/bbt-1.svg']);
    expect(find.bySemanticsLabel('Bảng biến thiên'), findsOneWidget);
  });

  testWidgets('English strings follow the theme locale', (tester) async {
    phone(tester);
    await tester.pumpWidget(
      harness(
        ThThemeScope(
          locale: ThLocale.en,
          child: app(submits: []),
        ),
      ),
    );
    expect(find.text('Submit'), findsOneWidget);
    expect(find.text('Next'), findsOneWidget);
  });
}
