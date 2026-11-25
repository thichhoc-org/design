import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart' as m;
import 'package:thichhoc_ui/thichhoc_ui.dart';

import '../answers.dart';
import '../markdown/exam_markdown.dart';
import '../model.dart';
import '../scope.dart';
import '../short_answer.dart';
import '../strings.dart';
import '../ui.dart';

/// A mark of review mode: ✓ / ✗ and a word, never colour alone.
class ExamMark extends StatelessWidget {
  const ExamMark({required this.correct, required this.label, super.key});

  final bool correct;
  final String label;

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    final color = correct ? c.success : c.danger;
    return Row(
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x1,
      children: [
        Icon(correct ? LucideIcons.check : LucideIcons.x, size: ThSize.iconSm, color: color),
        Text(
          label,
          style: context.th.text.small.copyWith(color: color, fontWeight: FontWeight.w600),
        ),
      ],
    );
  }
}

// ------------------------------------------------------------------- MCQ

/// The choices of an `mcq` question, one full-width row each (≥ 44 px):
/// the key in a circle, then the text. Selected = filled accent circle on an
/// accent-soft row. Keyboard: arrow keys move between choices, `A`–`F`
/// pick. In review ([reveal]) the key gets ✓ and success, a wrong pick ✗ and
/// danger, and the student's pick is marked "Bạn chọn".
class ExamChoiceList extends StatefulWidget {
  const ExamChoiceList({
    required this.question,
    required this.questionLabel,
    required this.value,
    required this.onChanged,
    this.reveal = false,
    super.key,
  });

  final McqQuestion question;

  /// "Câu 3", the start of every choice's accessible name.
  final String questionLabel;

  /// The picked key.
  final String? value;

  /// null → read-only.
  final ValueChanged<String>? onChanged;

  /// Show the key and marks (review, or practice after "Kiểm tra").
  final bool reveal;

  @override
  State<ExamChoiceList> createState() => _ExamChoiceListState();
}

class _ExamChoiceListState extends State<ExamChoiceList> {
  final _nodes = <FocusNode>[];

  void _sync() {
    while (_nodes.length < widget.question.choices.length) {
      _nodes.add(FocusNode(debugLabel: 'ExamChoice ${_nodes.length}'));
    }
  }

  @override
  void dispose() {
    for (final n in _nodes) {
      n.dispose();
    }
    super.dispose();
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final choices = widget.question.choices;
    final change = widget.onChanged;
    final at = _nodes.indexWhere((n) => n.hasFocus);
    final key = event.logicalKey;
    if (key == LogicalKeyboardKey.arrowDown || key == LogicalKeyboardKey.arrowRight) {
      _nodes[((at < 0 ? -1 : at) + 1) % choices.length].requestFocus();
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowUp || key == LogicalKeyboardKey.arrowLeft) {
      _nodes[((at < 0 ? 0 : at) - 1 + choices.length) % choices.length].requestFocus();
      return KeyEventResult.handled;
    }
    final letter = event.character?.toUpperCase();
    if (change != null && letter != null) {
      final i = choices.indexWhere((c) => c.key == letter);
      if (i >= 0) {
        change(choices[i].key);
        _nodes[i].requestFocus();
        return KeyEventResult.handled;
      }
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    _sync();
    final t = ExamScope.stringsOf(context);
    final q = widget.question;
    final change = widget.onChanged;
    return Focus(
      canRequestFocus: false,
      skipTraversal: true,
      onKeyEvent: _onKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x1,
        children: [
          for (final (i, choice) in q.choices.indexed)
            _ChoiceRow(
              choice: choice,
              label: fill(t.choiceLabel, {'question': widget.questionLabel, 'key': choice.key}),
              selected: widget.value == choice.key,
              reveal: widget.reveal && q.answer != null,
              isKey: q.answer == choice.key,
              focusNode: _nodes[i],
              onTap: change == null ? null : () => change(choice.key),
            ),
        ],
      ),
    );
  }
}

class _ChoiceRow extends StatelessWidget {
  const _ChoiceRow({
    required this.choice,
    required this.label,
    required this.selected,
    required this.reveal,
    required this.isKey,
    required this.focusNode,
    required this.onTap,
  });

  final KeyedText choice;
  final String label;
  final bool selected;
  final bool reveal;
  final bool isKey;
  final FocusNode focusNode;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = ExamScope.stringsOf(context);
    final wrongPick = reveal && selected && !isKey;
    final rightKey = reveal && isKey;
    final marks = [if (rightKey) t.correctAnswer, if (reveal && selected) t.yourPick];
    return Pressable(
      onPressed: onTap,
      focusNode: focusNode,
      semantics: SemanticsProperties(
        checked: selected,
        inMutuallyExclusiveGroup: true,
        label: '$label: ${ExamMarkdown.speak(choice.text)}',
        value: marks.isEmpty ? null : marks.join(', '),
      ),
      builder: (context, s) {
        final hover = s.enabled && (s.hovered || s.pressed);
        final (Color bg, Color edge, Color dot, Color dotInk) = rightKey
            ? (c.successSoft, c.success, c.success, c.onAccent)
            : wrongPick
            ? (c.dangerSoft, c.danger, c.danger, c.onAccent)
            : selected
            ? (c.accentSoft, c.accent, c.accent, c.onAccent)
            : (hover ? c.paperShade : Th.transparent, Th.transparent, c.paperCard, c.ink);
        return FocusRing(
          visible: s.focused,
          radius: ThRadius.md,
          child: AnimatedContainer(
            duration: th.duration(ThMotion.durationFast),
            constraints: const BoxConstraints(minHeight: ThSize.hit),
            padding: const EdgeInsets.symmetric(horizontal: Sp.x2, vertical: Sp.x1 + Sp.x1 / 2),
            decoration: BoxDecoration(
              color: bg,
              borderRadius: BorderRadius.circular(ThRadius.md),
              border: Border.all(color: edge, width: Th.border),
            ),
            child: Row(
              spacing: Sp.x3,
              children: [
                AnimatedContainer(
                  duration: th.duration(ThMotion.durationFast),
                  width: Sp.x8,
                  height: Sp.x8,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: selected || rightKey ? dot : c.paperCard,
                    border: Border.all(
                      color: selected || rightKey ? dot : (hover ? c.accent : c.ruleStrong),
                      width: Th.borderStrong,
                    ),
                  ),
                  child: Text(choice.key, style: th.text.label.copyWith(color: selected || rightKey ? dotInk : c.ink)),
                ),
                Expanded(child: ExamMarkdown(choice.text)),
                if (reveal && (rightKey || selected))
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (rightKey) ExamMark(correct: true, label: t.correctAnswer),
                      if (selected) ExamMark(correct: isKey, label: t.yourPick),
                    ],
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}

// ------------------------------------------------------------ true/false

/// The statements of a `true_false` question, each with a two-option
/// `Đúng | Sai` control; unanswered is visibly empty, never defaulted. In
/// review each statement gets ✓ / ✗ and, when wrong, the key.
class ExamStatementList extends StatelessWidget {
  const ExamStatementList({
    required this.question,
    required this.questionLabel,
    required this.value,
    required this.onChanged,
    this.reveal = false,
    super.key,
  });

  final TrueFalseQuestion question;
  final String questionLabel;

  /// Statement key → Đúng (true) / Sai (false).
  final Map<String, bool> value;

  /// One statement changed (null → read-only).
  final void Function(String key, bool value)? onChanged;
  final bool reveal;

  /// Narrower than this, the control goes under the statement.
  static const double _sideBySideMin = ThSize.appWidth;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final t = ExamScope.stringsOf(context);
    final key = question.answer;
    final change = onChanged;
    return LayoutBuilder(
      builder: (context, box) {
        final wide = box.maxWidth >= _sideBySideMin;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final (i, s) in question.statements.indexed) ...[
              if (i > 0) Container(height: Th.border, color: th.colors.rule),
              Padding(
                padding: const EdgeInsets.symmetric(vertical: Sp.x2),
                child: () {
                  final text = Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: Sp.x2,
                    children: [
                      Text(
                        '${s.key})',
                        style: th.text.body.copyWith(color: th.colors.ink, fontWeight: FontWeight.w600),
                      ),
                      Expanded(child: ExamMarkdown(s.text)),
                    ],
                  );
                  final reveal = this.reveal && key != null && key[s.key] != null;
                  final right = reveal && value[s.key] == key[s.key];
                  final mark = !reveal
                      ? null
                      : ExamMark(
                          correct: right,
                          label: right
                              ? t.correct
                              : '${value[s.key] == null ? t.unanswered : t.wrong} · ${t.correctAnswer}: ${key[s.key]! ? t.trueLabel : t.falseLabel}',
                        );
                  final toggle = _TrueFalseToggle(
                    label: fill(t.statementLabel, {'question': questionLabel, 'key': s.key}),
                    value: value[s.key],
                    onChanged: change == null ? null : (v) => change(s.key, v),
                  );
                  return wide
                      ? Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: Sp.x3,
                          children: [
                            Expanded(child: text),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              spacing: Sp.x1,
                              children: [toggle, ?mark],
                            ),
                          ],
                        )
                      : Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: Sp.x2,
                          children: [text, toggle, ?mark],
                        );
                }(),
              ),
            ],
          ],
        );
      },
    );
  }
}

class _TrueFalseToggle extends StatelessWidget {
  const _TrueFalseToggle({required this.label, required this.value, required this.onChanged});

  final String label;
  final bool? value;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = ExamScope.stringsOf(context);
    final change = onChanged;
    Widget segment(bool v) {
      final selected = value == v;
      return Pressable(
        onPressed: change == null ? null : () => change(v),
        semantics: SemanticsProperties(
          checked: selected,
          inMutuallyExclusiveGroup: true,
          label: '$label: ${v ? t.trueLabel : t.falseLabel}',
        ),
        builder: (context, s) => FocusRing(
          visible: s.focused,
          radius: ThRadius.sm,
          child: AnimatedContainer(
            duration: th.duration(ThMotion.durationFast),
            constraints: const BoxConstraints(minHeight: ThSize.hit - 2 * Sp.x1, minWidth: Sp.x14 + Sp.x4),
            padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: selected ? c.accent : (s.enabled && (s.hovered || s.pressed) ? c.paperCard : Th.transparent),
              borderRadius: BorderRadius.circular(ThRadius.sm),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: Sp.x1,
              children: [
                if (selected) Icon(LucideIcons.check, size: ThSize.iconSm, color: c.onAccent),
                Text(
                  v ? t.trueLabel : t.falseLabel,
                  style: th.text.label.copyWith(color: selected ? c.onAccent : c.inkSoft),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Semantics(
      label: label,
      container: true,
      explicitChildNodes: true,
      child: Container(
        padding: const EdgeInsets.all(Sp.x1),
        decoration: BoxDecoration(
          color: c.paperShade,
          borderRadius: BorderRadius.circular(ThRadius.md),
          border: Border.all(color: c.rule, width: Th.border),
        ),
        child: Row(mainAxisSize: MainAxisSize.min, spacing: Sp.x1, children: [segment(true), segment(false)]),
      ),
    );
  }
}

// ---------------------------------------------------------- short answer

/// The answer field of a `short_answer` question: the numeric keyboard on
/// phones, validated against `answerFormat` (charset, shape, cells) with the
/// hint "Ví dụ: -2,5". Phone decimal pads have no minus key, so a number
/// field carries a "±" button ("Đổi dấu"). Review shows the answer beside
/// the key and the accepted alternatives.
class ExamShortAnswerField extends StatefulWidget {
  const ExamShortAnswerField({
    required this.question,
    required this.questionLabel,
    required this.value,
    required this.onChanged,
    this.reveal = false,
    super.key,
  });

  final ShortAnswerQuestion question;
  final String questionLabel;
  final String value;

  /// null → read-only.
  final ValueChanged<String>? onChanged;
  final bool reveal;

  @override
  State<ExamShortAnswerField> createState() => _ExamShortAnswerFieldState();
}

class _ExamShortAnswerFieldState extends State<ExamShortAnswerField> {
  late final _controller = TextEditingController(text: widget.value);
  final _focus = FocusNode(debugLabel: 'ExamShortAnswer');

  @override
  void initState() {
    super.initState();
    _focus.addListener(_repaint);
  }

  void _repaint() => setState(() {});

  @override
  void didUpdateWidget(ExamShortAnswerField old) {
    super.didUpdateWidget(old);
    // Controlled: an outside change (another device, a reset) replaces the
    // text; our own echo does not move the caret.
    if (widget.value != _controller.text) _controller.text = widget.value;
  }

  @override
  void dispose() {
    _focus.removeListener(_repaint);
    _focus.dispose();
    _controller.dispose();
    super.dispose();
  }

  void _toggleSign() {
    final s = _controller.text.trim();
    final next = s.startsWith('-') || s.startsWith('−') ? s.substring(1) : '-$s';
    _controller.value = TextEditingValue(
      text: next,
      selection: TextSelection.collapsed(offset: next.length),
    );
    widget.onChanged?.call(next);
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = ExamScope.stringsOf(context);
    final q = widget.question;
    final format = q.format;
    final number = format.charset == AnswerCharset.number;
    final problem = validateShortAnswer(widget.value, format);
    final error = switch (problem) {
      null => null,
      ShortAnswerProblem.charset => t.errorCharset,
      ShortAnswerProblem.shape => t.errorShape,
      ShortAnswerProblem.length => fill(t.errorLength, {'cells': format.cells}),
    };
    final readOnly = widget.onChanged == null;

    if (widget.reveal) return _review(context);

    final focused = _focus.hasFocus;
    final edge = error != null ? c.danger : (focused ? c.accent : c.ruleStrong);
    final field = m.TextField(
      controller: _controller,
      focusNode: _focus,
      readOnly: readOnly,
      keyboardType: number ? const TextInputType.numberWithOptions(decimal: true, signed: true) : TextInputType.text,
      autocorrect: false,
      enableSuggestions: !number,
      textInputAction: TextInputAction.done,
      onChanged: widget.onChanged,
      style: th.text.body.copyWith(color: c.ink, fontFamily: ThFonts.mono, package: ThFonts.package),
      cursorColor: c.accent,
      decoration: m.InputDecoration.collapsed(
        hintText: number ? '-2,5' : null,
        hintStyle: th.text.body.copyWith(color: c.inkFaint, fontFamily: ThFonts.mono, package: ThFonts.package),
      ),
    );
    return m.Material(
      type: m.MaterialType.transparency,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x1 + Sp.x1 / 2,
        children: [
          ExcludeSemantics(child: Text(t.shortAnswerField, style: th.text.label)),
          Row(
            mainAxisSize: MainAxisSize.min,
            spacing: Sp.x2,
            children: [
              Semantics(
                label: fill(t.shortAnswerLabel, {'question': widget.questionLabel}),
                hint: error ?? (number ? t.shortAnswerHint : fill(t.shortAnswerTextHint, {'cells': format.cells})),
                child: FocusRing(
                  visible: focused,
                  radius: ThRadius.md,
                  child: Container(
                    // Wide enough for the cells plus a little air.
                    width: Sp.x6 * (format.cells + 2),
                    constraints: BoxConstraints(minHeight: th.sizes.controlMd),
                    padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x2),
                    alignment: Alignment.centerLeft,
                    decoration: BoxDecoration(
                      color: readOnly ? c.paperShade : c.paperCard,
                      borderRadius: BorderRadius.circular(ThRadius.md),
                      border: Border.all(color: edge, width: Th.border),
                    ),
                    child: field,
                  ),
                ),
              ),
              if (number && !readOnly)
                ThIconButton(
                  icon: LucideIcons.diff,
                  label: t.toggleSign,
                  variant: ThIconButtonVariant.secondary,
                  onPressed: _toggleSign,
                ),
            ],
          ),
          Semantics(
            liveRegion: error != null,
            child: Text(
              error ?? (number ? t.shortAnswerHint : fill(t.shortAnswerTextHint, {'cells': format.cells})),
              style: th.text.small.copyWith(color: error != null ? c.danger : c.inkFaint),
            ),
          ),
        ],
      ),
    );
  }

  Widget _review(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final t = ExamScope.stringsOf(context);
    final q = widget.question;
    final given = widget.value.trim();
    final right = given.isNotEmpty && matchesShortAnswer(q, given);
    TextStyle mono(Color color) => th.text.body.copyWith(
      color: color,
      fontFamily: ThFonts.mono,
      package: ThFonts.package,
      fontWeight: FontWeight.w600,
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x1,
      children: [
        Wrap(
          spacing: Sp.x2,
          runSpacing: Sp.x1,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text('${t.yourAnswer}:', style: th.text.small),
            Text(given.isEmpty ? t.noAnswer : given, style: mono(given.isEmpty ? c.inkFaint : c.ink)),
            if (q.answer != null)
              ExamMark(correct: right, label: right ? t.correct : (given.isEmpty ? t.unanswered : t.wrong)),
          ],
        ),
        if (q.answer case final key?)
          Wrap(
            spacing: Sp.x2,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text('${t.correctAnswer}:', style: th.text.small),
              Text(key, style: mono(c.success)),
            ],
          ),
        if (q.accept.isNotEmpty) Text('${t.accepted}: ${q.accept.join('; ')}', style: th.text.small),
      ],
    );
  }
}

// ----------------------------------------------------------------- essay

/// The answer field of an `essay` question: a multi-line field, and below
/// it whatever the app adds ([attachment], e.g. a photo of handwritten
/// work). Review shows the text read-only.
class ExamEssayField extends StatefulWidget {
  const ExamEssayField({
    required this.question,
    required this.questionLabel,
    required this.value,
    required this.onChanged,
    this.attachment,
    super.key,
  });

  final EssayQuestion question;
  final String questionLabel;
  final String value;

  /// null → read-only.
  final ValueChanged<String>? onChanged;
  final Widget? attachment;

  @override
  State<ExamEssayField> createState() => _ExamEssayFieldState();
}

class _ExamEssayFieldState extends State<ExamEssayField> {
  late final _controller = TextEditingController(text: widget.value);

  @override
  void didUpdateWidget(ExamEssayField old) {
    super.didUpdateWidget(old);
    if (widget.value != _controller.text) _controller.text = widget.value;
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = ExamScope.stringsOf(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x2,
      children: [
        ThTextField(
          label: fill(t.essayLabel, {'question': widget.questionLabel}),
          controller: _controller,
          multiline: true,
          rows: 5,
          readOnly: widget.onChanged == null,
          onChanged: widget.onChanged,
        ),
        ?widget.attachment,
      ],
    );
  }
}

/// The answer as the controls need it.
extension ExamAnswerValues on ExamAnswer? {
  /// The picked MCQ key.
  String? get choice => switch (this) {
    McqAnswer(:final key) => key,
    _ => null,
  };

  /// The statement values of a true/false answer.
  Map<String, bool> get statements => switch (this) {
    TrueFalseAnswer(:final values) => values,
    _ => const {},
  };

  /// The text of a short answer or essay.
  String get text => switch (this) {
    TextAnswer(:final text) => text,
    _ => '',
  };
}
