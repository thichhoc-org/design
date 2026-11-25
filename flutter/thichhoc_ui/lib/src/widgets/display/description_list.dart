import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../layout/frame.dart';
import '../layout/grid.dart';

/// One label/value pair of a [ThDescriptionList]: a text [value] or any
/// [child].
@immutable
class ThDescriptionItem {
  const ThDescriptionItem({required this.label, this.value, this.child, this.span = 1})
    : assert(value != null || child != null, 'Give the item a value or a child.');

  final String label;
  final String? value;

  /// Any widget as the value (a badge, a link); wins over [value].
  final Widget? child;

  /// Columns it spans, up to the current column count.
  final int span;
}

/// Where a [ThDescriptionList]'s labels sit.
enum ThDescriptionLayout {
  /// Label above its value. The default.
  vertical,

  /// Label beside its value, in the first 2⁄5 of the item.
  horizontal,
}

/// Read-only label/value pairs in a grid — React's `DescriptionList` (Ant's
/// Descriptions). Spec: docs/components/description-list.md.
///
/// [columns] per breakpoint of the window width, as [ThGrid]: by default 1 on
/// phones, 2 from `sm`, 3 from `lg`. Items flow in order.
class ThDescriptionList extends StatelessWidget {
  const ThDescriptionList({
    required this.items,
    this.columns = const ThGridSpan(base: 1, sm: 2, lg: 3),
    this.layout = ThDescriptionLayout.vertical,
    this.bordered = false,
    this.title,
    super.key,
  });

  final List<ThDescriptionItem> items;
  final ThGridSpan columns;
  final ThDescriptionLayout layout;

  /// A box with `rule` lines between every cell.
  final bool bordered;

  /// Heading above the list.
  final String? title;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final cols = columns.at(ThScreen.of(MediaQuery.sizeOf(context).width));

    // Rows by auto-placement: an item that does not fit starts the next row.
    final rows = <List<(ThDescriptionItem, int)>>[];
    var used = cols;
    for (final item in items) {
      final span = item.span.clamp(1, cols);
      if (used + span > cols) {
        rows.add([]);
        used = 0;
      }
      rows.last.add((item, span));
      used += span;
    }

    final gapX = bordered ? Th.border : Sp.x6;
    final gapY = bordered ? Th.border : Sp.x4;
    final grid = LayoutBuilder(
      builder: (context, box) {
        // A bordered box spends its border inside the width.
        final inner = box.maxWidth - (bordered ? Th.border * 2 : 0);
        final col = (inner - gapX * (cols - 1)) / cols;
        double width(int span) => col * span + gapX * (span - 1);
        Widget row(List<(ThDescriptionItem, int)> cells) {
          final filled = cells.fold(0, (n, e) => n + e.$2);
          return IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: gapX,
              children: [
                for (final (item, span) in cells) SizedBox(width: width(span), child: _Cell(item, layout, bordered)),
                // A short last row keeps a blank cell, so the lines close.
                if (bordered && filled < cols)
                  SizedBox(
                    width: width(cols - filled),
                    child: ColoredBox(color: c.paperCard),
                  ),
              ],
            ),
          );
        }

        final column = Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          spacing: gapY,
          children: [for (final r in rows) row(r)],
        );
        if (!bordered) return column;
        return SizedBox(
          width: box.maxWidth,
          child: Container(
            // The rule shows through the 1-wide gaps between cells.
            decoration: BoxDecoration(
              color: c.rule,
              borderRadius: BorderRadius.circular(ThRadius.lg),
              border: Border.all(color: c.rule, width: Th.border),
            ),
            child: ClipRRect(borderRadius: BorderRadius.circular(ThRadius.lg - Th.border), child: column),
          ),
        );
      },
    );
    final heading = title;
    if (heading == null) return grid;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x3,
      children: [
        Semantics(header: true, child: Text(heading, style: th.text.title)),
        grid,
      ],
    );
  }
}

class _Cell extends StatelessWidget {
  const _Cell(this.item, this.layout, this.bordered);

  final ThDescriptionItem item;
  final ThDescriptionLayout layout;
  final bool bordered;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final label = Text(item.label, style: th.text.small.copyWith(color: c.inkFaint));
    final value = DefaultTextStyle.merge(
      style: th.text.body.copyWith(color: c.ink),
      child: item.child ?? Text(item.value!),
    );
    const pad = EdgeInsets.symmetric(vertical: Sp.x3, horizontal: Sp.x4);
    final Widget body;
    if (layout == ThDescriptionLayout.vertical) {
      final stack = Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x1,
        children: [label, value],
      );
      body = bordered
          ? ColoredBox(
              color: c.paperCard,
              child: Padding(padding: pad, child: stack),
            )
          : stack;
    } else if (!bordered) {
      body = Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: Sp.x3,
        children: [
          Expanded(flex: 2, child: label),
          Expanded(flex: 3, child: value),
        ],
      );
    } else {
      body = Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Expanded(
            flex: 2,
            child: ColoredBox(
              color: c.paperShade,
              child: Padding(padding: pad, child: label),
            ),
          ),
          Expanded(
            flex: 3,
            child: ColoredBox(
              color: c.paperCard,
              child: Padding(padding: pad, child: value),
            ),
          ),
        ],
      );
    }
    return MergeSemantics(child: body);
  }
}
