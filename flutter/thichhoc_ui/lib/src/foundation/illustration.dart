import 'package:flutter/widgets.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../theme.dart';
import '../tokens.g.dart';

// The generated illustrations (packages/ui/scripts/illustrations.mjs) as
// widgets. Not exported: ThResultIllustration and ThEmptyState draw them.

/// A bundled illustration [asset] (light palette) drawn in the current
/// scheme's palette, [width] × [height], decorative.
class ThemedIllustration extends StatelessWidget {
  const ThemedIllustration(this.asset, {required this.width, required this.height, super.key});

  /// Path inside the package, e.g. `assets/illustrations/empty_empty.svg`.
  final String asset;
  final double width;
  final double height;

  @override
  Widget build(BuildContext context) {
    return SvgPicture.asset(
      asset,
      package: ThFonts.package,
      width: width,
      height: height,
      excludeFromSemantics: true,
      colorMapper: SchemeColors(context.th.colors),
    );
  }
}

/// The drawings are stored in the light palette; this maps each light token
/// colour to the same token in [colors]. Colours that are not tokens (the
/// daisy from @thichhoc-org/brand) pass through untouched.
@immutable
class SchemeColors extends ColorMapper {
  const SchemeColors(this.colors);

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

  static final _light = {for (final (i, c) in _palette(ThColors.light).indexed) c.toARGB32(): i};

  @override
  Color substitute(String? id, String elementName, String attributeName, Color color) {
    final i = _light[color.toARGB32()];
    return i == null ? color : _palette(colors)[i];
  }

  @override
  bool operator ==(Object other) => other is SchemeColors && other.colors == colors;

  @override
  int get hashCode => colors.hashCode;
}
