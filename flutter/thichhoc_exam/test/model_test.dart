import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_exam/thichhoc_exam.dart';

import 'support/harness.dart';

void main() {
  for (final file in exampleFiles()) {
    test('${file.uri.pathSegments.last} parses and round-trips its keys', () {
      final exam = Exam.parse(file.readAsStringSync());
      expect(exam.parts, isNotEmpty);
      for (final q in exam.questions) {
        expect(q.id, matches(RegExp(r'^\d+-\d+$')));
        expect(q.stem.trim(), isNotEmpty);
        for (final f in q.figures) {
          expect(f.alt.trim(), isNotEmpty);
        }
      }
    });
  }

  test('the Toán 12 example in detail', () {
    final exam = mathExample();
    expect(
      (exam.title, exam.subject, exam.grade, exam.durationMinutes, exam.code),
      ('Đề luyện tập giữa kỳ I', 'Toán', 12, 90, '101'),
    );
    expect(exam.print.duplex, isTrue);
    expect(exam.parts.map((p) => p.label), ['PHẦN I', 'PHẦN II', 'PHẦN III', 'PHẦN IV']);
    expect(exam.questions.map((q) => q.type), [
      QuestionType.mcq,
      QuestionType.mcq,
      QuestionType.mcq,
      QuestionType.mcq,
      QuestionType.trueFalse,
      QuestionType.shortAnswer,
      QuestionType.essay,
    ]);
    final q2 = exam.question('1-2')! as McqQuestion;
    expect(q2.figures.single.placement, FigurePlacement.right);
    expect(q2.figures.single.width, 0.5);
    expect(q2.answer, 'A');
    final q5 = exam.question('2-5')! as TrueFalseQuestion;
    expect(q5.answer, {'a': true, 'b': true, 'c': false, 'd': true});
    final q6 = exam.question('3-6')! as ShortAnswerQuestion;
    expect((q6.answer, q6.format.cells, q6.format.charset), ('4', 4, AnswerCharset.number));
    expect(q6.accept, ['4,0']);
    final q7 = exam.question('4-7')! as EssayQuestion;
    expect(q7.subparts.map((s) => (s.key, s.points)), [('a', 0.5), ('b', 0.5)]);
    expect(q7.answerLines, 8);
  });

  group('rejects documents outside the format', () {
    Map<String, Object?> base() => jsonDecode(_minimal) as Map<String, Object?>;

    void rejects(String why, void Function(Map<String, Object?> doc) change, String path) {
      test(why, () {
        final doc = base();
        change(doc);
        expect(() => Exam.fromJson(doc), throwsA(isA<ExamFormatException>().having((e) => e.path, 'path', path)));
      });
    }

    Map<String, Object?> q(Map<String, Object?> doc) =>
        (((doc['parts']! as List).first as Map<String, Object?>)['questions']! as List).first as Map<String, Object?>;

    test('the minimal document parses', () => expect(Exam.fromJson(base()).questions, hasLength(1)));
    rejects('wrong version', (d) => d['version'] = 2, r'$.version');
    rejects('unknown top-level key', (d) => d['colour'] = 'red', r'$.colour');
    rejects('missing title', (d) => d.remove('title'), r'$.title');
    rejects('no parts', (d) => d['parts'] = <Object?>[], r'$.parts');
    rejects('unknown question type', (d) => q(d)['type'] = 'matching', r'$.parts[0].questions[0].type');
    rejects('mcq without choices', (d) => q(d).remove('choices'), r'$.parts[0].questions[0].choices');
    rejects('mcq answer outside the choices', (d) => q(d)['answer'] = 'E', r'$.parts[0].questions[0].answer');
    rejects('duplicate choice key', (d) {
      (q(d)['choices']! as List)[1] = {'key': 'A', 'text': 'x'};
    }, r'$.parts[0].questions[0].choices[1].key');
    rejects('figure without alt', (d) {
      q(d)['figures'] = [
        {'src': 'a.svg', 'alt': ' '},
      ];
    }, r'$.parts[0].questions[0].figures[0].alt');
    rejects('bad exam code', (d) => d['code'] = 'mã đề', r'$.code');
  });

  test('numbers that restart per part keep distinct ids', () {
    final doc = jsonDecode(_minimal) as Map<String, Object?>;
    final part = (doc['parts']! as List).first;
    doc['parts'] = [part, part];
    final exam = Exam.fromJson(doc);
    expect(exam.questions.map((q) => q.id), ['1-1', '2-1']);
    expect(exam.numbersRepeat, isTrue);
  });
}

const _minimal = '''
{
  "version": 1,
  "title": "Đề",
  "subject": "Toán",
  "parts": [
    {
      "label": "PHẦN I",
      "questions": [
        {
          "n": 1,
          "type": "mcq",
          "stem": "Chọn",
          "choices": [{ "key": "A", "text": "1" }, { "key": "B", "text": "2" }],
          "answer": "A"
        }
      ]
    }
  ]
}
''';
