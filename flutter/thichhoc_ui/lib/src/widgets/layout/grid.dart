import 'package:flutter/widgets.dart';

import '../../tokens.g.dart';
import 'frame.dart';

/// Columns of a [ThGrid].
const int thGridColumns = 12;

/// Space between a [ThGrid]'s columns and rows.
enum ThGridGutter {
  /// The page gutter: [ThSpace.gutter] on phones, [ThSpace.gutterWide] from
  /// `sm` — a gap as wide as the page's own edge. The default.
  page,

  /// Always [ThSpace.gutter].
  gutter,

  /// No gap.
  none,
}

/// Columns (1–12) a [ThGridItem] spans per breakpoint, mobile first: each
/// applies from its width up and inherits the one below when null.
@immutable
class ThGridSpan {
  const ThGridSpan({this.base = thGridColumns, this.sm, this.md, this.lg, this.xl});

  /// The same span at every width.
  const ThGridSpan.all(int span) : this(base: span);

  final int base;
  final int? sm;
  final int? md;
  final int? lg;
  final int? xl;

  /// The span in effect on [screen], clamped to 1–12.
  int at(ThScreen screen) {
    var span = base;
    for (final (s, v) in [(ThScreen.sm, sm), (ThScreen.md, md), (ThScreen.lg, lg), (ThScreen.xl, xl)]) {
      if (s.index > screen.index) break;
      if (v != null) span = v;
    }
    return span.clamp(1, thGridColumns);
  }
}

/// One cell of a [ThGrid].
class ThGridItem extends StatelessWidget {
  const ThGridItem({required this.child, this.span = const ThGridSpan(), super.key});

  /// Default: 12 (full width) at every width. Typical:
  /// `ThGridSpan(base: 12, md: 6, lg: 4)`.
  final ThGridSpan span;
  final Widget child;

  @override
  Widget build(BuildContext context) => child;
}

/// A 12-column grid; breakpoints come from the tokens and, as on the web,
/// from the window's width. Items fill rows in order, an item that does not
/// fit starts the next row, and the items of a row share its height (CSS
/// grid's stretch). Spec: docs/components/grid.md.
class ThGrid extends StatelessWidget {
  const ThGrid({required this.children, this.gutter = ThGridGutter.page, super.key});

  final List<ThGridItem> children;
  final ThGridGutter gutter;

  @override
  Widget build(BuildContext context) {
    final window = MediaQuery.sizeOf(context).width;
    final screen = ThScreen.of(window);
    final gap = switch (gutter) {
      ThGridGutter.page => thPageGutter(window),
      ThGridGutter.gutter => ThSpace.gutter,
      ThGridGutter.none => 0.0,
    };

    // Rows by auto-placement: an item that does not fit the rest of the row
    // starts the next one.
    final rows = <List<(ThGridItem, int)>>[];
    var used = thGridColumns;
    for (final item in children) {
      final span = item.span.at(screen);
      if (used + span > thGridColumns) {
        rows.add([]);
        used = 0;
      }
      rows.last.add((item, span));
      used += span;
    }

    return LayoutBuilder(
      builder: (context, box) {
        final column = (box.maxWidth - gap * (thGridColumns - 1)) / thGridColumns;
        double width(int span) => column * span + gap * (span - 1);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          spacing: gap,
          children: [
            for (final row in rows)
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: gap,
                  children: [for (final (item, span) in row) SizedBox(width: width(span), child: item)],
                ),
              ),
          ],
        );
      },
    );
  }
}
