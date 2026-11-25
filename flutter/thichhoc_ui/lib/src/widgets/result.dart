import 'package:flutter/widgets.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../foundation/metrics.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// [ThResult] statuses — the same values as React's `status`.
enum ThResultStatus {
  /// A flow finished well.
  success('success'),

  /// Something to know.
  info('info'),

  /// Done, with something to check.
  warning('warning'),

  /// The flow failed.
  error('error'),

  /// 403: no access.
  forbidden('forbidden'),

  /// 404: no such page.
  notFound('not_found'),

  /// 500: the server failed.
  serverError('server_error');

  const ThResultStatus(this._file);

  final String _file;

  /// The bundled illustration (flutter/thichhoc_ui/assets/illustrations).
  String get asset => 'assets/illustrations/result_$_file.svg';
}

/// The outcome of a whole flow, or why a page cannot be shown — React's
/// `Result`. Spec: docs/components/result.md.
///
/// An illustration (the status's drawing, generated with the web's, in the
/// current scheme's palette), a [title], a [body], [actions] and an optional
/// [child]. 403, 404 and 500 default their title and body to the theme's
/// strings.
class ThResult extends StatelessWidget {
  const ThResult({
    this.status = ThResultStatus.info,
    this.title,
    this.body,
    this.actions = const [],
    this.child,
    this.illustration,
    this.showIllustration = true,
    super.key,
  });

  final ThResultStatus status;

  /// Required unless [status] is forbidden, notFound or serverError.
  final String? title;

  /// One or two sentences.
  final String? body;

  /// The way on: one primary, one secondary [ThButton].
  final List<Widget> actions;

  /// Extra content under the actions (a details card).
  final Widget? child;

  /// Replaces the status drawing.
  final Widget? illustration;

  /// False hides the illustration.
  final bool showIllustration;

  /// Size of the drawings.
  static const illustrationSize = Size(ThSpace.unit * 50, ThSpace.unit * 40);

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final s = th.strings;
    final (String? defaultTitle, String? defaultBody) = switch (status) {
      ThResultStatus.forbidden => (s.forbiddenTitle, s.forbiddenBody),
      ThResultStatus.notFound => (s.notFoundTitle, s.notFoundBody),
      ThResultStatus.serverError => (s.serverErrorTitle, s.serverErrorBody),
      _ => (null, null),
    };
    final heading = title ?? defaultTitle;
    assert(heading != null, 'ThResult needs a title for status ${status.name}.');
    final text = body ?? defaultBody;
    final failed = status == ThResultStatus.error || status == ThResultStatus.serverError;
    return Semantics(
      container: true,
      liveRegion: failed,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: Sp.x10, horizontal: Sp.x4),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (showIllustration)
              Padding(
                padding: const EdgeInsets.only(bottom: Sp.x6),
                child: ExcludeSemantics(
                  child: SizedBox.fromSize(
                    size: illustrationSize,
                    child: illustration ?? ThResultIllustration(status),
                  ),
                ),
              ),
            if (heading != null)
              Semantics(
                header: true,
                child: Text(heading, textAlign: TextAlign.center, style: th.text.h3),
              ),
            if (text != null)
              Padding(
                padding: const EdgeInsets.only(top: Sp.x2),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: ThSize.appWidth),
                  child: Text(text, textAlign: TextAlign.center, style: th.text.body),
                ),
              ),
            if (actions.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: Sp.x6),
                child: Wrap(
                  alignment: WrapAlignment.center,
                  spacing: Sp.x2,
                  runSpacing: Sp.x2,
                  children: actions,
                ),
              ),
            if (child case final c?) Padding(padding: const EdgeInsets.only(top: Sp.x6), child: c),
          ],
        ),
      ),
    );
  }
}

/// The drawing of a [ThResultStatus], in the current scheme's palette —
/// decorative, for a custom layout around it.
class ThResultIllustration extends StatelessWidget {
  const ThResultIllustration(this.status, {super.key});

  final ThResultStatus status;

  @override
  Widget build(BuildContext context) {
    return SvgPicture.asset(
      status.asset,
      package: ThFonts.package,
      width: ThResult.illustrationSize.width,
      height: ThResult.illustrationSize.height,
      excludeFromSemantics: true,
      colorMapper: _SchemeColors(context.th.colors),
    );
  }
}

/// The drawings are stored in the light palette; this maps each light token
/// colour to the same token in [colors]. Colours that are not tokens (the
/// daisy from @thichhoc/brand) pass through untouched.
@immutable
class _SchemeColors extends ColorMapper {
  const _SchemeColors(this.colors);

  final ThColors colors;

  static List<Color> _palette(ThColors c) => [
    c.paperShade,
    c.paperCard,
    c.inkSoft,
    c.accent,
    c.accentSoft,
    c.leaf,
    c.pollen,
    c.rule,
    c.ruleStrong,
    c.success,
    c.successSoft,
    c.warning,
    c.warningSoft,
    c.danger,
    c.dangerSoft,
  ];

  static final _light = {
    for (final (i, c) in _palette(ThColors.light).indexed) c.toARGB32(): i,
  };

  @override
  Color substitute(String? id, String elementName, String attributeName, Color color) {
    final i = _light[color.toARGB32()];
    return i == null ? color : _palette(colors)[i];
  }

  @override
  bool operator ==(Object other) => other is _SchemeColors && other.colors == colors;

  @override
  int get hashCode => colors.hashCode;
}
