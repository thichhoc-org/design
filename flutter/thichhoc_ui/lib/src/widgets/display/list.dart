import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../button.dart';
import '../empty_state.dart';
import '../layout/frame.dart';
import '../layout/grid.dart';
import '../skeleton.dart';

/// Grid mode of a [ThList]: items in [columns] per breakpoint (window width),
/// [gap] apart — usually one [ThCard] each.
@immutable
class ThListGrid {
  const ThListGrid({this.columns = const ThGridSpan(base: 1, sm: 2, lg: 3), this.gap = ThGap.md});

  final ThGridSpan columns;
  final ThGap gap;
}

/// A list of records with a header, a footer, loading and empty states, a
/// load-more button and a pagination slot — React's `List`. Spec:
/// docs/components/list.md.
///
/// Rows (usually [ThListRow]s) with `rule` lines between them, in a bordered
/// box by default; a card grid with [grid]. Not a scroll view: put it in one,
/// and page long lists ([pagination], [onLoadMore]).
class ThList<T> extends StatelessWidget {
  const ThList({
    required this.items,
    required this.itemBuilder,
    this.header,
    this.footer,
    this.bordered = true,
    this.grid,
    this.loading = false,
    this.empty,
    this.onLoadMore,
    this.loadingMore = false,
    this.hasMore = true,
    this.loadMoreLabel,
    this.pagination,
    this.label,
    super.key,
  });

  final List<T> items;
  final Widget Function(BuildContext context, T item, int index) itemBuilder;
  final Widget? header;
  final Widget? footer;

  /// A `paperCard` box around the rows (row mode only).
  final bool bordered;

  /// Grid mode.
  final ThListGrid? grid;

  /// Skeletons replace the items.
  final bool loading;

  /// Shown when [items] is empty and not [loading]; defaults to a
  /// [ThEmptyState] titled `strings.noData` with the `empty` drawing.
  final Widget? empty;

  /// Shows the load-more button (cursor-based feeds without a known total;
  /// with a total, pass a `ThPagination` in [pagination]).
  final VoidCallback? onLoadMore;

  /// The load-more button shows its spinner.
  final bool loadingMore;

  /// False hides the load-more button.
  final bool hasMore;

  /// Defaults to `strings.loadMore` ("Tải thêm").
  final String? loadMoreLabel;

  /// A pagination under the list, end-aligned.
  final Widget? pagination;

  /// The list's accessible name.
  final String? label;

  /// Skeleton rows (or cards) while [loading].
  static const skeletonCount = 3;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final rule = BorderSide(color: c.rule, width: Th.border);
    final g = grid;

    Widget body;
    if (loading) {
      body = Semantics(
        container: true,
        liveRegion: true,
        label: s.loading,
        child: ExcludeSemantics(
          child: g == null
              ? _rows(context, [for (var i = 0; i < skeletonCount; i++) const _SkeletonRow()])
              : _grid(context, g, [
                  for (var i = 0; i < skeletonCount; i++) const ThSkeleton(shape: ThSkeletonShape.block),
                ]),
        ),
      );
    } else if (items.isEmpty) {
      body = empty ?? ThEmptyState(title: s.noData, illustration: ThEmptyStateIllustration.empty);
    } else {
      final built = [for (final (i, item) in items.indexed) itemBuilder(context, item, i)];
      body = g == null ? _rows(context, built) : _grid(context, g, built);
    }

    final headerBox = header == null
        ? null
        : Container(
            padding: EdgeInsets.symmetric(horizontal: g == null && bordered ? th.sizes.inset : 0, vertical: Sp.x3),
            decoration: BoxDecoration(border: g == null ? Border(bottom: rule) : null),
            child: DefaultTextStyle.merge(
              style: th.text.label.copyWith(color: c.ink),
              child: header!,
            ),
          );
    final footerBox = footer == null
        ? null
        : Container(
            padding: EdgeInsets.symmetric(horizontal: g == null && bordered ? th.sizes.inset : 0, vertical: Sp.x3),
            decoration: BoxDecoration(border: g == null ? Border(top: rule) : null),
            child: DefaultTextStyle.merge(
              style: th.text.small.copyWith(color: c.inkSoft),
              child: footer!,
            ),
          );

    Widget list = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [?headerBox, body, ?footerBox],
    );
    if (g == null && bordered) {
      list = Container(
        decoration: BoxDecoration(
          color: c.paperCard,
          borderRadius: BorderRadius.circular(ThRadius.lg),
          border: Border.all(color: c.rule, width: Th.border),
        ),
        child: ClipRRect(borderRadius: BorderRadius.circular(ThRadius.lg - Th.border), child: list),
      );
    }

    final more = onLoadMore;
    return Semantics(
      container: true,
      label: label,
      explicitChildNodes: true,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          list,
          if (more != null && hasMore && !loading)
            Padding(
              padding: const EdgeInsets.only(top: Sp.x3),
              child: Center(
                child: ThButton(
                  label: loadMoreLabel ?? s.loadMore,
                  onPressed: more,
                  variant: ThButtonVariant.secondary,
                  size: ThButtonSize.sm,
                  loading: loadingMore,
                ),
              ),
            ),
          if (pagination case final p?)
            Padding(
              padding: const EdgeInsets.only(top: Sp.x3),
              child: Align(alignment: AlignmentDirectional.centerEnd, child: p),
            ),
        ],
      ),
    );
  }

  /// Rows with a rule between them.
  Widget _rows(BuildContext context, List<Widget> rows) {
    final rule = BorderSide(color: context.th.colors.rule, width: Th.border);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        for (final (i, r) in rows.indexed)
          i == 0
              ? r
              : DecoratedBox(
                  decoration: BoxDecoration(border: Border(top: rule)),
                  child: r,
                ),
      ],
    );
  }

  /// Items in rows of `columns`, sharing each row's height.
  Widget _grid(BuildContext context, ThListGrid g, List<Widget> cells) {
    final cols = g.columns.at(ThScreen.ofContext(context));
    final gap = g.gap.value;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: gap,
      children: [
        for (var start = 0; start < cells.length; start += cols)
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: gap,
              children: [
                for (var i = start; i < start + cols; i++)
                  Expanded(child: i < cells.length ? cells[i] : const SizedBox.shrink()),
              ],
            ),
          ),
      ],
    );
  }
}

/// A loading row: an avatar circle beside two lines.
class _SkeletonRow extends StatelessWidget {
  const _SkeletonRow();

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Container(
      constraints: BoxConstraints(minHeight: th.sizes.row),
      padding: EdgeInsets.symmetric(horizontal: th.sizes.inset, vertical: Sp.x2),
      child: const Row(
        spacing: Sp.x3,
        children: [
          ThSkeleton(shape: ThSkeletonShape.circle),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              spacing: Sp.x2,
              children: [
                ThSkeleton(),
                FractionallySizedBox(widthFactor: 0.6, child: ThSkeleton()),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
