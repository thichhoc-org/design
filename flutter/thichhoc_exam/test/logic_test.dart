import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_exam/thichhoc_exam.dart';

import 'support/harness.dart';

/// The shared cases of packages/exam-react/src/logic/logic.test.ts, case
/// for case (docs/exam.md §11–12): the React and Flutter renderers must
/// agree on every one.
void main() {
  final exam = mathExample();
  const tf = TrueFalseQuestion(
    id: '1-1',
    n: 1,
    stem: '…',
    statements: [KeyedText('a', ''), KeyedText('b', ''), KeyedText('c', ''), KeyedText('d', '')],
    answer: {'a': true, 'b': true, 'c': false, 'd': true},
  );
  ShortAnswerQuestion sa({String? answer = '-2,5', double? points}) =>
      ShortAnswerQuestion(id: '1-1', n: 1, stem: '…', answer: answer, points: points);
  TrueFalseQuestion tfWith({double? points, Map<String, bool>? answer, int n = 1}) => TrueFalseQuestion(
    id: '1-$n',
    n: n,
    stem: tf.stem,
    statements: tf.statements,
    answer: answer ?? tf.answer,
    points: points,
  );
  TrueFalseAnswer tfa(Map<String, bool> v) => TrueFalseAnswer(v);

  group('keys and status', () {
    test('keys are part-qualified, questions keep paper order', () {
      expect(questionKey(0, 3), '1-3');
      expect(exam.questions.map((q) => q.id), ['1-1', '1-2', '1-3', '1-4', '2-5', '3-6', '4-7']);
      expect(exam.numbersRepeat, isFalse);
      final twice = Exam(title: '', subject: 'Toán', parts: [exam.parts[0], exam.parts[0]]);
      expect(twice.numbersRepeat, isTrue);
    });

    test('a true/false question is answered only when every statement is', () {
      expect(answerStatus(tf, null), AnswerStatus.unanswered);
      expect(answerStatus(tf, tfa({})), AnswerStatus.unanswered);
      expect(answerStatus(tf, tfa({'a': true})), AnswerStatus.partial);
      expect(answerStatus(tf, tfa({'a': true, 'b': false, 'c': true, 'd': false})), AnswerStatus.answered);
    });

    test('whitespace is no answer; an MCQ key outside the choices is no answer', () {
      final mcq = exam.parts[0].questions[0];
      expect(answerStatus(sa(), const TextAnswer('  ')), AnswerStatus.unanswered);
      expect(answerStatus(mcq, const McqAnswer('F')), AnswerStatus.unanswered);
      expect(answerStatus(mcq, const McqAnswer('B')), AnswerStatus.answered);
    });

    test('answeredCount and submitSummary count partial as unanswered', () {
      final answers = {
        '1-1': const McqAnswer('B'),
        '2-5': tfa({'a': true}),
        '3-6': const TextAnswer('4'),
      };
      expect(answeredCount(exam, answers), (answered: 2, total: 7));
      expect(submitSummary(exam, answers, ['1-2', '9-9']), (total: 7, answered: 2, unanswered: 5, flagged: 1));
    });
  });

  group('short answers', () {
    test('normalises decimal point, minus signs, spaces and a leading plus', () {
      expect(normalizeShortAnswer(' -2.5 '), '-2,5');
      expect(normalizeShortAnswer('−2,5'), '-2,5');
      expect(normalizeShortAnswer('+1 000'), '1000');
      expect(normalizeShortAnswer('  Hà   Nội ', charset: AnswerCharset.text), 'hà nội');
    });

    test('validates against answerFormat', () {
      expect(validateShortAnswer(''), isNull);
      expect(validateShortAnswer('-2,5'), isNull);
      expect(validateShortAnswer('-2.5'), isNull);
      expect(validateShortAnswer('12,75'), ShortAnswerProblem.length);
      expect(validateShortAnswer('1/2'), ShortAnswerProblem.charset);
      expect(validateShortAnswer('2-'), ShortAnswerProblem.shape);
      expect(validateShortAnswer('1,2,'), ShortAnswerProblem.shape);
      expect(validateShortAnswer('-'), ShortAnswerProblem.shape);
      expect(validateShortAnswer('12345', const AnswerFormat(cells: 6)), isNull);
      expect(validateShortAnswer('abcde', const AnswerFormat(charset: AnswerCharset.text)), ShortAnswerProblem.length);
      expect(validateShortAnswer('abc', const AnswerFormat(charset: AnswerCharset.text)), isNull);
    });

    test('matches the key and the accepted alternatives in normalised form', () {
      final q = exam.parts[2].questions[0] as ShortAnswerQuestion;
      expect(matchesShortAnswer(q, '4'), isTrue);
      expect(matchesShortAnswer(q, '4,0'), isTrue);
      expect(matchesShortAnswer(q, '4.0'), isTrue);
      expect(matchesShortAnswer(q, '4,00'), isFalse);
      expect(matchesShortAnswer(sa(), '−2.5'), isTrue);
      expect(matchesShortAnswer(sa(), ''), isFalse);
      expect(matchesShortAnswer(sa(answer: null), '1'), isFalse);
    });
  });

  group('2025 scoring', () {
    test('true/false: 0.1 / 0.25 / 0.5 / 1 for 1 / 2 / 3 / 4 right statements', () {
      expect([0, 1, 2, 3, 4].map((c) => trueFalseShare(c, 4)), [0, 0.1, 0.25, 0.5, 1]);
      const all = {'a': true, 'b': true, 'c': false, 'd': true};
      expect(scoreQuestion(tf, tfa(all), subject: 'Toán').earned, 1);
      final three = scoreQuestion(tf, tfa({...all, 'd': false}), subject: 'Toán');
      expect((three.earned, three.status, three.correctStatements), (0.5, QuestionStatus.partial, 3));
      final two = scoreQuestion(tf, tfa({'a': true, 'b': true}), subject: 'Toán');
      expect((two.earned, two.status), (0.25, QuestionStatus.partial));
      expect(scoreQuestion(tf, tfa({'a': true, 'b': false, 'c': true, 'd': false}), subject: 'Toán').earned, 0.1);
      final none = scoreQuestion(tf, tfa({'a': false, 'b': false, 'c': true, 'd': false}), subject: 'Toán');
      expect((none.earned, none.status), (0, QuestionStatus.incorrect));
      final blank = scoreQuestion(tf, null, subject: 'Toán');
      expect((blank.earned, blank.status), (0, QuestionStatus.unanswered));
    });

    test("true/false steps scale with the question's points; other statement counts are proportional", () {
      expect(
        scoreQuestion(tfWith(points: 2), tfa({'a': true, 'b': true, 'c': true, 'd': false}), subject: 'Toán').earned,
        0.5,
      );
      expect(trueFalseShare(2, 3), closeTo(2 / 3, 1e-9));
      expect(trueFalseShare(3, 3), 1);
    });

    test('default points: MCQ 0.25, true/false 1, short answer 0.5 in Toán and 0.25 elsewhere', () {
      final mcq = exam.parts[0].questions[0];
      expect(questionPoints(mcq, subject: 'Toán'), 0.25);
      expect(questionPoints(tf, subject: 'Toán'), 1);
      expect(questionPoints(sa(), subject: 'Toán'), 0.5);
      expect(questionPoints(sa(), subject: 'TOÁN'), 0.5);
      expect(questionPoints(sa(), subject: 'Vật lý'), 0.25);
      expect(questionPoints(sa(points: 1), subject: 'Vật lý'), 1);
    });

    test('essays and keyless questions are ungraded', () {
      final essay = exam.parts[3].questions[0];
      final s = scoreQuestion(essay, const TextAnswer('bài làm'), subject: 'Toán');
      expect((s.status, s.earned, s.max), (QuestionStatus.ungraded, 0, 1));
      expect(
        scoreQuestion(tfWith(answer: {'a': true}), tfa({'a': true}), subject: 'Toán').status,
        QuestionStatus.ungraded,
      );
    });

    test('scores the reference exam per part and in total', () {
      final answers = <String, ExamAnswer>{
        '1-1': const McqAnswer('B'), // right
        '1-2': const McqAnswer('C'), // wrong
        '1-3': const McqAnswer('A'), // right
        // 1-4 unanswered
        '2-5': tfa({'a': true, 'b': true, 'c': true, 'd': true}), // 3 of 4
        '3-6': const TextAnswer('4.0'), // right via accept
        '4-7': const TextAnswer('…'),
      };
      final s = scoreExam(exam, answers);
      expect(s.parts.map((p) => [p.earned, p.max, p.ungradedMax]), [
        [0.5, 1, 0],
        [0.5, 1, 0],
        [0.5, 0.5, 0],
        [0, 0, 1],
      ]);
      expect((s.earned, s.max, s.ungradedMax), (1.5, 2.5, 1));
      expect(s.questions['1-2']?.status, QuestionStatus.incorrect);
      expect(s.questions['1-4']?.status, QuestionStatus.unanswered);
      expect(['1-1', '1-2', '1-4', '2-5', '4-7'].map((k) => s.questions[k]!.isWrong), [false, true, true, true, false]);
    });

    test('sums without binary noise', () {
      final s = scoreExam(
        Exam(
          title: '',
          subject: 'Toán',
          parts: [
            ExamPart(index: 0, label: 'P', questions: [tf, tfWith(n: 2)]),
          ],
        ),
        {
          '1-1': tfa({'a': true, 'b': false, 'c': true, 'd': false}),
          '1-2': tfa({'a': true, 'b': true, 'c': true, 'd': false}),
        },
      );
      expect(s.earned, 0.35); // 0.1 + 0.25
    });

    test('points are written with a decimal comma', () {
      expect(<double>[0.25, 1, 0.1, 1.5, 0.35].map(formatPoints), ['0,25', '1', '0,1', '1,5', '0,35']);
    });
  });

  group('navigator', () {
    test('groups by part with state, flags and current', () {
      final groups = navigatorGroups(
        exam,
        {
          '1-1': const McqAnswer('A'),
          '2-5': tfa({'a': true}),
        },
        flagged: ['1-3'],
        current: '1-2',
      );
      expect(groups.map((g) => g.part.label), ['PHẦN I', 'PHẦN II', 'PHẦN III', 'PHẦN IV']);
      expect(groups[0].items.map((i) => (i.n, i.status, i.flagged, i.current)), [
        (1, AnswerStatus.answered, false, false),
        (2, AnswerStatus.unanswered, false, true),
        (3, AnswerStatus.unanswered, true, false),
        (4, AnswerStatus.unanswered, false, false),
      ]);
      expect(groups[1].items[0].status, AnswerStatus.partial);
    });

    test('steps through the paper or a filtered subset', () {
      expect(stepQuestion(exam, '1-4', 1), '2-5');
      expect(stepQuestion(exam, '1-1', -1), isNull);
      expect(stepQuestion(exam, '4-7', 1), isNull);
      expect(stepQuestion(exam, '1-2', 1, ['1-2', '3-6']), '3-6');
    });
  });

  group('clock', () {
    final start = DateTime.utc(2026, 11, 26, 8);
    const min = Duration(minutes: 1);
    test('counts down in phases', () {
      expect(remainingTime(start, min * 90, start), min * 90);
      expect(timerPhase(remainingTime(start, min * 90, start)), TimerPhase.normal);
      expect(timerPhase(remainingTime(start, min * 90, start.add(min * 80))), TimerPhase.warning);
      expect(
        timerPhase(remainingTime(start, min * 90, start.add(min * 89 + const Duration(milliseconds: 1)))),
        TimerPhase.last,
      );
      expect(remainingTime(start, min * 90, start.add(min * 91)), Duration.zero);
      expect(timerPhase(Duration.zero), TimerPhase.over);
      expect(timerPhase(min * 10 + const Duration(milliseconds: 1)), TimerPhase.normal);
    });

    test('warns once per threshold, the more urgent when both are crossed, never on the first reading', () {
      const ms = Duration(milliseconds: 1);
      expect(crossedWarning(null, min * 5), isNull);
      expect(crossedWarning(min * 10 + ms, min * 10), 10);
      expect(crossedWarning(min * 10, min * 10 - ms * 1000), isNull);
      expect(crossedWarning(min + ms * 500, min - ms * 500), 1);
      expect(crossedWarning(min * 20, ms * 30000), 1);
      expect(crossedWarning(ms * 30000, Duration.zero), isNull);
    });

    test('formats m:ss and h:mm:ss, rounding a countdown up', () {
      expect(formatClock(min * 90), '1:30:00');
      expect(formatClock(min * 59 + const Duration(seconds: 59)), '59:59');
      expect(formatClock(const Duration(milliseconds: 400)), '0:01');
      expect(formatClock(Duration.zero), '0:00');
      expect(formatClock(const Duration(milliseconds: 61900), down: false), '1:01');
    });
  });
}
