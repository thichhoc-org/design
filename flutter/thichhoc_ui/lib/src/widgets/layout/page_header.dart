import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../icons.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../button.dart';

/// The top of a page: back link or breadcrumb, title, description, actions.
/// It adds no side padding, so inside the page frame ([ThAppShell]'s
/// content, [ThFrame]) its edge is the content edge — the header logo's
/// edge. Spec: docs/components/page-header.md.
class ThPageHeader extends StatelessWidget {
  const ThPageHeader({
    required this.title,
    this.description,
    this.breadcrumb,
    this.onBack,
    this.backLabel = 'Quay lại',
    this.actions = const [],
    super.key,
  });

  /// The page title (a heading for screen readers).
  final String title;

  /// One or two sentences under the title, in the lead style.
  final String? description;

  /// Slot above the title for a breadcrumb trail.
  final Widget? breadcrumb;

  /// Shows a back link above the title.
  final VoidCallback? onBack;

  /// The back link's text.
  final String backLabel;

  /// The page's main actions: beside the title from `sm` (of the header's
  /// own width), under it below.
  final List<Widget> actions;

  static const _actionsShare = 0.6;

  @override
  Widget build(BuildContext context) {
    final text = context.th.text;
    final back = onBack;
    final heading = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x2,
      children: [
        Semantics(header: true, child: Text(title, style: text.h1)),
        if (description case final d?) Text(d, style: text.lead),
      ],
    );
    final actionRow = Wrap(
      spacing: Sp.x3,
      runSpacing: Sp.x3,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: actions,
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x3,
      children: [
        if (back != null || breadcrumb != null)
          Wrap(
            spacing: Sp.x4,
            runSpacing: Sp.x2,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              if (back != null)
                // pulled out by its own padding, so the chevron sits on the
                // content edge
                Transform.translate(
                  offset: Offset(Directionality.of(context) == TextDirection.rtl ? Sp.x3 : -Sp.x3, 0),
                  child: ThButton(
                    label: backLabel,
                    onPressed: back,
                    variant: ThButtonVariant.ghost,
                    size: ThButtonSize.sm,
                    leading: const Icon(ThIcons.back),
                  ),
                ),
              ?breadcrumb,
            ],
          ),
        LayoutBuilder(
          builder: (context, box) {
            if (actions.isEmpty) return heading;
            if (box.maxWidth < ThBreakpoint.sm) {
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: Sp.x4,
                children: [heading, actionRow],
              );
            }
            return Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: Sp.x6,
              children: [
                Expanded(child: heading),
                // room for the title first: the actions wrap before they
                // take more than this share
                ConstrainedBox(
                  constraints: BoxConstraints(maxWidth: box.maxWidth * _actionsShare),
                  child: actionRow,
                ),
              ],
            );
          },
        ),
      ],
    );
  }
}
