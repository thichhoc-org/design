import 'package:flutter/widgets.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import '../answers.dart';
import '../markdown/exam_markdown.dart';
import '../model.dart';
import '../navigation.dart';
import '../scope.dart';
import '../scoring.dart';
import '../strings.dart';
import '../timer.dart';
import '../ui.dart';
import 'chrome.dart';
import 'question_card.dart';

/// Why an attempt was handed in.
enum ExamSubmitReason {
  /// Confirmed in the submit dialog.
  manual,

  /// The countdown reached zero.
  timeout,
}

/// The whole exam screen in one of the three modes of docs/exam.md §8 —
/// the Flutter twin of React's `ExamView` (same props, Dart idioms).
///
/// **Controlled.** The app owns the attempt: [answers] (keyed by
/// [Question.id], `"<part>-<n>"`), [startedAt] and the save state. The view
/// reports [onAnswer] on every change and [onSubmit] when the attempt is
/// handed in; it never fetches or stores anything (figures come from
/// [figureBuilder]). [flagged], [current] and [checked] may be controlled
/// too; left null, the view keeps them itself.
///
/// **Time.** Exam mode counts down from [startedAt] by [durationMinutes]
/// (default [Exam.durationMinutes]); practice counts up. At zero the answers
/// lock and [onTimeUp] runs — or, without it, `onSubmit(timeout)`.
///
/// **Layout** (docs/exam.md §12). Below `lg`, exam mode shows one question
/// per screen — swipe or "Câu trước" / "Câu sau" — and the navigator is a
/// bottom sheet behind the grid button; practice and review keep the
/// continuous paper. From `lg` the paper column (`reader-width`) sits beside
/// the navigator column (`nav-width`).
class ExamView extends StatefulWidget {
  const ExamView({
    required this.exam,
    required this.mode,
    required this.answers,
    this.onAnswer,
    this.onSubmit,
    this.startedAt,
    this.durationMinutes,
    this.onTimeWarning,
    this.onTimeUp,
    this.clock,
    this.flagged,
    this.onFlagChange,
    this.current,
    this.onCurrentChange,
    this.checked,
    this.onCheck,
    this.saveState,
    this.figureBuilder,
    this.essayExtrasBuilder,
    this.strings,
    super.key,
  });

  final Exam exam;
  final ExamMode mode;

  /// Every answer so far. A missing id is unanswered.
  final Map<String, ExamAnswer> answers;

  /// One answer changed (null: cleared). Save it; the view shows what
  /// [answers] says.
  final void Function(String questionId, ExamAnswer? answer)? onAnswer;

  /// The attempt is handed in: confirmed in the submit dialog, or the time
  /// ran out. Null hides "Nộp bài".
  final ValueChanged<ExamSubmitReason>? onSubmit;

  /// When the attempt started, persisted by the app (a reload resumes).
  final DateTime? startedAt;

  /// Overrides [Exam.durationMinutes] for the countdown.
  final int? durationMinutes;

  /// The countdown crossed 10 or 1 minutes left (already announced).
  final ValueChanged<int>? onTimeWarning;

  /// The countdown reached zero. Without it: `onSubmit(timeout)`.
  final VoidCallback? onTimeUp;

  /// "Now" (tests, server time). Default `DateTime.now`.
  final DateTime Function()? clock;

  /// Flagged question ids (controlled). Null: the view keeps them.
  final Set<String>? flagged;
  final void Function(String questionId, bool flagged)? onFlagChange;

  /// The question in view (controlled). Null: the view keeps it.
  final String? current;
  final ValueChanged<String>? onCurrentChange;

  /// Practice: questions checked with "Kiểm tra" (controlled). Null: the
  /// view keeps them.
  final Set<String>? checked;
  final ValueChanged<String>? onCheck;

  /// The app's save state: "Đang lưu…" / "Đã lưu" / "Chưa lưu được".
  final ExamSaveState? saveState;

  /// Draws a figure; without it a placeholder shows the alt text.
  final ExamFigureBuilder? figureBuilder;

  /// Under each essay field (practice / exam): e.g. the app's photo upload.
  final Widget Function(BuildContext context, EssayQuestion question)? essayExtrasBuilder;

  /// Replaces the built-in strings (`ExamStrings.vi.copyWith(…)`); default
  /// the theme locale's table.
  final ExamStrings? strings;

  @override
  State<ExamView> createState() => _ExamViewState();
}

class _ExamViewState extends State<ExamView> {
  late String _ownCurrent = widget.exam.questions.first.id;
  final _ownChecked = <String>{};
  final _ownFlagged = <String>{};
  bool _wrongOnly = false;
  bool _timeUp = false;
  final _scroll = ScrollController();
  PageController? _pages;
  final _keys = <String, GlobalKey>{};

  @override
  void dispose() {
    _scroll.dispose();
    _pages?.dispose();
    super.dispose();
  }

  String get _current => widget.current ?? _ownCurrent;
  Set<String> get _checked => widget.checked ?? _ownChecked;
  Set<String> get _flagged => widget.flagged ?? _ownFlagged;

  List<Question> get _questions => widget.exam.questions;

  Duration? get _duration {
    final m = widget.durationMinutes ?? widget.exam.durationMinutes;
    return widget.mode == ExamMode.exam && m != null ? Duration(minutes: m) : null;
  }

  GlobalKey _keyOf(String id) => _keys.putIfAbsent(id, () => GlobalKey(debugLabel: 'question $id'));

  /// The ids on screen: all, or the "Câu sai" ones in review.
  Set<String>? _visible(ExamScore? score) {
    if (widget.mode != ExamMode.review || !_wrongOnly || score == null) return null;
    return {
      for (final e in score.questions.entries)
        if (e.value.isWrong) e.key,
    };
  }

  void _setCurrent(String id) {
    if (id == _current) return;
    setState(() => _ownCurrent = id);
    widget.onCurrentChange?.call(id);
  }

  void _select(String id, {required bool paged}) {
    _setCurrent(id);
    final th = context.th;
    if (paged) {
      final i = _questions.indexWhere((q) => q.id == id);
      _pages?.animateToPage(i, duration: th.duration(ThMotion.durationBase), curve: ThMotion.easeStandard);
    } else {
      final target = _keys[id]?.currentContext;
      if (target != null) {
        Scrollable.ensureVisible(target, duration: th.duration(ThMotion.durationBase), curve: ThMotion.easeStandard);
      }
    }
  }

  void _toggleFlag(String id) {
    final on = !_flagged.contains(id);
    if (widget.flagged == null) setState(() => on ? _ownFlagged.add(id) : _ownFlagged.remove(id));
    widget.onFlagChange?.call(id, on);
  }

  void _check(String id) {
    if (widget.checked == null) setState(() => _ownChecked.add(id));
    widget.onCheck?.call(id);
  }

  void _onTimeUp() {
    if (_timeUp) return;
    setState(() => _timeUp = true);
    final up = widget.onTimeUp;
    if (up != null) {
      up();
    } else {
      widget.onSubmit?.call(ExamSubmitReason.timeout);
    }
  }

  /// Continuous paper: the current question is the first whose card reaches
  /// below the top quarter of the viewport.
  void _trackCurrent() {
    final viewport = _scroll.position.context.storageContext.findRenderObject() as RenderBox?;
    if (viewport == null || !viewport.attached) return;
    final top = viewport.localToGlobal(Offset.zero).dy + viewport.size.height / 4;
    for (final q in _questions) {
      final box = _keys[q.id]?.currentContext?.findRenderObject() as RenderBox?;
      if (box == null || !box.attached) continue;
      if (box.localToGlobal(Offset(0, box.size.height)).dy > top) {
        _setCurrent(q.id);
        return;
      }
    }
  }

  Future<void> _submit(BuildContext context) async {
    final submit = widget.onSubmit;
    if (submit == null) return;
    final summary = submitSummary(widget.exam, widget.answers, _flagged);
    final start = widget.startedAt;
    final duration = _duration;
    final left = start != null && duration != null
        ? remainingTime(start, duration, (widget.clock ?? DateTime.now)())
        : null;
    final ok = await ExamSubmitDialog.show(
      context,
      unanswered: summary.unanswered,
      flagged: summary.flagged,
      timeLeft: left,
    );
    if (ok && !_timeUp) submit(ExamSubmitReason.manual);
  }

  void _openNavigator(BuildContext context, ExamScore? score, {required bool paged}) {
    final t = ExamScope.stringsOf(context);
    ThSheet.show<void>(
      context,
      title: t.navigator,
      builder: (sheetContext) => _scoped(
        SingleChildScrollView(
          child: ExamNavigator(
            exam: widget.exam,
            answers: widget.answers,
            flagged: _flagged,
            current: _current,
            score: score,
            only: _visible(score),
            onSelect: (id) {
              Navigator.of(sheetContext).pop();
              _select(id, paged: paged);
            },
          ),
        ),
        sheetContext,
      ),
    );
  }

  Widget _scoped(Widget child, BuildContext context) => ExamScope(
    strings: widget.strings ?? ExamStrings.resolve(context),
    figureBuilder: widget.figureBuilder,
    numbersRepeat: widget.exam.numbersRepeat,
    child: child,
  );

  @override
  Widget build(BuildContext context) => _scoped(Builder(builder: _build), context);

  Widget _build(BuildContext context) {
    final th = context.th;
    final exam = widget.exam;
    final mode = widget.mode;
    final review = mode == ExamMode.review;
    final score = review ? scoreExam(exam, widget.answers) : null;
    final start = widget.startedAt;
    final duration = _duration;

    return LayoutBuilder(
      builder: (context, box) {
        final wide = box.maxWidth >= ThBreakpoint.lg;
        final paged = mode == ExamMode.exam && !wide;
        if (paged) {
          _pages ??= PageController(
            initialPage: _questions.indexWhere((q) => q.id == _current).clamp(0, _questions.length),
          );
        }
        final timer = review || start == null
            ? null
            : duration != null
            ? ExamTimer(
                startedAt: start,
                duration: duration,
                clock: widget.clock,
                onWarning: widget.onTimeWarning,
                onTimeUp: _onTimeUp,
              )
            : mode == ExamMode.practice
            ? ExamTimer(startedAt: start, clock: widget.clock)
            : null;
        final (:answered, :total) = answeredCount(exam, widget.answers);
        final bar = ExamTopBar(
          title: exam.title,
          timer: timer,
          answered: review ? null : answered,
          total: review ? null : total,
          saveState: review ? null : widget.saveState,
          score: score,
          onOpenNavigator: wide ? null : () => _openNavigator(context, score, paged: paged),
          onSubmit: review || widget.onSubmit == null || _timeUp ? null : () => _submit(context),
        );

        final body = paged ? _pagedBody(context) : _paper(context, score);
        return ColoredBox(
          color: th.colors.paper,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              bar,
              Expanded(
                child: wide
                    ? Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Expanded(child: body),
                          Container(
                            width: ThSize.navWidth,
                            decoration: BoxDecoration(
                              border: BorderDirectional(
                                start: BorderSide(color: th.colors.rule, width: Th.border),
                              ),
                            ),
                            child: SingleChildScrollView(
                              padding: const EdgeInsets.all(ThSpace.gutter),
                              child: ExamNavigator(
                                exam: exam,
                                answers: widget.answers,
                                flagged: _flagged,
                                current: _current,
                                score: score,
                                only: _visible(score),
                                onSelect: (id) => _select(id, paged: false),
                              ),
                            ),
                          ),
                        ],
                      )
                    : body,
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _card(Question q, ExamPart part, {Key? key}) {
    final mode = widget.mode;
    final extras = widget.essayExtrasBuilder;
    final onAnswer = widget.onAnswer;
    return ExamQuestionCard(
      key: key,
      question: q,
      part: part,
      mode: mode,
      subject: widget.exam.subject,
      answer: widget.answers[q.id],
      onAnswer: mode == ExamMode.review || _timeUp || onAnswer == null ? null : (a) => onAnswer(q.id, a),
      flagged: _flagged.contains(q.id),
      onFlag: () => _toggleFlag(q.id),
      checked: _checked.contains(q.id),
      onCheck: () => _check(q.id),
      essayExtras: q is EssayQuestion && extras != null ? Builder(builder: (context) => extras(context, q)) : null,
    );
  }

  /// The continuous paper.
  Widget _paper(BuildContext context, ExamScore? score) {
    final exam = widget.exam;
    final only = _visible(score);
    return NotificationListener<ScrollNotification>(
      onNotification: (_) {
        _trackCurrent();
        return false;
      },
      child: SingleChildScrollView(
        controller: _scroll,
        padding: const EdgeInsets.symmetric(horizontal: ThSpace.gutter, vertical: ThSpace.gutterWide),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: ThSize.readerWidth),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: Sp.x4,
              children: [
                ExamHeader(exam: exam),
                if (score != null)
                  ExamScoreSummary(
                    score: score,
                    wrongOnly: _wrongOnly,
                    onWrongOnlyChanged: (v) => setState(() => _wrongOnly = v),
                  ),
                if (exam.instructions case final text?) ExamInstructions(text),
                for (final part in exam.parts)
                  if (only == null || part.questions.any((q) => only.contains(q.id))) ...[
                    ExamPartHeading(part),
                    for (final q in part.questions)
                      if (only == null || only.contains(q.id)) _card(q, part, key: _keyOf(q.id)),
                  ],
                if (only != null && only.isEmpty)
                  ThEmptyState(icon: LucideIcons.circleCheck, title: ExamScope.stringsOf(context).noWrong),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// Phones in exam mode: one question per screen.
  Widget _pagedBody(BuildContext context) {
    final t = ExamScope.stringsOf(context);
    final th = context.th;
    final qs = _questions;
    final i = qs.indexWhere((q) => q.id == _current);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: PageView.builder(
            controller: _pages,
            itemCount: qs.length,
            onPageChanged: (p) => _setCurrent(qs[p].id),
            itemBuilder: (context, p) {
              final q = qs[p];
              final part = widget.exam.partOf(q);
              return SingleChildScrollView(
                padding: const EdgeInsets.all(ThSpace.gutter),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: Sp.x3,
                  children: [
                    if (part.questions.first == q) ExamPartHeading(part) else _PartLabel(part),
                    _card(q, part),
                  ],
                ),
              );
            },
          ),
        ),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: ThSpace.gutter, vertical: Sp.x2),
          decoration: BoxDecoration(
            color: th.colors.paper,
            border: Border(
              top: BorderSide(color: th.colors.rule, width: Th.border),
            ),
          ),
          child: SafeArea(
            top: false,
            child: Row(
              spacing: Sp.x2,
              children: [
                ThButton(
                  label: t.previous,
                  variant: ThButtonVariant.secondary,
                  leading: const Icon(LucideIcons.chevronLeft),
                  onPressed: i > 0 ? () => _select(qs[i - 1].id, paged: true) : null,
                ),
                Expanded(
                  child: Text('${i + 1}/${qs.length}', textAlign: TextAlign.center, style: th.text.small),
                ),
                ThButton(
                  label: t.next,
                  variant: ThButtonVariant.secondary,
                  trailing: const Icon(LucideIcons.chevronRight),
                  onPressed: i < qs.length - 1 ? () => _select(qs[i + 1].id, paged: true) : null,
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// The top of the paper (docs/exam.md §1, screen): the title block, centred
/// — issuer · subject · grade, the title, then school year · duration · code —
/// over a heavy accent rule. The lockup belongs to the app bar, not the paper.
class ExamHeader extends StatelessWidget {
  const ExamHeader({required this.exam, super.key});

  final Exam exam;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final t = ExamScope.stringsOf(context);
    final eyebrow = [
      exam.issuer,
      fill(t.subject, {'subject': exam.subject}),
      if (exam.grade case final g?) fill(t.grade, {'grade': g}),
    ];
    final meta = [
      if (exam.schoolYear case final y?) fill(t.schoolYear, {'year': y.replaceFirst('-', ' – ')}),
      if (exam.durationMinutes case final m?) fill(t.duration, {'minutes': m}),
      if (exam.code case final c?) fill(t.code, {'code': c}),
    ];
    return Container(
      padding: const EdgeInsets.only(bottom: Sp.x5),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: th.colors.accent, width: Th.border * 2)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: Sp.x1,
        children: [
          Text(
            eyebrow.join(' · ').toUpperCase(),
            textAlign: TextAlign.center,
            style: th.text.small.copyWith(
              color: th.colors.accent,
              fontWeight: FontWeight.w600,
              letterSpacing: ThText.small.size * .06,
            ),
          ),
          Semantics(
            header: true,
            child: Text(
              exam.title.toUpperCase(),
              textAlign: TextAlign.center,
              style: th.text.h3.copyWith(letterSpacing: ThText.h3.size * .02),
            ),
          ),
          if (meta.isNotEmpty)
            Text(
              meta.join(' · '),
              textAlign: TextAlign.center,
              style: th.text.small.copyWith(color: th.colors.inkSoft),
            ),
        ],
      ),
    );
  }
}

/// The "Lưu ý" box: outlined, collapsible.
class ExamInstructions extends StatefulWidget {
  const ExamInstructions(this.text, {super.key});

  /// Markdown.
  final String text;

  @override
  State<ExamInstructions> createState() => _ExamInstructionsState();
}

class _ExamInstructionsState extends State<ExamInstructions> {
  bool _open = true;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final t = ExamScope.stringsOf(context);
    return Container(
      padding: const EdgeInsets.fromLTRB(Sp.x4, Sp.x1, Sp.x1, Sp.x3),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(ThRadius.md),
        border: Border.all(color: th.colors.ruleStrong, width: Th.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              Expanded(
                child: Semantics(header: true, child: Text(t.instructions, style: th.text.label)),
              ),
              ThIconButton(
                icon: _open ? LucideIcons.chevronUp : LucideIcons.chevronDown,
                label: _open ? th.strings.collapse : th.strings.expand,
                size: ThIconButtonSize.sm,
                onPressed: () => setState(() => _open = !_open),
              ),
            ],
          ),
          if (_open)
            Padding(
              padding: const EdgeInsets.only(right: Sp.x3),
              child: ExamMarkdown(widget.text),
            ),
        ],
      ),
    );
  }
}

/// `PHẦN I.` + heading, then the note.
class ExamPartHeading extends StatelessWidget {
  const ExamPartHeading(this.part, {super.key});

  final ExamPart part;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Padding(
      padding: const EdgeInsets.only(top: Sp.x2),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: Sp.x1,
        children: [
          Container(
            padding: const EdgeInsetsDirectional.only(start: Sp.x2),
            decoration: BoxDecoration(
              border: BorderDirectional(
                start: BorderSide(color: th.colors.accent, width: Sp.x1),
              ),
            ),
            child: Semantics(
              header: true,
              child: Text.rich(
                TextSpan(
                  children: [
                    TextSpan(
                      text: '${part.label.toUpperCase()}. ',
                      style: th.text.title.copyWith(fontFamily: ThFonts.display, package: ThFonts.package),
                    ),
                    if (part.heading case final h?) TextSpan(text: h, style: th.text.title),
                  ],
                ),
              ),
            ),
          ),
          if (part.note case final note?)
            ExamMarkdown(note, style: th.text.small.copyWith(fontStyle: FontStyle.italic)),
        ],
      ),
    );
  }
}

class _PartLabel extends StatelessWidget {
  const _PartLabel(this.part);

  final ExamPart part;

  @override
  Widget build(BuildContext context) =>
      Text(part.label.toUpperCase(), style: context.th.text.caption.copyWith(color: context.th.colors.inkSoft));
}
