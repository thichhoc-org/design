import 'package:flutter/widgets.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// The built-in strings of the exam UI, per locale — the same keys as
/// React's `ExamStrings` (packages/exam-react/src/strings.ts; `true` and
/// `false` are [trueLabel] / [falseLabel] here). Chosen by the theme's
/// locale (`context.th.locale`) and overridable through `ExamView.strings`.
/// `{name}` placeholders are filled by [fill].
@immutable
class ExamStrings {
  const ExamStrings({
    required this.question,
    required this.questionInPart,
    required this.choiceLabel,
    required this.statementLabel,
    required this.trueLabel,
    required this.falseLabel,
    required this.shortAnswerField,
    required this.shortAnswerLabel,
    required this.toggleSign,
    required this.shortAnswerHint,
    required this.shortAnswerTextHint,
    required this.errorCharset,
    required this.errorShape,
    required this.errorLength,
    required this.essayField,
    required this.essayLabel,
    required this.points,
    required this.flagLabel,
    required this.flag,
    required this.flagged,
    required this.check,
    required this.showSolution,
    required this.hideSolution,
    required this.solution,
    required this.noSolution,
    required this.correct,
    required this.wrong,
    required this.partial,
    required this.unanswered,
    required this.ungraded,
    required this.yourPick,
    required this.correctAnswer,
    required this.yourAnswer,
    required this.noAnswer,
    required this.accepted,
    required this.earned,
    required this.statementsCorrect,
    required this.navigator,
    required this.statusAnswered,
    required this.statusUnanswered,
    required this.statusPartial,
    required this.statusFlagged,
    required this.legendCurrent,
    required this.answeredCount,
    required this.timeLeft,
    required this.timeElapsed,
    required this.minutesLeft,
    required this.timeUp,
    required this.saving,
    required this.saved,
    required this.saveError,
    required this.submit,
    required this.submitTitle,
    required this.submitUnanswered,
    required this.submitFlagged,
    required this.submitAllAnswered,
    required this.submitTimeLeft,
    required this.submitFinal,
    required this.keepWorking,
    required this.previous,
    required this.next,
    required this.score,
    required this.scoreByPart,
    required this.ungradedNote,
    required this.filterLabel,
    required this.filterAll,
    required this.filterWrong,
    required this.noWrong,
    required this.instructions,
    required this.subject,
    required this.grade,
    required this.duration,
    required this.code,
    required this.schoolYear,
    required this.subpart,
  });

  /// "Câu {n}" — the question label.
  final String question;

  /// Used instead of `question` in labels when a part restarts its numbering: "{part}, câu {n}".
  final String questionInPart;

  /// Accessible name prefix of a choice: "{question}, phương án {key}".
  final String choiceLabel;

  /// Accessible name of a statement's Đúng/Sai group: "{question}, ý {key}".
  final String statementLabel;

  final String trueLabel;

  final String falseLabel;

  /// Visible label of the short-answer field.
  final String shortAnswerField;

  /// Accessible name of the short-answer field: "{question}, câu trả lời".
  final String shortAnswerLabel;

  /// The button that flips the sign of a numeric answer (phone number pads often lack "-").
  final String toggleSign;

  /// Hint under a numeric short-answer field.
  final String shortAnswerHint;

  /// Hint under a text short-answer field: "Tối đa {cells} ký tự".
  final String shortAnswerTextHint;

  final String errorCharset;

  final String errorShape;

  /// "Tối đa {cells} ký tự."
  final String errorLength;

  /// Visible label of the essay field.
  final String essayField;

  /// Accessible name of the essay field: "{question}, bài làm".
  final String essayLabel;

  /// "{points} điểm"
  final String points;

  /// Accessible name of the flag toggle: "{question}, đánh dấu để xem lại".
  final String flagLabel;

  final String flag;

  final String flagged;

  final String check;

  final String showSolution;

  final String hideSolution;

  final String solution;

  final String noSolution;

  /// Review marks.
  final String correct;

  final String wrong;

  final String partial;

  final String unanswered;

  final String ungraded;

  /// The student's pick in review.
  final String yourPick;

  /// The correct choice / value in review.
  final String correctAnswer;

  final String yourAnswer;

  final String noAnswer;

  final String accepted;

  /// "{points}/{max} điểm"
  final String earned;

  /// "Đúng {correct}/{total} ý"
  final String statementsCorrect;

  /// Navigator.
  final String navigator;

  final String statusAnswered;

  final String statusUnanswered;

  final String statusPartial;

  final String statusFlagged;

  final String legendCurrent;

  /// Top bar: "Đã làm {answered}/{total} câu".
  final String answeredCount;

  final String timeLeft;

  final String timeElapsed;

  /// "Còn {minutes} phút"
  final String minutesLeft;

  final String timeUp;

  final String saving;

  final String saved;

  final String saveError;

  final String submit;

  final String submitTitle;

  /// "Còn {count} câu chưa trả lời."
  final String submitUnanswered;

  /// "{count} câu đang đánh dấu để xem lại."
  final String submitFlagged;

  final String submitAllAnswered;

  /// "Vẫn còn {time}. Nộp rồi thì không sửa được nữa."
  final String submitTimeLeft;

  final String submitFinal;

  final String keepWorking;

  final String previous;

  final String next;

  final String score;

  final String scoreByPart;

  /// "{points} điểm tự luận chấm sau."
  final String ungradedNote;

  final String filterLabel;

  final String filterAll;

  /// "Câu sai ({count})"
  final String filterWrong;

  final String noWrong;

  final String instructions;

  /// "Môn {subject}"
  final String subject;

  /// "Lớp {grade}"
  final String grade;

  /// "Thời gian: {minutes} phút"
  final String duration;

  /// "Mã đề {code}"
  final String code;

  /// "Năm học {year}"
  final String schoolYear;

  /// "Ý {key}" — an essay subpart.
  final String subpart;

  /// Tiếng Việt.
  static const vi = ExamStrings(
    question: 'Câu {n}',
    questionInPart: '{part}, câu {n}',
    choiceLabel: '{question}, phương án {key}',
    statementLabel: '{question}, ý {key}',
    trueLabel: 'Đúng',
    falseLabel: 'Sai',
    shortAnswerField: 'Câu trả lời',
    shortAnswerLabel: '{question}, câu trả lời',
    toggleSign: 'Đổi dấu',
    shortAnswerHint: 'Ví dụ: -2,5',
    shortAnswerTextHint: 'Tối đa {cells} ký tự',
    errorCharset: 'Chỉ dùng chữ số, dấu trừ (-) và dấu phẩy (,).',
    errorShape: 'Chưa đúng dạng số. Ví dụ: -2,5',
    errorLength: 'Tối đa {cells} ký tự.',
    essayField: 'Bài làm',
    essayLabel: '{question}, bài làm',
    points: '{points} điểm',
    flagLabel: '{question}, đánh dấu để xem lại',
    flag: 'Đánh dấu',
    flagged: 'Đã đánh dấu',
    check: 'Kiểm tra',
    showSolution: 'Xem lời giải',
    hideSolution: 'Ẩn lời giải',
    solution: 'Lời giải',
    noSolution: 'Câu này chưa có lời giải.',
    correct: 'Đúng',
    wrong: 'Sai',
    partial: 'Đúng một phần',
    unanswered: 'Chưa trả lời',
    ungraded: 'Không chấm tự động',
    yourPick: 'Bạn chọn',
    correctAnswer: 'Đáp án',
    yourAnswer: 'Bạn trả lời',
    noAnswer: '(để trống)',
    accepted: 'Cũng chấp nhận',
    earned: '{points}/{max} điểm',
    statementsCorrect: 'Đúng {correct}/{total} ý',
    navigator: 'Danh sách câu',
    statusAnswered: 'đã trả lời',
    statusUnanswered: 'chưa trả lời',
    statusPartial: 'trả lời chưa đủ',
    statusFlagged: 'đã đánh dấu',
    legendCurrent: 'Đang xem',
    answeredCount: 'Đã làm {answered}/{total} câu',
    timeLeft: 'Thời gian còn lại',
    timeElapsed: 'Thời gian đã làm',
    minutesLeft: 'Còn {minutes} phút',
    timeUp: 'Hết giờ',
    saving: 'Đang lưu…',
    saved: 'Đã lưu',
    saveError: 'Chưa lưu được',
    submit: 'Nộp bài',
    submitTitle: 'Nộp bài?',
    submitUnanswered: 'Còn {count} câu chưa trả lời.',
    submitFlagged: '{count} câu đang đánh dấu để xem lại.',
    submitAllAnswered: 'Bạn đã trả lời tất cả các câu.',
    submitTimeLeft: 'Vẫn còn {time}. Nộp rồi thì không sửa được nữa.',
    submitFinal: 'Nộp bài',
    keepWorking: 'Làm tiếp',
    previous: 'Câu trước',
    next: 'Câu sau',
    score: 'Điểm',
    scoreByPart: 'Điểm từng phần',
    ungradedNote: '{points} điểm tự luận chấm sau.',
    filterLabel: 'Lọc câu hỏi',
    filterAll: 'Tất cả',
    filterWrong: 'Câu sai ({count})',
    noWrong: 'Không có câu sai.',
    instructions: 'Lưu ý',
    subject: 'Môn {subject}',
    grade: 'Lớp {grade}',
    duration: 'Thời gian: {minutes} phút',
    code: 'Mã đề {code}',
    schoolYear: 'Năm học {year}',
    subpart: 'Ý {key}',
  );

  /// English.
  static const en = ExamStrings(
    question: 'Question {n}',
    questionInPart: '{part}, question {n}',
    choiceLabel: '{question}, option {key}',
    statementLabel: '{question}, statement {key}',
    trueLabel: 'True',
    falseLabel: 'False',
    shortAnswerField: 'Your answer',
    shortAnswerLabel: '{question}, your answer',
    toggleSign: 'Toggle sign',
    shortAnswerHint: 'For example: -2,5',
    shortAnswerTextHint: 'At most {cells} characters',
    errorCharset: 'Use digits, a minus sign (-) and a decimal comma (,) only.',
    errorShape: 'Not a number yet. For example: -2,5',
    errorLength: 'At most {cells} characters.',
    essayField: 'Your work',
    essayLabel: '{question}, your work',
    points: '{points} points',
    flagLabel: '{question}, flag for review',
    flag: 'Flag',
    flagged: 'Flagged',
    check: 'Check',
    showSolution: 'Show solution',
    hideSolution: 'Hide solution',
    solution: 'Solution',
    noSolution: 'No solution for this question yet.',
    correct: 'Correct',
    wrong: 'Wrong',
    partial: 'Partly correct',
    unanswered: 'Not answered',
    ungraded: 'Not marked automatically',
    yourPick: 'Your pick',
    correctAnswer: 'Key',
    yourAnswer: 'Your answer',
    noAnswer: '(blank)',
    accepted: 'Also accepted',
    earned: '{points}/{max} points',
    statementsCorrect: '{correct}/{total} statements right',
    navigator: 'Questions',
    statusAnswered: 'answered',
    statusUnanswered: 'not answered',
    statusPartial: 'partly answered',
    statusFlagged: 'flagged',
    legendCurrent: 'Current',
    answeredCount: '{answered}/{total} answered',
    timeLeft: 'Time left',
    timeElapsed: 'Time spent',
    minutesLeft: '{minutes} min left',
    timeUp: 'Time is up',
    saving: 'Saving…',
    saved: 'Saved',
    saveError: 'Not saved',
    submit: 'Submit',
    submitTitle: 'Submit?',
    submitUnanswered: '{count} questions are not answered.',
    submitFlagged: '{count} questions are flagged for review.',
    submitAllAnswered: 'You answered every question.',
    submitTimeLeft: '{time} left. You cannot change your answers after submitting.',
    submitFinal: 'Submit',
    keepWorking: 'Keep working',
    previous: 'Previous',
    next: 'Next',
    score: 'Score',
    scoreByPart: 'Score by part',
    ungradedNote: '{points} essay points are marked later.',
    filterLabel: 'Filter questions',
    filterAll: 'All',
    filterWrong: 'Wrong ({count})',
    noWrong: 'No wrong answers.',
    instructions: 'Instructions',
    subject: '{subject}',
    grade: 'Grade {grade}',
    duration: 'Time: {minutes} minutes',
    code: 'Code {code}',
    schoolYear: 'School year {year}',
    subpart: 'Part {key}',
  );

  /// The built-in table for [locale].
  static ExamStrings of(ThLocale locale) => switch (locale) {
    ThLocale.vi => vi,
    ThLocale.en => en,
  };

  /// The table for [context]'s theme locale.
  static ExamStrings resolve(BuildContext context) => of(context.th.locale);

  /// This table with single strings replaced.
  ExamStrings copyWith({
    String? question,
    String? questionInPart,
    String? choiceLabel,
    String? statementLabel,
    String? trueLabel,
    String? falseLabel,
    String? shortAnswerField,
    String? shortAnswerLabel,
    String? toggleSign,
    String? shortAnswerHint,
    String? shortAnswerTextHint,
    String? errorCharset,
    String? errorShape,
    String? errorLength,
    String? essayField,
    String? essayLabel,
    String? points,
    String? flagLabel,
    String? flag,
    String? flagged,
    String? check,
    String? showSolution,
    String? hideSolution,
    String? solution,
    String? noSolution,
    String? correct,
    String? wrong,
    String? partial,
    String? unanswered,
    String? ungraded,
    String? yourPick,
    String? correctAnswer,
    String? yourAnswer,
    String? noAnswer,
    String? accepted,
    String? earned,
    String? statementsCorrect,
    String? navigator,
    String? statusAnswered,
    String? statusUnanswered,
    String? statusPartial,
    String? statusFlagged,
    String? legendCurrent,
    String? answeredCount,
    String? timeLeft,
    String? timeElapsed,
    String? minutesLeft,
    String? timeUp,
    String? saving,
    String? saved,
    String? saveError,
    String? submit,
    String? submitTitle,
    String? submitUnanswered,
    String? submitFlagged,
    String? submitAllAnswered,
    String? submitTimeLeft,
    String? submitFinal,
    String? keepWorking,
    String? previous,
    String? next,
    String? score,
    String? scoreByPart,
    String? ungradedNote,
    String? filterLabel,
    String? filterAll,
    String? filterWrong,
    String? noWrong,
    String? instructions,
    String? subject,
    String? grade,
    String? duration,
    String? code,
    String? schoolYear,
    String? subpart,
  }) => ExamStrings(
    question: question ?? this.question,
    questionInPart: questionInPart ?? this.questionInPart,
    choiceLabel: choiceLabel ?? this.choiceLabel,
    statementLabel: statementLabel ?? this.statementLabel,
    trueLabel: trueLabel ?? this.trueLabel,
    falseLabel: falseLabel ?? this.falseLabel,
    shortAnswerField: shortAnswerField ?? this.shortAnswerField,
    shortAnswerLabel: shortAnswerLabel ?? this.shortAnswerLabel,
    toggleSign: toggleSign ?? this.toggleSign,
    shortAnswerHint: shortAnswerHint ?? this.shortAnswerHint,
    shortAnswerTextHint: shortAnswerTextHint ?? this.shortAnswerTextHint,
    errorCharset: errorCharset ?? this.errorCharset,
    errorShape: errorShape ?? this.errorShape,
    errorLength: errorLength ?? this.errorLength,
    essayField: essayField ?? this.essayField,
    essayLabel: essayLabel ?? this.essayLabel,
    points: points ?? this.points,
    flagLabel: flagLabel ?? this.flagLabel,
    flag: flag ?? this.flag,
    flagged: flagged ?? this.flagged,
    check: check ?? this.check,
    showSolution: showSolution ?? this.showSolution,
    hideSolution: hideSolution ?? this.hideSolution,
    solution: solution ?? this.solution,
    noSolution: noSolution ?? this.noSolution,
    correct: correct ?? this.correct,
    wrong: wrong ?? this.wrong,
    partial: partial ?? this.partial,
    unanswered: unanswered ?? this.unanswered,
    ungraded: ungraded ?? this.ungraded,
    yourPick: yourPick ?? this.yourPick,
    correctAnswer: correctAnswer ?? this.correctAnswer,
    yourAnswer: yourAnswer ?? this.yourAnswer,
    noAnswer: noAnswer ?? this.noAnswer,
    accepted: accepted ?? this.accepted,
    earned: earned ?? this.earned,
    statementsCorrect: statementsCorrect ?? this.statementsCorrect,
    navigator: navigator ?? this.navigator,
    statusAnswered: statusAnswered ?? this.statusAnswered,
    statusUnanswered: statusUnanswered ?? this.statusUnanswered,
    statusPartial: statusPartial ?? this.statusPartial,
    statusFlagged: statusFlagged ?? this.statusFlagged,
    legendCurrent: legendCurrent ?? this.legendCurrent,
    answeredCount: answeredCount ?? this.answeredCount,
    timeLeft: timeLeft ?? this.timeLeft,
    timeElapsed: timeElapsed ?? this.timeElapsed,
    minutesLeft: minutesLeft ?? this.minutesLeft,
    timeUp: timeUp ?? this.timeUp,
    saving: saving ?? this.saving,
    saved: saved ?? this.saved,
    saveError: saveError ?? this.saveError,
    submit: submit ?? this.submit,
    submitTitle: submitTitle ?? this.submitTitle,
    submitUnanswered: submitUnanswered ?? this.submitUnanswered,
    submitFlagged: submitFlagged ?? this.submitFlagged,
    submitAllAnswered: submitAllAnswered ?? this.submitAllAnswered,
    submitTimeLeft: submitTimeLeft ?? this.submitTimeLeft,
    submitFinal: submitFinal ?? this.submitFinal,
    keepWorking: keepWorking ?? this.keepWorking,
    previous: previous ?? this.previous,
    next: next ?? this.next,
    score: score ?? this.score,
    scoreByPart: scoreByPart ?? this.scoreByPart,
    ungradedNote: ungradedNote ?? this.ungradedNote,
    filterLabel: filterLabel ?? this.filterLabel,
    filterAll: filterAll ?? this.filterAll,
    filterWrong: filterWrong ?? this.filterWrong,
    noWrong: noWrong ?? this.noWrong,
    instructions: instructions ?? this.instructions,
    subject: subject ?? this.subject,
    grade: grade ?? this.grade,
    duration: duration ?? this.duration,
    code: code ?? this.code,
    schoolYear: schoolYear ?? this.schoolYear,
    subpart: subpart ?? this.subpart,
  );
}

/// Fills `{name}` placeholders: `fill('Câu {n}', {'n': 3})` → `Câu 3`.
/// Unknown names stay as written.
String fill(String template, Map<String, Object> values) =>
    template.replaceAllMapped(RegExp(r'\{(\w+)\}'), (m) => values.containsKey(m[1]) ? '${values[m[1]]}' : m[0]!);
