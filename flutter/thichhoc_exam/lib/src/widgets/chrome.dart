import 'dart:async';

import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import '../answers.dart';
import '../model.dart';
import '../scope.dart';
import '../scoring.dart';
import '../strings.dart';
import '../timer.dart';
import '../ui.dart';

// ------------------------------------------------------------- navigator

/// The question grid, grouped by part. Each number is a 44 px button:
/// unanswered = outline, answered = filled accent-soft, partly answered (a
/// true/false question with statements open) = dashed outline, flagged = a
/// pollen corner with a flag glyph, current = an ink ring. In review the
/// fill says how it went (✓ / ✗ glyph too, never colour alone). The states
/// are in every button's name ("Câu 3, đã trả lời, đã đánh dấu").
class ExamNavigator extends StatelessWidget {
  const ExamNavigator({
    required this.exam,
    required this.answers,
    required this.onSelect,
    this.flagged = const {},
    this.current,
    this.score,
    this.only,
    super.key,
  });

  final Exam exam;
  final Map<String, ExamAnswer> answers;
  final Set<String> flagged;

  /// The question on screen.
  final String? current;
  final ValueChanged<String> onSelect;

  /// Review mode: the marks.
  final ExamScore? score;

  /// Only these question ids (the "Câu sai" filter).
  final Set<String>? only;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final t = ExamScope.stringsOf(context);
    return Semantics(
      container: true,
      label: t.navigator,
      explicitChildNodes: true,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x4,
        children: [
          for (final part in exam.parts)
            if (part.questions.any((q) => only == null || only!.contains(q.id)))
              Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                spacing: Sp.x2,
                children: [
                  Semantics(
                    header: true,
                    child: Text(part.label, style: th.text.caption.copyWith(color: th.colors.inkSoft)),
                  ),
                  Wrap(
                    spacing: Sp.x2,
                    runSpacing: Sp.x2,
                    children: [
                      for (final q in part.questions)
                        if (only == null || only!.contains(q.id))
                          _Cell(
                            question: q,
                            label: ExamScope.questionLabel(context, q, part: part),
                            status: answerStatus(q, answers[q.id]),
                            flagged: flagged.contains(q.id),
                            current: current == q.id,
                            score: score?.questions[q.id],
                            onTap: () => onSelect(q.id),
                          ),
                    ],
                  ),
                ],
              ),
        ],
      ),
    );
  }
}

class _Cell extends StatelessWidget {
  const _Cell({
    required this.question,
    required this.label,
    required this.status,
    required this.flagged,
    required this.current,
    required this.score,
    required this.onTap,
  });

  final Question question;
  final String label;
  final AnswerStatus status;
  final bool flagged;
  final bool current;
  final QuestionScore? score;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = ExamScope.stringsOf(context);
    final s = score;
    final (Color fill, Color edge, IconData? glyph, Color glyphColor, String? mark) = switch (s?.status) {
      QuestionStatus.correct => (c.successSoft, c.success, LucideIcons.check, c.success, t.correct),
      QuestionStatus.partial => (c.warningSoft, c.warning, LucideIcons.minus, c.warning, t.partial),
      QuestionStatus.incorrect => (c.dangerSoft, c.danger, LucideIcons.x, c.danger, t.wrong),
      QuestionStatus.unanswered => (c.paperCard, c.danger, LucideIcons.x, c.danger, t.unanswered),
      QuestionStatus.ungraded => (c.paperShade, c.ruleStrong, null, c.ink, t.ungraded),
      null => switch (status) {
        AnswerStatus.answered => (c.accentSoft, c.accent, null, c.ink, null),
        AnswerStatus.partial => (c.paperCard, c.accent, null, c.ink, null),
        AnswerStatus.unanswered => (c.paperCard, c.ruleStrong, null, c.ink, null),
      },
    };
    // Partly answered: a dashed outline.
    final dashed = s == null && status == AnswerStatus.partial;
    final states = [
      ?mark,
      if (s == null)
        switch (status) {
          AnswerStatus.answered => t.statusAnswered,
          AnswerStatus.partial => t.statusPartial,
          AnswerStatus.unanswered => t.statusUnanswered,
        },
      if (flagged) t.statusFlagged,
    ];
    return Pressable(
      onPressed: onTap,
      semantics: SemanticsProperties(button: true, selected: current, label: [label, ...states].join(', ')),
      builder: (context, p) => FocusRing(
        visible: p.focused,
        radius: ThRadius.sm,
        child: Container(
          width: ThSize.hit,
          height: ThSize.hit,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(ThRadius.sm),
            color: fill,
            border: dashed && !current
                ? null
                : Border.all(color: current ? c.ink : edge, width: current ? Th.borderStrong : Th.border),
          ),
          foregroundDecoration: dashed && !current ? _DashedBorder(edge) : null,
          child: Stack(
            children: [
              Center(
                child: Text('${question.n}', style: th.text.label.copyWith(color: c.ink)),
              ),
              if (glyph != null)
                PositionedDirectional(
                  start: Sp.x1 / 2,
                  bottom: 0,
                  child: Icon(glyph, size: ThSize.iconSm * .75, color: glyphColor),
                ),
              if (flagged)
                PositionedDirectional(
                  top: 0,
                  end: 0,
                  child: ClipRRect(
                    borderRadius: const BorderRadiusDirectional.only(topEnd: Radius.circular(ThRadius.sm))
                        .resolve(Directionality.of(context)),
                    child: CustomPaint(
                      painter: _CornerPainter(c.pollen),
                      child: SizedBox(
                        width: Sp.x4,
                        height: Sp.x4,
                        child: Align(
                          alignment: AlignmentDirectional.topEnd,
                          child: Icon(LucideIcons.flagTriangleRight, size: ThSize.iconSm * .625, color: c.ink),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// A dashed rounded outline (Flutter borders have no dash style).
class _DashedBorder extends Decoration {
  const _DashedBorder(this.color);

  final Color color;

  @override
  BoxPainter createBoxPainter([VoidCallback? onChanged]) => _DashedPainter(color);
}

class _DashedPainter extends BoxPainter {
  _DashedPainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Offset offset, ImageConfiguration configuration) {
    final size = configuration.size;
    if (size == null) return;
    final rect = (offset & size).deflate(Th.border / 2);
    final path = Path()..addRRect(RRect.fromRectAndRadius(rect, const Radius.circular(ThRadius.sm)));
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = Th.borderStrong;
    for (final metric in path.computeMetrics()) {
      for (var d = 0.0; d < metric.length; d += Sp.x2) {
        canvas.drawPath(metric.extractPath(d, d + Sp.x1), paint);
      }
    }
  }
}

class _CornerPainter extends CustomPainter {
  _CornerPainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawPath(
      Path()
        ..moveTo(0, 0)
        ..lineTo(size.width, 0)
        ..lineTo(size.width, size.height)
        ..close(),
      Paint()..color = color,
    );
  }

  @override
  bool shouldRepaint(_CornerPainter old) => old.color != color;
}

// ------------------------------------------------------------------ timer

/// The exam clock: counts down from [startedAt] + [duration] (exam mode) or
/// up from [startedAt] ([duration] null, practice). Monospace digits; from
/// 10 minutes left the clock is `warning`, in the last minute `danger` with
/// the words "Còn 1 phút". Screen readers hear it only at the 10- and
/// 1-minute thresholds, never every second.
class ExamTimer extends StatefulWidget {
  const ExamTimer({required this.startedAt, this.duration, this.clock, this.onTimeUp, this.onWarning, super.key});

  /// When the attempt started; the app persists it, so a reload resumes.
  final DateTime startedAt;

  /// The working time; null counts up.
  final Duration? duration;

  /// "Now" — `DateTime.now` by default (tests pass a fake).
  final DateTime Function()? clock;

  /// Called once when a countdown reaches zero.
  final VoidCallback? onTimeUp;

  /// Called at the 10- and 1-minute warnings (after the announcement).
  final ValueChanged<int>? onWarning;

  @override
  State<ExamTimer> createState() => _ExamTimerState();
}

class _ExamTimerState extends State<ExamTimer> {
  Timer? _ticker;
  Duration? _last;
  bool _over = false;

  DateTime _now() => (widget.clock ?? DateTime.now)();

  @override
  void initState() {
    super.initState();
    _ticker = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
    WidgetsBinding.instance.addPostFrameCallback((_) => _tick());
  }

  @override
  void dispose() {
    _ticker?.cancel();
    super.dispose();
  }

  void _tick() {
    if (!mounted) return;
    final duration = widget.duration;
    if (duration != null) {
      final left = remainingTime(widget.startedAt, duration, _now());
      final crossed = crossedWarning(_last, left);
      _last = left;
      if (crossed != null) {
        final t = ExamScope.stringsOf(context);
        SemanticsService.sendAnnouncement(
          View.of(context),
          fill(t.minutesLeft, {'minutes': crossed}),
          Directionality.of(context),
        );
        widget.onWarning?.call(crossed);
      }
      if (left == Duration.zero && !_over) {
        _over = true;
        widget.onTimeUp?.call();
      }
    }
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = ExamScope.stringsOf(context);
    final duration = widget.duration;
    final now = _now();
    final down = duration != null;
    final value = down ? remainingTime(widget.startedAt, duration, now) : now.difference(widget.startedAt);
    final phase = down ? timerPhase(value) : TimerPhase.normal;
    final color = switch (phase) {
      TimerPhase.normal => c.ink,
      TimerPhase.warning => c.warning,
      TimerPhase.last || TimerPhase.over => c.danger,
    };
    final face = formatClock(value.isNegative ? Duration.zero : value, down: down);
    final words = switch (phase) {
      TimerPhase.last => fill(t.minutesLeft, {'minutes': minutesLeft(value)}),
      TimerPhase.over => t.timeUp,
      _ => null,
    };
    return Semantics(
      container: true,
      label: '${down ? t.timeLeft : t.timeElapsed} ${words ?? face}',
      child: ExcludeSemantics(
        child: Row(
          mainAxisSize: MainAxisSize.min,
          spacing: Sp.x1,
          children: [
            Icon(down ? LucideIcons.timer : LucideIcons.clock, size: ThSize.iconSm, color: color),
            Text(
              face,
              style: th.text.mono.copyWith(color: color, fontWeight: FontWeight.w600, fontSize: ThText.label.size),
            ),
            if (words != null)
              Text(
                words,
                style: th.text.small.copyWith(color: color, fontWeight: FontWeight.w600),
              ),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------- top bar

/// Where the app's save of the answers stands; the top bar shows it.
enum ExamSaveState { saving, saved, error }

/// The compact bar above the paper: title, timer, "Đã làm 12/40 câu",
/// save state, the navigator button (phones) and "Nộp bài" — or, in
/// review, the score.
class ExamTopBar extends StatelessWidget {
  const ExamTopBar({
    required this.title,
    this.timer,
    this.answered,
    this.total,
    this.saveState,
    this.onOpenNavigator,
    this.onSubmit,
    this.score,
    super.key,
  });

  final String title;
  final Widget? timer;
  final int? answered;
  final int? total;
  final ExamSaveState? saveState;

  /// Shows the grid button (phones and tablets).
  final VoidCallback? onOpenNavigator;

  /// Shows "Nộp bài".
  final VoidCallback? onSubmit;

  /// Review: the total.
  final ExamScore? score;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = ExamScope.stringsOf(context);
    final s = score;
    final meta = [
      if (answered != null && total != null) fill(t.answeredCount, {'answered': answered!, 'total': total!}),
      if (saveState case final status?)
        switch (status) {
          ExamSaveState.saving => t.saving,
          ExamSaveState.saved => t.saved,
          ExamSaveState.error => t.saveError,
        },
    ];
    return Container(
      constraints: const BoxConstraints(minHeight: ThSize.headerHeight),
      padding: const EdgeInsets.symmetric(horizontal: ThSpace.gutter, vertical: Sp.x2),
      decoration: BoxDecoration(
        color: c.paper,
        border: Border(
          bottom: BorderSide(color: c.rule, width: Th.border),
        ),
      ),
      child: LayoutBuilder(
        builder: (context, box) {
          final titleText = Semantics(
            header: true,
            child: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: th.text.label),
          );
          final metaText = meta.isEmpty
              ? const SizedBox.shrink()
              : Row(
                  spacing: Sp.x1,
                  children: [
                    if (saveState == ExamSaveState.saved)
                      Icon(LucideIcons.cloudCheck, size: ThSize.iconSm, color: c.inkFaint),
                    Flexible(
                      child: Semantics(
                        liveRegion: saveState == ExamSaveState.error,
                        child: Text(
                          meta.join(' · '),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: th.text.caption.copyWith(color: saveState == ExamSaveState.error ? c.danger : null),
                        ),
                      ),
                    ),
                  ],
                );
          final scoreText = s == null
              ? null
              : Semantics(
                  container: true,
                  label: '${t.score} ${fill(t.earned, {'points': formatPoints(s.earned), 'max': formatPoints(s.max)})}',
                  child: ExcludeSemantics(
                    child: Text.rich(
                      TextSpan(
                        children: [
                          TextSpan(
                            text: formatPoints(s.earned),
                            style: th.text.title.copyWith(color: c.accent),
                          ),
                          TextSpan(text: ' / ${formatPoints(s.max)}', style: th.text.small),
                        ],
                      ),
                    ),
                  ),
                );
          final grid = onOpenNavigator == null
              ? null
              : ThIconButton(icon: LucideIcons.layoutGrid, label: t.navigator, onPressed: onOpenNavigator);
          final submit = onSubmit == null
              ? null
              : ThButton(label: t.submit, size: ThButtonSize.sm, onPressed: onSubmit);
          // Phones: title and the main action on top, clock and state below.
          if (box.maxWidth < ThBreakpoint.sm) {
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  spacing: Sp.x3,
                  children: [
                    Expanded(child: titleText),
                    ?scoreText,
                    ?submit,
                  ],
                ),
                Row(
                  spacing: Sp.x3,
                  children: [
                    ?timer,
                    Expanded(child: metaText),
                    ?grid,
                  ],
                ),
              ],
            );
          }
          return Row(
            spacing: Sp.x3,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [titleText, metaText],
                ),
              ),
              ?scoreText,
              ?timer,
              ?grid,
              ?submit,
            ],
          );
        },
      ),
    );
  }
}

// ----------------------------------------------------------------- submit

/// The submit dialog: unanswered and flagged counts and, while time is
/// left, how much — the one confirmation before an exam is handed in.
abstract final class ExamSubmitDialog {
  /// Completes true when the student confirms.
  static Future<bool> show(
    BuildContext context, {
    required int unanswered,
    required int flagged,
    Duration? timeLeft,
  }) async {
    final t = ExamScope.stringsOf(context);
    final lines = [
      if (unanswered > 0) fill(t.submitUnanswered, {'count': unanswered}) else t.submitAllAnswered,
      if (flagged > 0) fill(t.submitFlagged, {'count': flagged}),
      if (timeLeft != null && timeLeft > Duration.zero) fill(t.submitTimeLeft, {'time': formatClock(timeLeft)}),
    ];
    final ok = await ThDialog.show<bool>(
      context,
      title: t.submitTitle,
      body: lines.join('\n'),
      actions: (context) => [
        ThButton(
          label: t.keepWorking,
          variant: ThButtonVariant.secondary,
          onPressed: () => Navigator.of(context).pop(false),
        ),
        ThButton(label: t.submitFinal, onPressed: () => Navigator.of(context).pop(true)),
      ],
    );
    return ok ?? false;
  }
}

// ------------------------------------------------------------ score card

/// Review mode's summary: the total, the score per part, the points left to
/// a human marker, and the "Tất cả | Câu sai" filter.
class ExamScoreSummary extends StatelessWidget {
  const ExamScoreSummary({required this.score, this.wrongOnly = false, this.onWrongOnlyChanged, super.key});

  final ExamScore score;
  final bool wrongOnly;

  /// Shows the filter.
  final ValueChanged<bool>? onWrongOnlyChanged;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = ExamScope.stringsOf(context);
    final wrong = score.questions.values.where((q) => q.isWrong).length;
    final ungraded = score.ungradedMax;
    return ThCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x3,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            spacing: Sp.x2,
            children: [
              Semantics(header: true, child: Text(t.score, style: th.text.title)),
              const Spacer(),
              Text.rich(
                TextSpan(
                  children: [
                    TextSpan(
                      text: formatPoints(score.earned),
                      style: th.text.h3.copyWith(color: c.accent),
                    ),
                    TextSpan(text: ' / ${formatPoints(score.max)}', style: th.text.body),
                  ],
                ),
                semanticsLabel: fill(t.earned, {'points': formatPoints(score.earned), 'max': formatPoints(score.max)}),
              ),
            ],
          ),
          if (ungraded > 0) Text(fill(t.ungradedNote, {'points': formatPoints(ungraded)}), style: th.text.small),
          Semantics(header: true, child: Text(t.scoreByPart, style: th.text.label)),
          for (final p in score.parts)
            Row(
              spacing: Sp.x2,
              children: [
                Expanded(
                  child: Text(
                    [p.part.label, ?p.part.heading].join('. '),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: th.text.small.copyWith(color: c.ink),
                  ),
                ),
                Text(
                  p.max > 0
                      ? fill(t.earned, {'points': formatPoints(p.earned), 'max': formatPoints(p.max)})
                      : t.ungraded,
                  style: th.text.small.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                ),
              ],
            ),
          if (onWrongOnlyChanged case final change?)
            ThSegmentedControl<bool>(
              label: t.filterLabel,
              expand: true,
              value: wrongOnly,
              onChanged: change,
              options: [
                ThSegmentedOption(value: false, label: t.filterAll),
                ThSegmentedOption(value: true, label: fill(t.filterWrong, {'count': wrong})),
              ],
            ),
        ],
      ),
    );
  }
}
