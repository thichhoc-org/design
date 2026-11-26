import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import '../answers.dart';
import '../markdown/exam_markdown.dart';
import '../model.dart';
import '../scope.dart';
import '../scoring.dart';
import '../strings.dart';
import '../ui.dart';
import 'answer_controls.dart';
import 'figure.dart';

/// The three screen modes of docs/exam.md §8.
enum ExamMode {
  /// Luyện tập: free navigation, "Kiểm tra" per question, solutions after.
  practice,

  /// Thi thử: countdown, flags, no feedback until submit.
  exam,

  /// Xem lại: marks, key, solutions, score per part. Read-only.
  review,
}

/// One question: `Câu n.` + stem (+ figures), then the answer area for its
/// type, then — depending on [mode] — the flag toggle (exam), "Kiểm tra"
/// and "Xem lời giải" (practice) or the marks and solution (review).
///
/// Controlled: [answer] comes from the app, [onAnswer] reports a change
/// (null clears the answer).
class ExamQuestionCard extends StatefulWidget {
  const ExamQuestionCard({
    required this.question,
    required this.part,
    required this.mode,
    this.answer,
    this.onAnswer,
    this.flagged = false,
    this.onFlag,
    this.checked = false,
    this.onCheck,
    this.subject,
    this.essayExtras,
    super.key,
  });

  final Question question;

  /// The part it belongs to (for labels when numbers repeat).
  final ExamPart part;
  final ExamMode mode;
  final ExamAnswer? answer;
  final ValueChanged<ExamAnswer?>? onAnswer;

  /// Exam mode: flagged for review.
  final bool flagged;

  /// Exam mode: toggles the flag; null hides the toggle.
  final VoidCallback? onFlag;

  /// Practice mode: the answer was checked — marks show, the answer locks.
  final bool checked;

  /// Practice mode: "Kiểm tra".
  final VoidCallback? onCheck;

  /// The exam's subject, for the default points (see `scoring.dart`).
  final String? subject;

  /// Under an essay field: what the app adds (photo of handwritten work).
  final Widget? essayExtras;

  @override
  State<ExamQuestionCard> createState() => _ExamQuestionCardState();
}

class _ExamQuestionCardState extends State<ExamQuestionCard> {
  bool _solution = false;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = ExamScope.stringsOf(context);
    final q = widget.question;
    final mode = widget.mode;
    final label = ExamScope.questionLabel(context, q, part: widget.part);
    final reveal = mode == ExamMode.review || (mode == ExamMode.practice && widget.checked);
    final editable = !reveal && widget.onAnswer != null;
    final onAnswer = widget.onAnswer;
    final score = scoreQuestion(q, widget.answer, subject: widget.subject);

    final area = switch (q) {
      McqQuestion() => ExamChoiceList(
        question: q,
        questionLabel: label,
        value: widget.answer.choice,
        reveal: reveal,
        onChanged: editable ? (k) => onAnswer!(McqAnswer(k)) : null,
      ),
      TrueFalseQuestion() => ExamStatementList(
        question: q,
        questionLabel: label,
        value: widget.answer.statements,
        reveal: reveal,
        onChanged: editable ? (k, v) => onAnswer!(TrueFalseAnswer(widget.answer.statements).withValue(k, v)) : null,
      ),
      ShortAnswerQuestion() => ExamShortAnswerField(
        question: q,
        questionLabel: label,
        value: widget.answer.text,
        reveal: reveal,
        onChanged: editable ? (s) => onAnswer!(s.isEmpty ? null : TextAnswer(s)) : null,
      ),
      EssayQuestion() => ExamEssayField(
        question: q,
        questionLabel: label,
        value: widget.answer.text,
        attachment: mode == ExamMode.review ? null : widget.essayExtras,
        onChanged: mode == ExamMode.review || onAnswer == null
            ? null
            : (s) => onAnswer(s.isEmpty ? null : TextAnswer(s)),
      ),
    };

    final stem = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x2,
      children: [
        ExamMarkdown(q.stem),
        if (q case EssayQuestion(:final subparts) when subparts.isNotEmpty)
          for (final s in subparts)
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: Sp.x2,
              children: [
                Text(
                  '${s.key})',
                  style: th.text.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                ),
                Expanded(
                  child: ExamMarkdown(
                    s.points == null ? s.text : '${s.text} *(${fill(t.points, {'points': formatPoints(s.points!)})})*',
                  ),
                ),
              ],
            ),
      ],
    );

    // Practice: "Xem lời giải" toggles the solution at any time.
    final showSolutionToggle = mode == ExamMode.practice;
    final showSolution = mode == ExamMode.review || (showSolutionToggle && _solution);

    return ThCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x3,
        children: [
          _Header(
            label: label,
            points: q.points,
            score: reveal ? score : null,
            flagged: widget.flagged,
            onFlag: mode == ExamMode.exam ? widget.onFlag : null,
          ),
          ExamStemWithFigures(stem: stem, figures: q.figures),
          area,
          if (mode == ExamMode.practice && !widget.checked && q is! EssayQuestion && widget.onCheck != null)
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: ThButton(
                label: t.check,
                variant: ThButtonVariant.secondary,
                size: ThButtonSize.sm,
                onPressed: answerStatus(q, widget.answer) == AnswerStatus.unanswered ? null : widget.onCheck,
              ),
            ),
          if (showSolutionToggle)
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: ThButton(
                label: _solution ? t.hideSolution : t.showSolution,
                variant: ThButtonVariant.ghost,
                size: ThButtonSize.sm,
                leading: Icon(_solution ? LucideIcons.eyeOff : LucideIcons.lightbulb),
                onPressed: () => setState(() => _solution = !_solution),
              ),
            ),
          if (showSolution) ExamSolution(q.solution),
        ],
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({
    required this.label,
    required this.points,
    required this.score,
    required this.flagged,
    required this.onFlag,
  });

  final String label;
  final double? points;
  final QuestionScore? score;
  final bool flagged;
  final VoidCallback? onFlag;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final t = ExamScope.stringsOf(context);
    final s = score;
    final status = s == null
        ? null
        : switch (s.status) {
            QuestionStatus.correct => ThBadge(t.correct, tone: ThBadgeTone.success, icon: LucideIcons.check),
            QuestionStatus.partial => ThBadge(t.partial, tone: ThBadgeTone.warning, icon: LucideIcons.check),
            QuestionStatus.incorrect => ThBadge(t.wrong, tone: ThBadgeTone.danger, icon: LucideIcons.x),
            QuestionStatus.unanswered => ThBadge(
              t.unanswered,
              tone: ThBadgeTone.danger,
              icon: LucideIcons.circleDashed,
            ),
            QuestionStatus.ungraded => ThBadge(t.ungraded),
          };
    final total = s?.question is TrueFalseQuestion ? (s!.question as TrueFalseQuestion).statements.length : null;
    final row = Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      spacing: Sp.x2,
      children: [
        Semantics(
          header: true,
          child: Text(
            '$label.',
            style: th.text.label.copyWith(
              fontFamily: ThFonts.display,
              package: ThFonts.package,
              fontSize: ThText.title.size,
            ),
          ),
        ),
        if (points != null && s == null) ThBadge(fill(t.points, {'points': formatPoints(points!)})),
        ?status,
        const Spacer(),
        if (onFlag != null)
          ExamFlagToggle(label: fill(t.flagLabel, {'question': label}), flagged: flagged, onPressed: onFlag!),
      ],
    );
    if (s == null || s.status == QuestionStatus.ungraded) return row;
    // Review: the points earned on their own line under the mark.
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x1,
      children: [
        row,
        Text(
          [
            fill(t.earned, {'points': formatPoints(s.earned), 'max': formatPoints(s.max)}),
            if (s.correctStatements != null && total != null)
              fill(t.statementsCorrect, {'correct': s.correctStatements!, 'total': total}),
          ].join(' · '),
          style: th.text.small,
        ),
      ],
    );
  }
}

/// "Đánh dấu" / "Đã đánh dấu": flags a question for review in exam mode.
/// A toggle for screen readers, named with the question number.
class ExamFlagToggle extends StatelessWidget {
  const ExamFlagToggle({required this.label, required this.flagged, required this.onPressed, super.key});

  final String label;
  final bool flagged;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = ExamScope.stringsOf(context);
    return Pressable(
      onPressed: onPressed,
      semantics: SemanticsProperties(button: true, toggled: flagged, label: label),
      builder: (context, s) => FocusRing(
        visible: s.focused,
        radius: ThRadius.pill,
        child: Container(
          constraints: const BoxConstraints(minHeight: ThSize.hit),
          alignment: Alignment.center,
          child: AnimatedContainer(
            duration: th.duration(ThMotion.durationFast),
            padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x1 + Sp.x1 / 2),
            decoration: BoxDecoration(
              color: flagged ? c.warningSoft : (s.hovered || s.pressed ? c.paperShade : Th.transparent),
              borderRadius: BorderRadius.circular(ThRadius.pill),
              border: Border.all(color: flagged ? c.warning : c.rule, width: Th.border),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: Sp.x1,
              children: [
                Icon(
                  flagged ? LucideIcons.flagTriangleRight : LucideIcons.flag,
                  size: ThSize.iconSm,
                  color: flagged ? c.warning : c.inkSoft,
                ),
                Text(
                  flagged ? t.flagged : t.flag,
                  style: th.text.small.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// The "Lời giải" block: a left rule in accent, no fill (docs/exam.md §7).
class ExamSolution extends StatelessWidget {
  const ExamSolution(this.solution, {super.key});

  /// Markdown + TeX; null shows "Câu này chưa có lời giải."
  final String? solution;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final t = ExamScope.stringsOf(context);
    final s = solution;
    return Container(
      padding: const EdgeInsets.only(left: Sp.x3),
      decoration: BoxDecoration(
        border: Border(
          left: BorderSide(color: th.colors.accent, width: Th.borderStrong + Th.border),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x1,
        children: [
          Semantics(header: true, child: Text(t.solution, style: th.text.label)),
          if (s == null) Text(t.noSolution, style: th.text.small) else ExamMarkdown(s),
        ],
      ),
    );
  }
}
