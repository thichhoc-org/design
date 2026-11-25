import 'package:flutter/widgets.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import '../model.dart';
import '../scope.dart';
import '../ui.dart';

/// One figure: the app's image (through `ExamScope.figureBuilder`) or, when
/// there is none, an outlined placeholder with the alt text — the exam
/// widgets never load an image themselves. Read by screen readers as its
/// [ExamFigure.alt]; the caption ("Hình 1") under it.
class ExamFigureView extends StatelessWidget {
  const ExamFigureView(this.figure, {super.key});

  final ExamFigure figure;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final builder = ExamScope.maybeOf(context)?.figureBuilder;
    final image = builder != null
        ? builder(context, figure)
        : Container(
            constraints: const BoxConstraints(minHeight: Sp.x14 * 2),
            padding: const EdgeInsets.all(Sp.x3),
            decoration: BoxDecoration(
              color: c.paperShade,
              borderRadius: BorderRadius.circular(ThRadius.sm),
              border: Border.all(color: c.rule, width: Th.border),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              spacing: Sp.x2,
              children: [
                Icon(LucideIcons.image, size: ThSize.iconLg, color: c.inkFaint),
                Text(figure.alt, textAlign: TextAlign.center, style: th.text.small),
              ],
            ),
          );
    return Semantics(
      container: true,
      image: true,
      label: figure.alt,
      child: ExcludeSemantics(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          spacing: Sp.x1,
          children: [
            image,
            if (figure.caption case final caption?) Text(caption, textAlign: TextAlign.center, style: th.text.caption),
          ],
        ),
      ),
    );
  }
}

/// A stem with its figures: `right` figures beside it on wide screens (at
/// most 60 % of the width), everything else — and every figure on a phone —
/// below it.
class ExamStemWithFigures extends StatelessWidget {
  const ExamStemWithFigures({required this.stem, required this.figures, super.key});

  final Widget stem;
  final List<ExamFigure> figures;

  /// Narrower than this, `right` figures go below.
  static const double _sideBySideMin = ThBreakpoint.sm;

  @override
  Widget build(BuildContext context) {
    if (figures.isEmpty) return stem;
    return LayoutBuilder(
      builder: (context, box) {
        final wide = box.maxWidth >= _sideBySideMin;
        final right = wide ? figures.where((f) => f.placement == FigurePlacement.right).toList() : <ExamFigure>[];
        final below = figures.where((f) => !right.contains(f)).toList();
        Widget sized(ExamFigure f, double max) => Align(
          alignment: Alignment.center,
          child: SizedBox(width: box.maxWidth * (f.width ?? max).clamp(0.0, max), child: ExamFigureView(f)),
        );
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          spacing: Sp.x3,
          children: [
            if (right.isEmpty)
              stem
            else
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: Sp.x4,
                children: [
                  Expanded(child: stem),
                  Column(
                    mainAxisSize: MainAxisSize.min,
                    spacing: Sp.x2,
                    children: [for (final f in right) sized(f, .6)],
                  ),
                ],
              ),
            for (final f in below) sized(f, 1),
          ],
        );
      },
    );
  }
}
