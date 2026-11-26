/// The exam UI for Flutter — the screen renderer of `packages/exam`
/// (docs/exam.md §5, §8, §9), built on thichhoc_ui. Same behaviour and
/// API shape as React's `@thichhoc-org/exam-react`.
///
/// ```dart
/// final exam = Exam.parse(json);
/// ExamView(
///   exam: exam,
///   mode: ExamMode.exam,
///   answers: answers,                       // the app owns and saves these
///   onAnswer: (id, a) => setState(() => a == null ? answers.remove(id) : answers[id] = a),
///   onSubmit: submit,
///   startedAt: attempt.startedAt,
/// );
/// ```
library;

export 'src/answers.dart';
export 'src/markdown/exam_markdown.dart' show ExamMarkdown;
export 'src/markdown/tex_speech.dart' show texToSpeech;
export 'src/markdown/typeset.dart' show decimalCommaTex, typeset;
export 'src/model.dart';
export 'src/navigation.dart';
export 'src/scope.dart';
export 'src/scoring.dart';
export 'src/short_answer.dart';
export 'src/strings.dart';
export 'src/timer.dart';
export 'src/widgets/answer_controls.dart';
export 'src/widgets/chrome.dart';
export 'src/widgets/exam_view.dart';
export 'src/widgets/figure.dart';
export 'src/widgets/question_card.dart';
