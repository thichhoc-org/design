/// The exam document of `packages/exam/schema/exam.schema.json`, parsed.
///
/// Hand-written rather than generated: the schema is small, and the parser
/// checks what the renderers rely on (required fields, the per-type fields,
/// figure `alt`) with messages that point at the offending path. Unknown
/// top-level keys are rejected like the schema's `additionalProperties:
/// false`. `test/model_test.dart` parses every file in
/// `packages/exam/examples/`.
library;

import 'dart:convert';

import 'package:flutter/foundation.dart';

/// The key a question's answer is stored under: `"<part number>-<n>"`.
String questionKey(int partIndex, int n) => '${partIndex + 1}-$n';

/// A document that does not follow the exam format.
class ExamFormatException implements Exception {
  const ExamFormatException(this.path, this.message);

  /// Where in the document, e.g. `parts[1].questions[0].statements`.
  final String path;
  final String message;

  @override
  String toString() => 'ExamFormatException at $path: $message';
}

/// The four question types of the 2025 format (docs/exam.md §5).
enum QuestionType {
  /// Trắc nghiệm nhiều phương án (Phần I).
  mcq('mcq'),

  /// Đúng/sai (Phần II).
  trueFalse('true_false'),

  /// Trả lời ngắn (Phần III).
  shortAnswer('short_answer'),

  /// Tự luận.
  essay('essay');

  const QuestionType(this.json);

  /// The `type` value in the document.
  final String json;
}

/// `figure`: an image beside or under a stem. The UI never loads [src]
/// itself — the app's `figureBuilder` does.
@immutable
class ExamFigure {
  const ExamFigure({
    required this.src,
    required this.alt,
    this.caption,
    this.placement = FigurePlacement.below,
    this.width,
  });

  /// An https URL or a path relative to the exam file.
  final String src;

  /// What the figure shows, for screen readers. Never empty.
  final String alt;

  /// e.g. "Hình 1".
  final String? caption;
  final FigurePlacement placement;

  /// Share of the text width (0–1]; `right` figures at most 0.6.
  final double? width;
}

/// Where a figure sits relative to its stem.
enum FigurePlacement { below, right }

/// An MCQ choice or a true/false statement: a key and Markdown text.
@immutable
class KeyedText {
  const KeyedText(this.key, this.text);

  /// `A`–`F` for choices, `a`–`f` for statements.
  final String key;

  /// Markdown + TeX.
  final String text;
}

/// An essay sub-part, printed `a)`.
@immutable
class EssaySubpart {
  const EssaySubpart({required this.key, required this.text, this.points});

  final String key;
  final String text;
  final double? points;
}

/// `answerFormat` of a short-answer question.
@immutable
class AnswerFormat {
  const AnswerFormat({this.cells = 4, this.charset = AnswerCharset.number});

  /// Character cells on the answer sheet: the longest answer allowed.
  final int cells;
  final AnswerCharset charset;
}

/// What a short answer may contain.
enum AnswerCharset {
  /// Digits, `-` and `,`.
  number,

  /// Any text.
  text,
}

/// One question. [id] keys it in the `answers` map.
@immutable
sealed class Question {
  const Question({
    required this.id,
    required this.n,
    required this.stem,
    this.figures = const [],
    this.points,
    this.solution,
  });

  /// The key of this question in `answers`, `flagged`…:
  /// `"<part number>-<n>"`, e.g. `"1-3"` for Câu 3 of Phần I — the same as
  /// React's `questionKey()`. Part-qualified because a part may restart its
  /// numbering at 1, so `n` alone is not unique.
  final String id;

  /// The `Câu` number.
  final int n;

  /// Markdown + TeX.
  final String stem;
  final List<ExamFigure> figures;

  /// Points as written in the document; see `scoring.dart` for the defaults.
  final double? points;

  /// Lời giải (Markdown + TeX).
  final String? solution;

  QuestionType get type;
}

/// `mcq`: pick one of [choices].
final class McqQuestion extends Question {
  const McqQuestion({
    required super.id,
    required super.n,
    required super.stem,
    required this.choices,
    this.answer,
    super.figures,
    super.points,
    super.solution,
  });

  final List<KeyedText> choices;

  /// The correct key; null when the document has no key.
  final String? answer;

  @override
  QuestionType get type => QuestionType.mcq;
}

/// `true_false`: Đúng or Sai for each of [statements].
final class TrueFalseQuestion extends Question {
  const TrueFalseQuestion({
    required super.id,
    required super.n,
    required super.stem,
    required this.statements,
    this.answer,
    super.figures,
    super.points,
    super.solution,
  });

  final List<KeyedText> statements;

  /// Statement key → true (Đúng) / false (Sai); null without a key.
  final Map<String, bool>? answer;

  @override
  QuestionType get type => QuestionType.trueFalse;
}

/// `short_answer`: a number or a short string.
final class ShortAnswerQuestion extends Question {
  const ShortAnswerQuestion({
    required super.id,
    required super.n,
    required super.stem,
    this.answer,
    this.accept = const [],
    this.format = const AnswerFormat(),
    super.figures,
    super.points,
    super.solution,
  });

  /// The key as the student must write it, e.g. `-2,5`.
  final String? answer;

  /// Other accepted answers.
  final List<String> accept;
  final AnswerFormat format;

  @override
  QuestionType get type => QuestionType.shortAnswer;
}

/// `essay`: written work, not marked by the renderer.
final class EssayQuestion extends Question {
  const EssayQuestion({
    required super.id,
    required super.n,
    required super.stem,
    this.subparts = const [],
    this.answerLines,
    super.figures,
    super.points,
    super.solution,
  });

  final List<EssaySubpart> subparts;

  /// Ruled lines on paper (print only).
  final int? answerLines;

  @override
  QuestionType get type => QuestionType.essay;
}

/// `PHẦN I`, `PHẦN II`…
@immutable
class ExamPart {
  const ExamPart({required this.index, required this.label, required this.questions, this.heading, this.note});

  /// 0-based position in [Exam.parts].
  final int index;

  /// e.g. `PHẦN I`.
  final String label;
  final String? heading;

  /// Scoring note (Markdown).
  final String? note;
  final List<Question> questions;
}

/// `print` options (used by the print renderer; kept for completeness).
@immutable
class ExamPrintOptions {
  const ExamPrintOptions({this.candidateLine = true, this.answerSheet = false, this.duplex = false});

  final bool candidateLine;
  final bool answerSheet;
  final bool duplex;
}

/// One exam paper.
@immutable
class Exam {
  const Exam({
    required this.title,
    required this.subject,
    required this.parts,
    this.version = 1,
    this.id,
    this.issuer = 'Đề luyện tập',
    this.grade,
    this.examType,
    this.schoolYear,
    this.durationMinutes,
    this.durationNote,
    this.code,
    this.instructions,
    this.print = const ExamPrintOptions(),
  });

  final int version;
  final String? id;

  /// Who set the paper: a school, "Đề luyện tập", "Đề thi thử" (docs/exam.md §1).
  final String issuer;
  final String title;

  /// Môn, e.g. "Toán".
  final String subject;
  final int? grade;

  /// Same keys as thichhoc-exam-web EXAM_TYPES.
  final String? examType;
  final String? schoolYear;
  final int? durationMinutes;
  final String? durationNote;

  /// Mã đề.
  final String? code;

  /// The "Lưu ý" box (Markdown).
  final String? instructions;
  final ExamPrintOptions print;
  final List<ExamPart> parts;

  /// Every question in paper order.
  List<Question> get questions => [for (final p in parts) ...p.questions];

  /// The question with [id], or null.
  Question? question(String id) {
    for (final p in parts) {
      for (final q in p.questions) {
        if (q.id == id) return q;
      }
    }
    return null;
  }

  /// The part that holds [question].
  ExamPart partOf(Question question) => parts.firstWhere((p) => p.questions.contains(question));

  /// Whether two questions share a number, so labels must name the part
  /// too ("PHẦN II, câu 1").
  bool get numbersRepeat {
    final seen = <int>{};
    for (final q in questions) {
      if (!seen.add(q.n)) return true;
    }
    return false;
  }

  /// Parses a JSON string. Throws [ExamFormatException] (or
  /// [FormatException] for broken JSON).
  static Exam parse(String json) => Exam.fromJson(jsonDecode(json));

  /// Parses a decoded JSON document.
  factory Exam.fromJson(Object? json) => _Reader(json, r'$').exam();
}

const _topKeys = {
  r'$schema',
  'version',
  'id',
  'issuer',
  'title',
  'subject',
  'grade',
  'examType',
  'schoolYear',
  'durationMinutes',
  'durationNote',
  'code',
  'instructions',
  'print',
  'parts',
};
const _examTypes = {
  'hsg',
  'tuyen_sinh_10',
  'thi_thu',
  'minh_hoa',
  'tot_nghiep_thpt',
  'giua_ki',
  'cuoi_ki',
  'kscl',
  'on_tap',
  'kiem_tra',
  'khac',
};

/// A cursor over one JSON object, with typed getters that throw at [path].
class _Reader {
  _Reader(Object? value, this.path) : map = _object(value, path);

  final String path;
  final Map<String, Object?> map;

  static Map<String, Object?> _object(Object? v, String path) {
    if (v is Map<String, Object?>) return v;
    if (v is Map) return v.cast<String, Object?>();
    throw ExamFormatException(path, 'expected an object');
  }

  Never fail(String key, String message) => throw ExamFormatException('$path.$key', message);

  void only(Set<String> keys) {
    for (final k in map.keys) {
      if (!keys.contains(k)) fail(k, 'unknown property');
    }
  }

  T? _opt<T>(String key, String type) {
    final v = map[key];
    if (v == null) return null;
    if (v is T) return v as T;
    fail(key, 'expected $type');
  }

  String? str(String key) => _opt<String>(key, 'a string');
  String reqStr(String key) => str(key) ?? fail(key, 'required');

  int? integer(String key, {int? min, int? max}) {
    final v = map[key];
    if (v == null) return null;
    if (v is! num || v != v.roundToDouble()) fail(key, 'expected an integer');
    final i = v.toInt();
    if ((min != null && i < min) || (max != null && i > max)) fail(key, 'out of range');
    return i;
  }

  double? number(String key, {bool positive = false}) {
    final v = _opt<num>(key, 'a number')?.toDouble();
    if (v != null && positive && v <= 0) fail(key, 'must be greater than 0');
    return v;
  }

  bool? boolean(String key) => _opt<bool>(key, 'a boolean');

  List<Object?> list(String key, {int min = 0, int? max}) {
    final v = map[key];
    if (v == null) return const [];
    if (v is! List) fail(key, 'expected an array');
    if (v.length < min || (max != null && v.length > max)) {
      fail(key, 'expected ${max == null ? 'at least $min' : '$min–$max'} items');
    }
    return v;
  }

  List<_Reader> objects(String key, {int min = 0, int? max}) => [
    for (final (i, o) in list(key, min: min, max: max).indexed) _Reader(o, '$path.$key[$i]'),
  ];

  Exam exam() {
    only(_topKeys);
    if (map['version'] != 1) fail('version', 'must be 1');
    final type = str('examType');
    if (type != null && !_examTypes.contains(type)) fail('examType', 'unknown exam type "$type"');
    final year = str('schoolYear');
    if (year != null && !RegExp(r'^\d{4}-\d{4}$').hasMatch(year)) fail('schoolYear', 'expected "YYYY-YYYY"');
    final code = str('code');
    if (code != null && !RegExp(r'^[0-9A-Za-z-]{1,8}$').hasMatch(code)) fail('code', 'expected 1–8 of [0-9A-Za-z-]');
    final printOptions = map['print'] == null ? null : _Reader(map['print'], '$path.print');
    printOptions?.only(const {'candidateLine', 'answerSheet', 'duplex'});

    final parts = objects('parts', min: 1);
    if (parts.isEmpty) fail('parts', 'required');
    final raw = [for (final (i, p) in parts.indexed) p._part(i)];
    return Exam(
      version: 1,
      id: str('id'),
      issuer: str('issuer') ?? 'Đề luyện tập',
      title: reqStr('title'),
      subject: reqStr('subject'),
      grade: integer('grade', min: 1, max: 12),
      examType: type,
      schoolYear: year,
      durationMinutes: integer('durationMinutes', min: 1),
      durationNote: str('durationNote'),
      code: code,
      instructions: str('instructions'),
      print: ExamPrintOptions(
        candidateLine: printOptions?.boolean('candidateLine') ?? true,
        answerSheet: printOptions?.boolean('answerSheet') ?? false,
        duplex: printOptions?.boolean('duplex') ?? false,
      ),
      parts: [
        for (final (i, (part, questions)) in raw.indexed)
          ExamPart(
            index: i,
            label: part.reqStr('label'),
            heading: part.str('heading'),
            note: part.str('note'),
            questions: [for (final q in questions) q._question(questionKey(i, q.integer('n')!))],
          ),
      ],
    );
  }

  (_Reader, List<_Reader>) _part(int i) {
    only(const {'label', 'heading', 'note', 'questions'});
    reqStr('label');
    final qs = objects('questions', min: 1);
    if (qs.isEmpty) fail('questions', 'required');
    for (final q in qs) {
      if (q.integer('n', min: 1) == null) q.fail('n', 'required');
    }
    return (this, qs);
  }

  ExamFigure _figure() {
    only(const {'src', 'alt', 'caption', 'placement', 'width'});
    final alt = reqStr('alt');
    if (alt.trim().isEmpty) fail('alt', 'a figure needs alt text');
    final placement = switch (str('placement')) {
      null || 'below' => FigurePlacement.below,
      'right' => FigurePlacement.right,
      final p => fail('placement', 'unknown placement "$p"'),
    };
    final width = number('width', positive: true);
    if (width != null && width > 1) fail('width', 'at most 1');
    return ExamFigure(src: reqStr('src'), alt: alt, caption: str('caption'), placement: placement, width: width);
  }

  List<KeyedText> _keyed(String key, Set<String> keys) {
    final items = objects(key, min: 2, max: 6);
    if (items.isEmpty) fail(key, 'required');
    final seen = <String>{};
    return [
      for (final item in items)
        () {
          item.only(const {'key', 'text'});
          final k = item.reqStr('key');
          if (!keys.contains(k)) item.fail('key', 'expected one of ${keys.join(' ')}');
          if (!seen.add(k)) item.fail('key', 'duplicate key "$k"');
          return KeyedText(k, item.reqStr('text'));
        }(),
    ];
  }

  Question _question(String id) {
    const common = {'n', 'type', 'stem', 'figures', 'points', 'solution'};
    final n = integer('n')!;
    final stem = reqStr('stem');
    final figures = [for (final f in objects('figures')) f._figure()];
    final points = number('points', positive: true);
    final solution = str('solution');
    switch (reqStr('type')) {
      case 'mcq':
        only({...common, 'choices', 'answer'});
        final choices = _keyed('choices', const {'A', 'B', 'C', 'D', 'E', 'F'});
        final answer = str('answer');
        if (answer != null && !choices.any((c) => c.key == answer)) fail('answer', 'not one of the choices');
        return McqQuestion(
          id: id,
          n: n,
          stem: stem,
          choices: choices,
          answer: answer,
          figures: figures,
          points: points,
          solution: solution,
        );
      case 'true_false':
        only({...common, 'statements', 'answer'});
        final statements = _keyed('statements', const {'a', 'b', 'c', 'd', 'e', 'f'});
        final rawAnswer = map['answer'] == null ? null : _Reader(map['answer'], '$path.answer');
        final answer = rawAnswer == null
            ? null
            : {
                for (final e in rawAnswer.map.entries)
                  if (statements.any((s) => s.key == e.key))
                    e.key: e.value is bool ? e.value! as bool : rawAnswer.fail(e.key, 'expected a boolean')
                  else
                    e.key: rawAnswer.fail(e.key, 'not one of the statements'),
              };
        return TrueFalseQuestion(
          id: id,
          n: n,
          stem: stem,
          statements: statements,
          answer: answer,
          figures: figures,
          points: points,
          solution: solution,
        );
      case 'short_answer':
        only({...common, 'answer', 'accept', 'answerFormat'});
        final format = map['answerFormat'] == null ? null : _Reader(map['answerFormat'], '$path.answerFormat');
        format?.only(const {'cells', 'charset'});
        final accept = [
          for (final (i, a) in list('accept').indexed) a is String ? a : fail('accept[$i]', 'expected a string'),
        ];
        return ShortAnswerQuestion(
          id: id,
          n: n,
          stem: stem,
          answer: str('answer'),
          accept: accept,
          format: AnswerFormat(
            cells: format?.integer('cells', min: 1, max: 10) ?? 4,
            charset: switch (format?.str('charset')) {
              null || 'number' => AnswerCharset.number,
              'text' => AnswerCharset.text,
              final c => format!.fail('charset', 'unknown charset "$c"'),
            },
          ),
          figures: figures,
          points: points,
          solution: solution,
        );
      case 'essay':
        only({...common, 'subparts', 'answerLines'});
        return EssayQuestion(
          id: id,
          n: n,
          stem: stem,
          subparts: [
            for (final s in objects('subparts'))
              () {
                s.only(const {'key', 'text', 'points'});
                return EssaySubpart(
                  key: s.reqStr('key'),
                  text: s.reqStr('text'),
                  points: s.number('points', positive: true),
                );
              }(),
          ],
          answerLines: integer('answerLines', min: 0),
          figures: figures,
          points: points,
          solution: solution,
        );
      case final t:
        fail('type', 'unknown question type "$t"');
    }
  }
}
