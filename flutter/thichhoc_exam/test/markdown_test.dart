import 'package:flutter/widgets.dart';
import 'package:flutter_math_fork/flutter_math.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_exam/src/markdown/exam_markdown.dart' show splitAtRelations;
import 'package:thichhoc_exam/thichhoc_exam.dart';

import 'support/harness.dart';

void main() {
  group('texToSpeech', () {
    test('reads school notation in Vietnamese', () {
      expect(texToSpeech(r'y = x^3 - 3x + 1'), 'y bằng x lập phương trừ 3x cộng 1');
      expect(texToSpeech(r'\dfrac{2x + 1}{x - 1}'), 'phân số 2x cộng 1 trên x trừ 1');
      expect(texToSpeech(r'(1; +\infty)'), '(1; cộng vô cực)');
      expect(texToSpeech(r'(-\infty; 1)'), '(âm vô cực; 1)');
      expect(texToSpeech(r'\sqrt{x^2 + 1}'), 'căn bậc hai của x bình phương cộng 1');
      expect(texToSpeech(r'\mathbb{R} \setminus \{1\}'), 'R trừ {1}');
      expect(texToSpeech(r'y_{CĐ} = f(-1) = 4'), 'y CĐ bằng f (âm 1) bằng 4');
      expect(texToSpeech(r'32\ \text{dm}^3'), '32 dm lập phương');
      expect(
        texToSpeech(r"y' = 3x^2 - 3 > 0 \iff x < -1"),
        'y phẩy bằng 3x bình phương trừ 3 lớn hơn 0 khi và chỉ khi x nhỏ hơn âm 1',
      );
    });

    test('an unknown command is read by its name', () {
      expect(texToSpeech(r'\ce{H2O}'), 'ce H2O');
    });
  });

  test('long formulas split after top-level relations only', () {
    expect(splitAtRelations(r'y = x^3 - 3x + 1'), ['y =', 'x^3 - 3x + 1']);
    expect(splitAtRelations(r"y' = 3x^2 - 3 > 0 \iff x < -1"), ["y' =", '3x^2 - 3 >', r'0 \iff', 'x <', '-1']);
    expect(splitAtRelations(r'-1'), ['-1']);
    expect(splitAtRelations(r'\left(x = 1\right) {a = b}'), [r'\left(x = 1\right) {a = b}']);
    expect(splitAtRelations(r'x ='), ['x =']);
  });

  group('typeset', () {
    test('glues labels to numbers and numbers to units', () {
      expect(typeset('Câu 3 và hình 2'), 'Câu 3 và hình 2');
      expect(typeset('cạnh 5 cm, nặng 2,5 kg'), 'cạnh 5 cm, nặng 2,5 kg');
      expect(typeset('5 mét'), '5 mét');
    });

    test('marks decimal commas in TeX', () {
      expect(decimalCommaTex(r'x = 2,5; A(1, 2)'), r'x = 2{,}5; A(1, 2)');
    });
  });

  group('ExamMarkdown.speak', () {
    test('formulas in words inside the sentence', () {
      expect(
        ExamMarkdown.speak(r'Hàm số $y = x^3$ đồng biến trên $(1; +\infty)$.'),
        'Hàm số y bằng x lập phương đồng biến trên (1; cộng vô cực).',
      );
    });

    test('prices and escaped dollars stay text', () {
      expect(ExamMarkdown.speak(r'Giá $ 5 và \$x$'), r'Giá $ 5 và $x$');
      expect(ExamMarkdown.speak(r'Từ $5 đến $10'), r'Từ $5 đến $10');
    });

    test('raw HTML is text', () {
      expect(ExamMarkdown.speak('<b>đậm</b> <script>x</script>'), '<b>đậm</b> <script>x</script>');
    });
  });

  group('ExamMarkdown', () {
    testWidgets('inline and display math render with spoken labels', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(const ExamMarkdown('Cho \$x^2\$ và **đậm**.\n\n\$\$\n\\frac{1}{2}\n\$\$\n\nSau \$\$a = b\$\$ hết.')),
      );
      expect(find.byType(Math), findsWidgets);
      expect(find.bySemanticsLabel('Cho x bình phương và đậm.'), findsOneWidget);
      expect(find.bySemanticsLabel('phân số 1 trên 2'), findsOneWidget);
      expect(find.bySemanticsLabel('a bằng b'), findsOneWidget, reason: r'inline $$…$$ takes its own line');
      handle.dispose();
    });

    testWidgets('a formula that does not parse shows its source', (tester) async {
      await tester.pumpWidget(harness(const ExamMarkdown(r'Lỗi $\frac{1$ ở đây')));
      expect(tester.takeException(), isNull);
      expect(find.textContaining(r'\frac{1', findRichText: true), findsOneWidget);
    });

    testWidgets('tables and lists', (tester) async {
      await tester.pumpWidget(harness(const ExamMarkdown('| x | \$f(x)\$ |\n|---|---|\n| 1 | 2 |\n\n- một\n- hai')));
      expect(find.byType(Table), findsOneWidget);
      expect(find.text('•'), findsNWidgets(2));
    });

    testWidgets('every text field of the example renders without errors', (tester) async {
      final exam = mathExample();
      final texts = [
        ?exam.instructions,
        for (final p in exam.parts) ...[
          ?p.note,
          for (final q in p.questions) ...[q.stem, ?q.solution],
        ],
        for (final q in exam.questions.whereType<McqQuestion>()) ...q.choices.map((c) => c.text),
        for (final q in exam.questions.whereType<TrueFalseQuestion>()) ...q.statements.map((c) => c.text),
      ];
      await tester.pumpWidget(
        harness(SingleChildScrollView(child: Column(children: [for (final t in texts) ExamMarkdown(t)]))),
      );
      expect(tester.takeException(), isNull);
      // No formula fell back to its source.
      expect(find.textContaining(r'\', findRichText: true), findsNothing);
    });
  });
}
