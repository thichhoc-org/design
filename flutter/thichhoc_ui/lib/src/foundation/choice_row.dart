import 'package:flutter/widgets.dart';

import '../theme.dart';
import '../tokens.g.dart';
import 'metrics.dart';

/// The row shared by checkbox, switch and radio options: [control] and a
/// label with an optional description, at least [ThSize.hit] tall. The whole
/// row is the caller's hit target.
class ChoiceRow extends StatelessWidget {
  const ChoiceRow({required this.control, required this.label, this.description, this.controlAtEnd = false, super.key});

  final Widget control;
  final String label;
  final String? description;

  /// Switches sit at the end of the row (settings style); boxes and dots lead.
  final bool controlAtEnd;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final texts = Expanded(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: Sp.x2 + Sp.x1 / 2),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(label, style: th.text.body.copyWith(color: th.colors.ink)),
            if (description case final d?) Text(d, style: th.text.small.copyWith(color: th.colors.inkFaint)),
          ],
        ),
      ),
    );
    // The control centres on the first line of the label.
    final lineHeight = MediaQuery.textScalerOf(context).scale(ThText.body.size) * ThText.body.lineHeight;
    final box = SizedBox(
      height: lineHeight + 2 * (Sp.x2 + Sp.x1 / 2),
      child: Center(child: control),
    );
    return ConstrainedBox(
      constraints: const BoxConstraints(minHeight: ThSize.hit),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: Sp.x3,
        children: controlAtEnd ? [texts, box] : [box, texts],
      ),
    );
  }
}
