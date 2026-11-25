import 'package:flutter/widgets.dart';

import 'model.dart';
import 'strings.dart';

/// Builds the image of a figure. The exam widgets never load anything
/// themselves: the app resolves [ExamFigure.src] (relative to the exam
/// file, or an https URL) and draws it, e.g. with `SvgPicture` or
/// `Image.network`.
typedef ExamFigureBuilder = Widget Function(BuildContext context, ExamFigure figure);

/// What every exam widget below `ExamView` shares: the strings, the figure
/// builder and how questions are named. Widgets used on their own fall back
/// to the theme locale's strings and a placeholder for figures.
class ExamScope extends InheritedWidget {
  const ExamScope({
    required this.strings,
    required super.child,
    this.figureBuilder,
    this.numbersRepeat = false,
    super.key,
  });

  final ExamStrings strings;
  final ExamFigureBuilder? figureBuilder;

  /// Question numbers repeat across parts: labels name the part too.
  final bool numbersRepeat;

  static ExamScope? maybeOf(BuildContext context) => context.dependOnInheritedWidgetOfExactType<ExamScope>();

  /// The strings in effect at [context].
  static ExamStrings stringsOf(BuildContext context) => maybeOf(context)?.strings ?? ExamStrings.resolve(context);

  /// "Câu 3" — or "PHẦN II, câu 1" when numbers repeat.
  static String questionLabel(BuildContext context, Question question, {ExamPart? part}) {
    final scope = maybeOf(context);
    final t = scope?.strings ?? ExamStrings.resolve(context);
    if ((scope?.numbersRepeat ?? false) && part != null) {
      return fill(t.questionInPart, {'part': part.label, 'n': question.n});
    }
    return fill(t.question, {'n': question.n});
  }

  @override
  bool updateShouldNotify(ExamScope old) =>
      old.strings != strings || old.figureBuilder != figureBuilder || old.numbersRepeat != numbersRepeat;
}
