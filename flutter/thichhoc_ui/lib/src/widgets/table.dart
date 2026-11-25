import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart' show OverflowBoxFit;
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'button.dart';
import 'checkbox.dart';
import 'empty_state.dart';
import 'icon_button.dart';
import 'radio_group.dart';
import 'select.dart';
import 'sheet.dart';
import 'skeleton.dart';
import 'spinner.dart';
import 'text_field.dart';

/// Horizontal alignment of a column's header and cells.
enum ThTableAlign { start, center, end }

/// `auto`: cards below the `sm` breakpoint of the table's own width (phones),
/// a table from `sm` (tablets). `table` / `cards` force one.
enum ThTableLayout { auto, table, cards }

/// Sort direction of a [ThTableSort].
enum ThSortDirection { asc, desc }

/// The edge a fixed column stays at while the table scrolls sideways.
enum ThTableFixed { start, end }

/// How a column shows on a card: heading, a label: value line, or not at all.
enum ThTableCard { title, field, hidden }

/// Row selection with boxes (any number) or radios (one).
enum ThTableSelectionMode { checkbox, radio }

/// One sort key. A table sorted by several keys lists them in priority order.
@immutable
class ThTableSort {
  const ThTableSort(this.key, [this.direction = ThSortDirection.asc]);

  final String key;
  final ThSortDirection direction;

  @override
  bool operator ==(Object other) => other is ThTableSort && other.key == key && other.direction == direction;

  @override
  int get hashCode => Object.hash(key, direction);

  @override
  String toString() => 'ThTableSort($key, ${direction.name})';
}

/// One choice of a column filter.
@immutable
class ThTableFilterOption {
  const ThTableFilterOption({required this.value, required this.label});

  final String value;
  final String label;
}

/// A column's filter: the chosen values go to `filters[column.key]`; the app
/// filters the rows.
@immutable
class ThTableFilter {
  const ThTableFilter({required this.options, this.multiple = true});

  final List<ThTableFilterOption> options;

  /// Tick several values (default) or choose one.
  final bool multiple;
}

/// A column of a [ThTable]. React: `TableColumn`.
@immutable
class ThTableColumn<T> {
  const ThTableColumn({
    required this.key,
    required this.header,
    this.value,
    this.cell,
    this.group,
    this.numeric = false,
    this.align,
    this.width,
    this.minWidth,
    this.ellipsis = false,
    this.sortable = false,
    this.filter,
    this.fixed,
    this.resizable = false,
    this.card = ThTableCard.field,
  });

  /// Unique; also the key of sort, filters and summary.
  final String key;

  /// Header text; also the label of the column's line on a card.
  final String header;

  /// The plain value: sorting and filtering helpers, the default cell, the
  /// card line and the row's spoken name.
  final Object? Function(T row)? value;

  /// Render slot for the cell; default the plain value as text.
  final Widget Function(BuildContext context, T row, int index)? cell;

  /// Neighbouring columns with the same group share a header above them.
  final String? group;

  /// A number: end-aligned, tabular figures (the mono face — Be Vietnam Pro
  /// has no `tnum` feature).
  final bool numeric;

  /// Default end for numeric columns, else start.
  final ThTableAlign? align;

  /// Width in logical pixels. Columns without one share the rest.
  final double? width;

  /// The narrowest a widthless column gets before the table scrolls
  /// sideways (160), and the resize minimum (64).
  final double? minWidth;

  /// One line, cut with "…".
  final bool ellipsis;

  /// The header becomes a sort button.
  final bool sortable;
  final ThTableFilter? filter;
  final ThTableFixed? fixed;

  /// A drag handle on the header's end edge (adjustable for screen readers).
  final bool resizable;
  final ThTableCard card;

  ThTableAlign get _align => align ?? (numeric ? ThTableAlign.end : ThTableAlign.start);
}

/// Row selection state; controlled. [selected] holds row keys.
@immutable
class ThTableSelection<T> {
  const ThTableSelection({
    required this.selected,
    required this.onChanged,
    this.mode = ThTableSelectionMode.checkbox,
    this.all = false,
    this.onAllChanged,
    this.enabled,
  });

  final Set<String> selected;
  final ValueChanged<Set<String>> onChanged;
  final ThTableSelectionMode mode;

  /// Every row of the query is selected, also rows on other pages. Offered
  /// once a whole page is ticked and the page's total is larger.
  final bool all;
  final ValueChanged<bool>? onAllChanged;

  /// Rows that can be selected (default all).
  final bool Function(T row)? enabled;
}

/// Expandable rows; controlled. [expanded] holds row keys.
@immutable
class ThTableExpandable<T> {
  const ThTableExpandable({required this.builder, required this.expanded, required this.onChanged, this.canExpand});

  final Widget Function(BuildContext context, T row) builder;
  final Set<String> expanded;
  final ValueChanged<Set<String>> onChanged;
  final bool Function(T row)? canExpand;
}

/// The page shown, when the app pages its data: `rows` is this page.
@immutable
class ThTablePage {
  const ThTablePage({required this.page, required this.pageSize, required this.total, required this.onPageChanged});

  /// 1-based.
  final int page;
  final int pageSize;

  /// Rows of the whole query.
  final int total;
  final ValueChanged<int> onPageChanged;
}

/// The search field above the table; controlled, the app filters.
@immutable
class ThTableSearch {
  const ThTableSearch({required this.value, required this.onChanged, this.label, this.placeholder});

  final String value;
  final ValueChanged<String> onChanged;

  /// Default the theme's `strings.tableSearch`.
  final String? label;
  final String? placeholder;
}

/// A data table — React's `Table`. Every piece of state that touches the
/// data (sort, filters, search, page, selection, expansion) is controlled:
/// the app owns the rows ([thSortRows] / [thFilterRows] help when they are
/// all in memory).
///
/// Below the `sm` breakpoint of its own width the rows become cards
/// (label: value lines); from `sm` it is a table with a fixed header, fixed
/// start/end columns and sideways scrolling when the columns do not fit.
/// Given a bounded height the rows scroll lazily inside it (10 000+ rows);
/// unbounded, every row is laid out in a column.
///
/// Keyboard: Tab reaches the rows as one stop; ↑ ↓ Home End PageUp PageDown
/// move, Space selects, Enter activates, → ← expand and collapse. Each row is
/// one semantics node read as "Header: value, …".
class ThTable<T> extends StatefulWidget {
  const ThTable({
    required this.label,
    required this.columns,
    required this.rows,
    required this.rowKey,
    this.caption,
    this.sort = const [],
    this.onSortChanged,
    this.multiSort = false,
    this.filters = const {},
    this.onFiltersChanged,
    this.search,
    this.toolbar,
    this.selection,
    this.expandable,
    this.rowActions,
    this.actionsWidth,
    this.onRowActivated,
    this.summary,
    this.loading = false,
    this.error,
    this.onRetry,
    this.empty,
    this.page,
    this.pagination,
    this.layout = ThTableLayout.auto,
    this.density,
    super.key,
  });

  /// Accessible name of the table.
  final String label;
  final String? caption;
  final List<ThTableColumn<T>> columns;
  final List<T> rows;
  final String Function(T row) rowKey;

  /// First = primary. A header tap cycles ascending → descending → unsorted.
  final List<ThTableSort> sort;
  final ValueChanged<List<ThTableSort>>? onSortChanged;

  /// A tap adds the column as a further key instead of replacing the sort.
  final bool multiSort;
  final Map<String, Set<String>> filters;
  final ValueChanged<Map<String, Set<String>>>? onFiltersChanged;
  final ThTableSearch? search;

  /// More controls beside the search.
  final Widget? toolbar;
  final ThTableSelection<T>? selection;
  final ThTableExpandable<T>? expandable;

  /// Per-row actions in a last column that stays in view.
  final Widget Function(BuildContext context, T row)? rowActions;

  /// Width of the actions column (default 2 × hit).
  final double? actionsWidth;

  /// Enter on the focused row, or a tap on it outside its controls.
  final ValueChanged<T>? onRowActivated;

  /// A totals row at the foot: column key → text.
  final Map<String, String>? summary;

  /// No rows: skeleton rows. With rows: they stay and a spinner shows.
  final bool loading;

  /// The data failed to load: shows the error state. An empty string shows
  /// only the title.
  final String? error;
  final VoidCallback? onRetry;

  /// Replaces the default empty state.
  final Widget? empty;

  /// Prints "21–40 trong 532" under the table.
  final ThTablePage? page;

  /// The footer's pager slot (a Pagination wired to [page]).
  final Widget? pagination;
  final ThTableLayout layout;

  /// Override the theme's density for this table.
  final ThDensity? density;

  @override
  State<ThTable<T>> createState() => _ThTableState<T>();
}

/// Fills `{name}` slots of a built-in string.
String thFill(String template, Map<String, Object> values) =>
    template.replaceAllMapped(RegExp(r'\{(\w+)\}'), (m) => values[m[1]]?.toString() ?? m[0]!);

/// A count in the locale's grouping ("10.000" in Vietnamese, "10,000" in English).
String thFormatCount(int n, ThLocale locale) {
  final digits = n.abs().toString();
  final sep = locale == ThLocale.vi ? '.' : ',';
  final out = StringBuffer(n < 0 ? '-' : '');
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 == 0) out.write(sep);
    out.write(digits[i]);
  }
  return out.toString();
}

const _from = 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ';
const _to = 'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd';

/// Lower case without Vietnamese tone marks, so "nguyen" finds "Nguyễn".
String _fold(String s) {
  final lower = s.toLowerCase();
  final out = StringBuffer();
  for (final r in lower.runes) {
    final ch = String.fromCharCode(r);
    final i = _from.indexOf(ch);
    out.write(i < 0 ? ch : _to[i]);
  }
  return out.toString();
}

String _text(Object? v) => v == null ? '' : '$v';

final _chunks = RegExp(r'\d+|\D+');

int _compare(Object? a, Object? b) {
  final ea = a == null || a == '';
  final eb = b == null || b == '';
  if (ea || eb) return ea == eb ? 0 : (ea ? 1 : -1);
  if (a is num && b is num) return a.compareTo(b);
  if (a is DateTime && b is DateTime) return a.compareTo(b);
  if (a is bool && b is bool) return a == b ? 0 : (a ? 1 : -1);
  // Natural order on the folded text: "Lớp 9" before "Lớp 10".
  final xa = _chunks.allMatches(_fold('$a')).map((m) => m[0]!).toList();
  final xb = _chunks.allMatches(_fold('$b')).map((m) => m[0]!).toList();
  for (var i = 0; i < math.min(xa.length, xb.length); i++) {
    final na = int.tryParse(xa[i]);
    final nb = int.tryParse(xb[i]);
    final d = na != null && nb != null ? na.compareTo(nb) : xa[i].compareTo(xb[i]);
    if (d != 0) return d;
  }
  return xa.length.compareTo(xb.length);
}

/// [rows] sorted by [sort] (stable; the first key wins), for apps that hold
/// every row — React's `sortRows`.
List<T> thSortRows<T>(List<T> rows, List<ThTableSort> sort, List<ThTableColumn<T>> columns) {
  final keys = [
    for (final s in sort)
      for (final c in columns)
        if (c.key == s.key && c.value != null) (c.value!, s.direction == ThSortDirection.desc ? -1 : 1),
  ];
  final indexed = [for (var i = 0; i < rows.length; i++) (i, rows[i])];
  indexed.sort((x, y) {
    for (final (read, sign) in keys) {
      final d = _compare(read(x.$2), read(y.$2));
      if (d != 0) return d * sign;
    }
    return x.$1.compareTo(y.$1);
  });
  return [for (final e in indexed) e.$2];
}

/// [rows] kept by [filters] (an empty set accepts all) and [query] (case-
/// and tone-insensitive, against every column's value) — React's `filterRows`.
List<T> thFilterRows<T>(
  List<T> rows,
  Map<String, Set<String>> filters,
  List<ThTableColumn<T>> columns, {
  String query = '',
}) {
  final active = [
    for (final MapEntry(:key, :value) in filters.entries)
      if (value.isNotEmpty)
        for (final c in columns)
          if (c.key == key && c.value != null) (c.value!, value),
  ];
  final needle = _fold(query.trim());
  return [
    for (final r in rows)
      if (active.every((f) => f.$2.contains(_text(f.$1(r)))) &&
          (needle.isEmpty || columns.any((c) => c.value != null && _fold(_text(c.value!(r))).contains(needle))))
        r,
  ];
}

List<ThTableSort> _nextSort(List<ThTableSort> sort, String key, bool multi) {
  final current = sort.where((s) => s.key == key).firstOrNull;
  final next = current == null
      ? ThSortDirection.asc
      : current.direction == ThSortDirection.asc
      ? ThSortDirection.desc
      : null;
  if (!multi) return next == null ? [] : [ThTableSort(key, next)];
  if (current == null) return [...sort, ThTableSort(key)];
  return next == null
      ? [
          for (final s in sort)
            if (s.key != key) s,
        ]
      : [for (final s in sort) s.key == key ? ThTableSort(key, next) : s];
}

/// Default width of a widthless column before the table scrolls sideways.
const double _defaultWidth = ThSpace.unit * 40;

/// Narrowest a resize makes a column.
const double _defaultMin = ThSpace.unit * 16;

/// One arrow-key / adjust step of a resize handle.
const double _resizeStep = ThSpace.unit * 4;

/// Width of the drag handle on a resizable header's edge.
const double _handleWidth = ThSpace.unit * 3;

enum _Kind { select, expand, data, actions }

/// One rendered column: a data column or one of the table's own.
class _Spec<T> {
  _Spec(this.kind, this.width, [this.column]);

  final _Kind kind;
  final double width;
  final ThTableColumn<T>? column;
}

class _Panes<T> {
  _Panes(this.start, this.middle, this.end, this.overflow);

  final List<_Spec<T>> start;
  final List<_Spec<T>> middle;
  final List<_Spec<T>> end;
  final bool overflow;

  double width(List<_Spec<T>> specs) => specs.fold(0, (s, e) => s + e.width);
}

class _ThTableState<T> extends State<ThTable<T>> {
  final _widths = <String, double>{};
  final _h = ValueNotifier<double>(0);
  final _bodyFocus = FocusNode(debugLabel: 'ThTable rows');
  final _scroll = ScrollController();
  final _activeKey = GlobalKey();
  TextEditingController? _searchController;
  int _active = 0;
  bool _focusVisible = false;

  @override
  void initState() {
    super.initState();
    if (widget.search case final s?) _searchController = TextEditingController(text: s.value);
    _bodyFocus.addListener(_onFocus);
  }

  @override
  void didUpdateWidget(ThTable<T> old) {
    super.didUpdateWidget(old);
    final s = widget.search;
    if (s != null) {
      final c = _searchController ??= TextEditingController(text: s.value);
      if (c.text != s.value) c.text = s.value;
    }
    if (_active >= widget.rows.length) _active = math.max(0, widget.rows.length - 1);
  }

  @override
  void dispose() {
    _h.dispose();
    _bodyFocus.dispose();
    _scroll.dispose();
    _searchController?.dispose();
    super.dispose();
  }

  void _onFocus() => setState(
    () => _focusVisible = _bodyFocus.hasFocus && FocusManager.instance.highlightMode == FocusHighlightMode.traditional,
  );

  ThStrings get _t => context.th.strings;

  // ---- selection and expansion -------------------------------------------

  List<String> get _pageKeys => [
    for (final r in widget.rows)
      if (widget.selection?.enabled?.call(r) ?? true) widget.rowKey(r),
  ];

  bool _isSelected(T row) {
    final s = widget.selection;
    return s != null && (s.all || s.selected.contains(widget.rowKey(row)));
  }

  void _toggleRow(T row, bool on) {
    final s = widget.selection;
    if (s == null || !(s.enabled?.call(row) ?? true)) return;
    final key = widget.rowKey(row);
    if (s.mode == ThTableSelectionMode.radio) return s.onChanged({key});
    if (s.all) {
      s.onAllChanged?.call(false);
      return s.onChanged({..._pageKeys}..remove(key));
    }
    s.onChanged(on ? {...s.selected, key} : ({...s.selected}..remove(key)));
  }

  void _selectPage(bool on) {
    final s = widget.selection;
    if (s == null) return;
    if (!on && s.all) s.onAllChanged?.call(false);
    final rest = {...s.selected}..removeAll(_pageKeys);
    s.onChanged(on ? {...rest, ..._pageKeys} : rest);
  }

  bool _canExpand(T row) => widget.expandable != null && (widget.expandable!.canExpand?.call(row) ?? true);

  bool _isExpanded(T row) => widget.expandable?.expanded.contains(widget.rowKey(row)) ?? false;

  void _setExpanded(T row, bool open) {
    final e = widget.expandable;
    if (e == null || !_canExpand(row) || _isExpanded(row) == open) return;
    final key = widget.rowKey(row);
    e.onChanged(open ? {...e.expanded, key} : ({...e.expanded}..remove(key)));
  }

  // ---- keyboard ----------------------------------------------------------

  void _go(int index, double rowHeight) {
    if (widget.rows.isEmpty) return;
    final next = index.clamp(0, widget.rows.length - 1);
    setState(() => _active = next);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final ctx = _activeKey.currentContext;
      if (ctx != null) {
        Scrollable.ensureVisible(ctx, alignmentPolicy: ScrollPositionAlignmentPolicy.keepVisibleAtEnd);
        Scrollable.ensureVisible(ctx, alignmentPolicy: ScrollPositionAlignmentPolicy.keepVisibleAtStart);
      } else if (_scroll.hasClients) {
        // Not built yet (a lazy list far away): jump near it, then settle.
        final p = _scroll.position;
        _scroll.jumpTo((next * rowHeight).clamp(p.minScrollExtent, p.maxScrollExtent));
        WidgetsBinding.instance.addPostFrameCallback((_) {
          final c = _activeKey.currentContext;
          if (c != null) Scrollable.ensureVisible(c, alignmentPolicy: ScrollPositionAlignmentPolicy.keepVisibleAtEnd);
        });
      }
    });
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent e, double rowHeight) {
    if (e is! KeyDownEvent && e is! KeyRepeatEvent) return KeyEventResult.ignored;
    if (widget.rows.isEmpty) return KeyEventResult.ignored;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final row = widget.rows[_active.clamp(0, widget.rows.length - 1)];
    var k = e.logicalKey;
    if (rtl && k == LogicalKeyboardKey.arrowLeft) {
      k = LogicalKeyboardKey.arrowRight;
    } else if (rtl && k == LogicalKeyboardKey.arrowRight) {
      k = LogicalKeyboardKey.arrowLeft;
    }
    if (k == LogicalKeyboardKey.arrowDown) {
      _go(_active + 1, rowHeight);
    } else if (k == LogicalKeyboardKey.arrowUp) {
      _go(_active - 1, rowHeight);
    } else if (k == LogicalKeyboardKey.home) {
      _go(0, rowHeight);
    } else if (k == LogicalKeyboardKey.end) {
      _go(widget.rows.length - 1, rowHeight);
    } else if (k == LogicalKeyboardKey.pageDown) {
      _go(_active + 10, rowHeight);
    } else if (k == LogicalKeyboardKey.pageUp) {
      _go(_active - 10, rowHeight);
    } else if (k == LogicalKeyboardKey.space && widget.selection != null) {
      _toggleRow(row, !_isSelected(row));
    } else if (k == LogicalKeyboardKey.enter && widget.onRowActivated != null) {
      widget.onRowActivated!(row);
    } else if (k == LogicalKeyboardKey.arrowRight && _canExpand(row) && !_isExpanded(row)) {
      _setExpanded(row, true);
    } else if (k == LogicalKeyboardKey.arrowLeft && _isExpanded(row)) {
      _setExpanded(row, false);
    } else {
      return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  // ---- helpers -----------------------------------------------------------

  ThTableColumn<T>? get _title =>
      widget.columns.where((c) => c.card == ThTableCard.title).firstOrNull ??
      widget.columns.where((c) => c.card != ThTableCard.hidden).firstOrNull;

  String _rowName(T row, int index) {
    final v = _title?.value?.call(row);
    return v == null ? '${index + 1}' : _text(v);
  }

  /// "Họ tên: Lan Anh, Lớp: 9A, …" — what a screen reader reads for a row.
  String _rowLabel(T row) => [
    for (final c in widget.columns)
      if (c.value != null && c.card != ThTableCard.hidden) '${c.header}: ${_text(c.value!(row))}',
  ].join(', ');

  void _openFilter(ThTableColumn<T> column) {
    final filter = column.filter!;
    var values = {...?widget.filters[column.key]};
    void apply(Set<String> next) {
      values = next;
      widget.onFiltersChanged?.call({...widget.filters, column.key: next});
    }

    ThSheet.show<void>(
      context,
      title: thFill(_t.tableFilter, {'column': column.header}),
      builder: (context) => StatefulBuilder(
        builder: (context, setLocal) => filter.multiple
            ? Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (final o in filter.options)
                    ThCheckbox(
                      label: o.label,
                      value: values.contains(o.value),
                      onChanged: (on) =>
                          setLocal(() => apply(on ? {...values, o.value} : ({...values}..remove(o.value)))),
                    ),
                ],
              )
            : ThRadioGroup<String>(
                label: column.header,
                options: [for (final o in filter.options) ThRadioOption(value: o.value, label: o.label)],
                value: values.firstOrNull,
                onChanged: (v) => setLocal(() => apply({v})),
              ),
      ),
      actions: (context) => [
        ThButton(
          label: _t.tableClearFilter,
          variant: ThButtonVariant.secondary,
          onPressed: () {
            apply({});
            Navigator.of(context).pop();
          },
        ),
        ThButton(label: _t.close, onPressed: () => Navigator.of(context).pop()),
      ],
    );
  }

  // ---- build -------------------------------------------------------------

  @override
  Widget build(BuildContext context) {
    final density = widget.density;
    final content = LayoutBuilder(builder: _buildIn);
    return density == null ? content : ThThemeScope(density: density, child: content);
  }

  Widget _buildIn(BuildContext context, BoxConstraints box) {
    final th = context.th;
    final c = th.colors;
    final t = th.strings;
    final bounded = box.hasBoundedHeight;
    final cards = switch (widget.layout) {
      ThTableLayout.cards => true,
      ThTableLayout.table => false,
      ThTableLayout.auto => box.maxWidth < ThBreakpoint.sm,
    };
    final rows = widget.rows;
    final sel = widget.selection;
    final pageKeys = _pageKeys;
    final allOnPage = pageKeys.isNotEmpty && pageKeys.every((k) => sel?.selected.contains(k) ?? false);
    final total = widget.page?.total;
    final offerAll =
        sel != null &&
        sel.mode == ThTableSelectionMode.checkbox &&
        sel.onAllChanged != null &&
        total != null &&
        total > rows.length;
    final busyWithRows = widget.loading && rows.isNotEmpty;

    final children = <Widget>[];
    final search = widget.search;
    if (search != null || widget.toolbar != null || busyWithRows) {
      children.add(
        Wrap(
          spacing: Sp.x3,
          runSpacing: Sp.x3,
          crossAxisAlignment: WrapCrossAlignment.end,
          children: [
            if (search != null)
              ConstrainedBox(
                constraints: BoxConstraints(maxWidth: math.max(0, box.maxWidth)),
                child: SizedBox(
                  width: math.min(box.maxWidth, ThSize.appWidth),
                  child: ThTextField(
                    label: search.label ?? t.tableSearch,
                    placeholder: search.placeholder,
                    controller: _searchController,
                    prefix: const Icon(ThIcons.search),
                    textInputAction: TextInputAction.search,
                    onChanged: search.onChanged,
                  ),
                ),
              ),
            ?widget.toolbar,
            if (busyWithRows) const ThSpinner(size: ThSpinnerSize.sm),
          ],
        ),
      );
    }

    if (offerAll && (sel.all || allOnPage)) {
      final all = sel.all;
      children.add(
        Semantics(
          liveRegion: true,
          container: true,
          child: Container(
            padding: const EdgeInsetsDirectional.only(start: Sp.x3),
            decoration: BoxDecoration(color: c.accentSoft, borderRadius: BorderRadius.circular(ThRadius.md)),
            child: Wrap(
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: Sp.x2,
              children: [
                Text(
                  all
                      ? thFill(t.tableSelectedAll, {'total': thFormatCount(total, th.locale)})
                      : thFill(t.tableSelectedPage, {'count': thFormatCount(pageKeys.length, th.locale)}),
                  style: th.text.small.copyWith(color: c.ink),
                ),
                ThButton(
                  label: all
                      ? t.tableClearSelection
                      : thFill(t.tableSelectAll, {'total': thFormatCount(total, th.locale)}),
                  variant: ThButtonVariant.ghost,
                  size: ThButtonSize.sm,
                  onPressed: all ? () => _selectPage(false) : () => sel.onAllChanged!(true),
                ),
              ],
            ),
          ),
        ),
      );
    }

    if (cards) {
      children.addAll(_cardTools(context, allOnPage));
    }
    if (widget.caption case final cap?) {
      children.add(Text(cap, style: th.text.label));
    }

    final view = cards ? _cards(context, bounded) : _table(context, box.maxWidth, bounded);
    children.add(bounded ? Expanded(child: view) : view);

    final page = widget.page;
    final range = page != null && page.total > 0 && rows.isNotEmpty
        ? thFill(t.tableRange, {
            'from': thFormatCount((page.page - 1) * page.pageSize + 1, th.locale),
            'to': thFormatCount((page.page - 1) * page.pageSize + rows.length, th.locale),
            'total': thFormatCount(page.total, th.locale),
          })
        : null;
    if (range != null || widget.pagination != null) {
      children.add(
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          spacing: Sp.x3,
          runSpacing: Sp.x2,
          children: [
            if (range != null) Text(range, style: th.text.small.copyWith(color: c.inkFaint)),
            ?widget.pagination,
          ],
        ),
      );
    }

    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: widget.label,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: bounded ? MainAxisSize.max : MainAxisSize.min,
        spacing: Sp.x3,
        children: children,
      ),
    );
  }

  /// Empty, error or skeleton body, or null when there are rows to show.
  Widget? _state(BuildContext context, {required bool cards}) {
    final th = context.th;
    final t = th.strings;
    final error = widget.error;
    if (error != null) {
      return ThEmptyState(
        tone: ThEmptyStateTone.danger,
        title: t.tableError,
        body: error.isEmpty ? null : error,
        action: widget.onRetry == null
            ? null
            : ThButton(label: t.tableRetry, variant: ThButtonVariant.secondary, onPressed: widget.onRetry),
      );
    }
    if (widget.rows.isNotEmpty) return null;
    if (widget.loading) {
      return ExcludeSemantics(
        child: Semantics(
          label: t.loading,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (var i = 0; i < (cards ? 3 : 5); i++)
                Container(
                  constraints: BoxConstraints(minHeight: th.sizes.row),
                  padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x2),
                  decoration: BoxDecoration(
                    border: Border(
                      bottom: BorderSide(color: th.colors.rule, width: Th.border),
                    ),
                  ),
                  alignment: AlignmentDirectional.centerStart,
                  child: const Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: Sp.x2,
                    children: [
                      FractionallySizedBox(widthFactor: .6, child: ThSkeleton()),
                      FractionallySizedBox(widthFactor: .9, child: ThSkeleton()),
                    ],
                  ),
                ),
            ],
          ),
        ),
      );
    }
    return widget.empty ?? ThEmptyState(title: t.tableEmpty);
  }

  Widget _frame(BuildContext context, Widget child) {
    final c = context.th.colors;
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: c.paperCard,
        borderRadius: BorderRadius.circular(ThRadius.lg),
        border: Border.all(color: c.rule, width: Th.border),
      ),
      child: child,
    );
  }

  /// A lazy list in a bounded height; every item in a column otherwise.
  Widget _list(BuildContext context, bool bounded, int count, IndexedWidgetBuilder item) {
    if (bounded) {
      return ListView.builder(controller: _scroll, itemCount: count, itemBuilder: item, padding: EdgeInsets.zero);
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [for (var i = 0; i < count; i++) item(context, i)],
    );
  }

  Widget _rowsRegion(BuildContext context, double rowHeight, Widget child) =>
      Focus(focusNode: _bodyFocus, onKeyEvent: (node, e) => _onKey(node, e, rowHeight), child: child);

  // ---- table mode --------------------------------------------------------

  _Panes<T> _panes(double available) {
    final cols = widget.columns;
    final hasSel = widget.selection != null;
    final hasExp = widget.expandable != null;
    final anyStart = cols.any((c) => c.fixed == ThTableFixed.start);
    final actionsW = widget.rowActions == null ? 0.0 : (widget.actionsWidth ?? ThSize.hit * 2);
    final specialsW = (hasSel ? ThSize.hit : 0) + (hasExp ? ThSize.hit : 0);
    double? fixedWidth(ThTableColumn<T> c) => _widths[c.key] ?? c.width;
    final flexible = cols.where((c) => fixedWidth(c) == null).toList();
    final need =
        specialsW + actionsW + cols.fold<double>(0, (s, c) => s + (fixedWidth(c) ?? c.minWidth ?? _defaultWidth));
    final overflow = need > available;
    final room = overflow ? 0.0 : available - need;
    // Spare room goes to the widthless columns; when every column has a
    // width, it is shared in proportion (as a fixed-layout table on the web).
    final fixedTotal = cols.fold<double>(0, (s, c) => s + (fixedWidth(c) ?? 0));
    double width(ThTableColumn<T> c) {
      final w = fixedWidth(c);
      if (w == null) return (c.minWidth ?? _defaultWidth) + room / flexible.length;
      return flexible.isEmpty && fixedTotal > 0 ? w + room * w / fixedTotal : w;
    }

    final specials = [if (hasSel) _Spec<T>(_Kind.select, ThSize.hit), if (hasExp) _Spec<T>(_Kind.expand, ThSize.hit)];
    final data = [for (final c in cols) _Spec<T>(_Kind.data, width(c), c)];
    final start = [if (anyStart) ...specials, ...data.where((s) => s.column!.fixed == ThTableFixed.start)];
    final middle = [if (!anyStart) ...specials, ...data.where((s) => s.column!.fixed == null)];
    final end = [
      ...data.where((s) => s.column!.fixed == ThTableFixed.end),
      if (widget.rowActions != null) _Spec<T>(_Kind.actions, actionsW),
    ];
    return _Panes(start, middle, end, overflow);
  }

  /// Lays a row's three panes out: fixed start, the middle (shifted by the
  /// shared sideways offset and clipped), fixed end.
  Widget _paned(_Panes<T> p, double middleViewport, Widget Function(_Spec<T> spec) cell, {bool stretch = false}) {
    final middleWidth = p.width(p.middle);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    Widget pane(List<_Spec<T>> specs) => Row(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: stretch ? CrossAxisAlignment.stretch : CrossAxisAlignment.center,
      children: [for (final s in specs) cell(s)],
    );
    final middle = pane(p.middle);
    return Row(
      crossAxisAlignment: stretch ? CrossAxisAlignment.stretch : CrossAxisAlignment.center,
      children: [
        if (p.start.isNotEmpty) pane(p.start),
        Expanded(
          child: p.overflow
              ? ClipRect(
                  child: ValueListenableBuilder<double>(
                    valueListenable: _h,
                    builder: (context, h, child) => Transform.translate(offset: Offset(rtl ? h : -h, 0), child: child),
                    child: OverflowBox(
                      alignment: AlignmentDirectional.centerStart,
                      minWidth: middleWidth,
                      maxWidth: middleWidth,
                      fit: OverflowBoxFit.deferToChild,
                      child: middle,
                    ),
                  ),
                )
              : Align(alignment: AlignmentDirectional.centerStart, child: middle),
        ),
        if (p.end.isNotEmpty) pane(p.end),
      ],
    );
  }

  Widget _table(BuildContext context, double available, bool bounded) {
    final th = context.th;
    final c = th.colors;
    // Inside the frame's two border lines.
    final inner = math.max(0.0, available - 2 * Th.border);
    final p = _panes(inner);
    final startW = p.width(p.start);
    final endW = p.width(p.end);
    final middleViewport = math.max(0.0, inner - startW - endW);
    final maxShift = math.max(0.0, p.width(p.middle) - middleViewport);
    if (_h.value > maxShift) _h.value = maxShift;
    final hasGroups = widget.columns.any((col) => col.group != null);
    final rowHeight = th.sizes.row;

    void shift(double dx) {
      final rtl = Directionality.of(context) == TextDirection.rtl;
      _h.value = (_h.value + (rtl ? dx : -dx)).clamp(0.0, maxShift);
    }

    // Header.
    Widget headerPane(List<_Spec<T>> specs) {
      final out = <Widget>[];
      for (var i = 0; i < specs.length; i++) {
        final s = specs[i];
        final group = s.column?.group;
        if (group == null) {
          out.add(
            SizedBox(width: s.width, height: hasGroups ? ThSize.hit * 2 : ThSize.hit, child: _headerCell(context, s)),
          );
          continue;
        }
        var n = 1;
        while (i + n < specs.length && specs[i + n].column?.group == group) {
          n++;
        }
        final members = specs.sublist(i, i + n);
        out.add(
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SizedBox(
                width: members.fold<double>(0, (w, m) => w + m.width),
                height: ThSize.hit,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      border: Border(
                        bottom: BorderSide(color: c.rule, width: Th.border),
                      ),
                    ),
                    child: Center(
                      child: Text(group, style: th.text.label, maxLines: 1, overflow: TextOverflow.ellipsis),
                    ),
                  ),
                ),
              ),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (final m in members) SizedBox(width: m.width, height: ThSize.hit, child: _headerCell(context, m)),
                ],
              ),
            ],
          ),
        );
        i += n - 1;
      }
      return Row(mainAxisSize: MainAxisSize.min, children: out);
    }

    final rtl = Directionality.of(context) == TextDirection.rtl;
    final header = Container(
      decoration: BoxDecoration(
        color: c.paperShade,
        border: Border(
          bottom: BorderSide(color: c.rule, width: Th.border),
        ),
      ),
      child: Row(
        children: [
          if (p.start.isNotEmpty) headerPane(p.start),
          Expanded(
            child: p.overflow
                ? ClipRect(
                    child: ValueListenableBuilder<double>(
                      valueListenable: _h,
                      builder: (context, h, child) =>
                          Transform.translate(offset: Offset(rtl ? h : -h, 0), child: child),
                      child: OverflowBox(
                        alignment: AlignmentDirectional.centerStart,
                        minWidth: p.width(p.middle),
                        maxWidth: p.width(p.middle),
                        fit: OverflowBoxFit.deferToChild,
                        child: headerPane(p.middle),
                      ),
                    ),
                  )
                : Align(alignment: AlignmentDirectional.centerStart, child: headerPane(p.middle)),
          ),
          if (p.end.isNotEmpty) headerPane(p.end),
        ],
      ),
    );

    final state = _state(context, cards: false);
    Widget body;
    if (state != null) {
      body = Padding(
        padding: const EdgeInsets.symmetric(vertical: Sp.x2),
        child: state,
      );
    } else {
      body = _rowsRegion(
        context,
        rowHeight,
        _list(context, bounded, widget.rows.length, (context, index) => _tableRow(context, p, middleViewport, index)),
      );
    }

    Widget summary = const SizedBox.shrink();
    if (widget.summary case final sum? when state == null) {
      summary = Container(
        constraints: BoxConstraints(minHeight: rowHeight),
        decoration: BoxDecoration(
          color: c.paperShade,
          border: Border(
            top: BorderSide(color: c.ruleStrong, width: Th.border),
          ),
        ),
        child: Semantics(
          container: true,
          label: [
            for (final col in widget.columns)
              if (sum[col.key] case final v?) _title == col ? v : '${col.header}: $v',
          ].join(', '),
          child: ExcludeSemantics(
            child: _paned(p, middleViewport, (s) {
              final col = s.column;
              final v = col == null ? null : sum[col.key];
              return SizedBox(
                width: s.width,
                child: v == null
                    ? null
                    : _textCell(
                        context,
                        col!,
                        v,
                        style: th.text.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                      ),
              );
            }),
          ),
        ),
      );
    }

    // Lines between the fixed panes and the scrolling middle.
    Widget edges(Widget child) => p.overflow
        ? Stack(
            children: [
              child,
              if (p.start.isNotEmpty)
                PositionedDirectional(
                  start: startW,
                  top: 0,
                  bottom: 0,
                  child: SizedBox(
                    width: Th.border,
                    child: ColoredBox(color: c.rule),
                  ),
                ),
              if (p.end.isNotEmpty)
                PositionedDirectional(
                  end: endW,
                  top: 0,
                  bottom: 0,
                  child: SizedBox(
                    width: Th.border,
                    child: ColoredBox(color: c.rule),
                  ),
                ),
            ],
          )
        : child;

    final column = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: bounded ? MainAxisSize.max : MainAxisSize.min,
      children: [
        header,
        if (bounded) Expanded(child: body) else body,
        summary,
      ],
    );
    final framed = _frame(context, edges(column));
    if (!p.overflow) return framed;
    return Listener(
      onPointerSignal: (e) {
        if (e is PointerScrollEvent && e.scrollDelta.dx != 0) shift(-e.scrollDelta.dx);
      },
      child: GestureDetector(
        behavior: HitTestBehavior.translucent,
        onHorizontalDragUpdate: (d) => shift(d.delta.dx),
        child: framed,
      ),
    );
  }

  Widget _textCell(BuildContext context, ThTableColumn<T> col, String text, {TextStyle? style, bool title = false}) {
    final th = context.th;
    final c = th.colors;
    var s = style ?? th.text.body.copyWith(color: title ? c.ink : c.inkSoft);
    if (col.numeric) {
      s = s.copyWith(
        fontFamily: ThFonts.mono,
        package: ThFonts.package,
        fontFeatures: const [FontFeature.tabularFigures()],
      );
    }
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x2),
      child: Text(
        text,
        style: s,
        textAlign: switch (col._align) {
          ThTableAlign.start => TextAlign.start,
          ThTableAlign.center => TextAlign.center,
          ThTableAlign.end => TextAlign.end,
        },
        maxLines: col.ellipsis ? 1 : null,
        overflow: col.ellipsis ? TextOverflow.ellipsis : null,
      ),
    );
  }

  Widget _headerCell(BuildContext context, _Spec<T> s) {
    final th = context.th;
    final c = th.colors;
    final t = th.strings;
    switch (s.kind) {
      case _Kind.select:
        final sel = widget.selection!;
        if (sel.mode == ThTableSelectionMode.radio) return const SizedBox.shrink();
        final keys = _pageKeys;
        final all = sel.all || (keys.isNotEmpty && keys.every(sel.selected.contains));
        final some = !all && keys.any(sel.selected.contains);
        return Center(
          child: _Box(
            label: t.tableSelectPage,
            checked: all,
            mixed: some,
            onChanged: keys.isEmpty ? null : _selectPage,
          ),
        );
      case _Kind.expand:
        return const SizedBox.shrink();
      case _Kind.actions:
        return Semantics(label: t.tableActions, child: const SizedBox.expand());
      case _Kind.data:
        break;
    }
    final col = s.column!;
    final position = widget.sort.indexWhere((x) => x.key == col.key);
    final direction = position < 0 ? null : widget.sort[position].direction;
    final active = widget.filters[col.key]?.isNotEmpty ?? false;
    final count = widget.filters[col.key]?.length ?? 0;
    final align = switch (col._align) {
      ThTableAlign.start => MainAxisAlignment.start,
      ThTableAlign.center => MainAxisAlignment.center,
      ThTableAlign.end => MainAxisAlignment.end,
    };
    final text = Flexible(
      child: Text(col.header, style: th.text.label, maxLines: 1, overflow: TextOverflow.ellipsis),
    );
    Widget label;
    if (col.sortable) {
      final state = direction == null
          ? null
          : direction == ThSortDirection.asc
          ? t.tableSortAscending
          : t.tableSortDescending;
      label = Flexible(
        child: Pressable(
          onPressed: widget.onSortChanged == null
              ? null
              : () => widget.onSortChanged!(_nextSort(widget.sort, col.key, widget.multiSort)),
          semantics: SemanticsProperties(button: true, label: col.header, value: state),
          builder: (context, ps) {
            final tone = direction != null || ps.hovered ? c.accent : c.ink;
            return FocusRing(
              visible: ps.focused,
              radius: ThRadius.sm,
              child: ConstrainedBox(
                constraints: const BoxConstraints(minHeight: ThSize.hit),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: Sp.x1,
                  children: [
                    Flexible(
                      child: Text(
                        col.header,
                        style: th.text.label.copyWith(color: tone),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    Icon(
                      direction == ThSortDirection.asc
                          ? ThIcons.sortAscending
                          : direction == ThSortDirection.desc
                          ? ThIcons.sortDescending
                          : ThIcons.sortable,
                      size: ThSize.iconSm,
                      color: direction == null ? c.inkFaint : c.accent,
                    ),
                    if (position > 0) Text('${position + 1}', style: th.text.caption.copyWith(color: c.accent)),
                  ],
                ),
              ),
            );
          },
        ),
      );
    } else {
      label = text;
    }
    final cell = Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
      child: Row(
        mainAxisAlignment: align,
        spacing: Sp.x1,
        children: [
          label,
          if (col.filter != null)
            Stack(
              clipBehavior: Clip.none,
              children: [
                ThIconButton(
                  icon: ThIcons.filter,
                  size: ThIconButtonSize.sm,
                  tooltip: false,
                  label: '${thFill(t.tableFilter, {'column': col.header})}${active ? ' ($count)' : ''}',
                  onPressed: widget.onFiltersChanged == null ? null : () => _openFilter(col),
                ),
                if (active)
                  PositionedDirectional(
                    top: Sp.x1,
                    end: Sp.x1,
                    child: Container(
                      width: Sp.x2,
                      height: Sp.x2,
                      decoration: BoxDecoration(color: c.accent, shape: BoxShape.circle),
                    ),
                  ),
              ],
            ),
        ],
      ),
    );
    if (!col.resizable) return cell;
    return Stack(
      children: [
        Positioned.fill(child: cell),
        PositionedDirectional(
          end: 0,
          top: 0,
          bottom: 0,
          width: _handleWidth,
          child: _ResizeHandle(
            label: thFill(t.tableResize, {'column': col.header}),
            width: s.width,
            onResize: (w) => setState(() => _widths[col.key] = math.max(col.minWidth ?? _defaultMin, w)),
          ),
        ),
      ],
    );
  }

  Widget _tableRow(BuildContext context, _Panes<T> p, double middleViewport, int index) {
    final th = context.th;
    final c = th.colors;
    final t = th.strings;
    final row = widget.rows[index];
    final selected = _isSelected(row);
    final open = _isExpanded(row);
    final name = _rowName(row, index);
    final focused = _focusVisible && index == _active;
    final sel = widget.selection;
    final title = _title;

    Widget cell(_Spec<T> s) {
      switch (s.kind) {
        case _Kind.select:
          final enabled = sel!.enabled?.call(row) ?? true;
          return SizedBox(
            width: s.width,
            child: Center(
              child: _Box(
                label: thFill(t.tableSelectRow, {'row': name}),
                checked: selected,
                radio: sel.mode == ThTableSelectionMode.radio,
                onChanged: enabled ? (on) => _toggleRow(row, on) : null,
              ),
            ),
          );
        case _Kind.expand:
          return SizedBox(
            width: s.width,
            child: _canExpand(row)
                ? Center(
                    child: _ExpandToggle(
                      open: open,
                      label: thFill(t.tableRowDetails, {'row': name}),
                      onPressed: () => _setExpanded(row, !open),
                    ),
                  )
                : null,
          );
        case _Kind.actions:
          return SizedBox(
            width: s.width,
            child: Align(
              alignment: AlignmentDirectional.centerEnd,
              child: Padding(
                padding: const EdgeInsetsDirectional.only(end: Sp.x1),
                child: widget.rowActions!(context, row),
              ),
            ),
          );
        case _Kind.data:
          final col = s.column!;
          final custom = col.cell;
          return SizedBox(
            width: s.width,
            child: ExcludeSemantics(
              child: custom != null
                  ? Padding(
                      padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x2),
                      child: Align(
                        alignment: switch (col._align) {
                          ThTableAlign.start => AlignmentDirectional.centerStart,
                          ThTableAlign.center => AlignmentDirectional.center,
                          ThTableAlign.end => AlignmentDirectional.centerEnd,
                        },
                        child: custom(context, row, index),
                      ),
                    )
                  : _textCell(context, col, _text(col.value?.call(row)), title: col == title),
            ),
          );
      }
    }

    final line = Semantics(
      container: true,
      label: _rowLabel(row),
      selected: sel == null ? null : selected,
      expanded: _canExpand(row) ? open : null,
      onTap: widget.onRowActivated == null ? null : () => widget.onRowActivated!(row),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () {
          setState(() => _active = index);
          widget.onRowActivated?.call(row);
        },
        child: FocusRing(
          visible: focused,
          radius: 0,
          inside: true,
          child: Container(
            constraints: BoxConstraints(minHeight: th.sizes.row),
            color: selected ? c.accentSoft : c.paperCard,
            child: _paned(p, middleViewport, cell),
          ),
        ),
      ),
    );

    return KeyedSubtree(
      key: index == _active ? _activeKey : ValueKey(widget.rowKey(row)),
      child: DecoratedBox(
        // In front: the row's own fill would cover a border painted behind it.
        position: DecorationPosition.foreground,
        decoration: BoxDecoration(
          border: index == widget.rows.length - 1 && !open
              ? null
              : Border(
                  bottom: BorderSide(color: c.rule, width: Th.border),
                ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            line,
            if (open)
              Container(
                color: c.paperShade,
                padding: const EdgeInsets.symmetric(horizontal: Sp.x4, vertical: Sp.x3),
                child: widget.expandable!.builder(context, row),
              ),
          ],
        ),
      ),
    );
  }

  // ---- cards mode --------------------------------------------------------

  List<Widget> _cardTools(BuildContext context, bool allOnPage) {
    final th = context.th;
    final t = th.strings;
    final sortable = widget.columns.where((c) => c.sortable).toList();
    final filterable = widget.columns.where((c) => c.filter != null).toList();
    final sel = widget.selection;
    final primary = widget.sort.firstOrNull;
    final out = <Widget>[];
    if (sortable.isNotEmpty || filterable.isNotEmpty) {
      out.add(
        Wrap(
          spacing: Sp.x3,
          runSpacing: Sp.x3,
          crossAxisAlignment: WrapCrossAlignment.end,
          children: [
            if (sortable.isNotEmpty)
              ThSelect<String>(
                label: t.tableSortBy,
                value: primary == null ? 'none' : '${primary.key}:${primary.direction.name}',
                onChanged: widget.onSortChanged == null
                    ? null
                    : (v) {
                        if (v == 'none') return widget.onSortChanged!([]);
                        final i = v.lastIndexOf(':');
                        widget.onSortChanged!([
                          ThTableSort(
                            v.substring(0, i),
                            v.substring(i + 1) == 'desc' ? ThSortDirection.desc : ThSortDirection.asc,
                          ),
                        ]);
                      },
                options: [
                  ThSelectOption(value: 'none', label: t.tableSortNone),
                  for (final c in sortable) ...[
                    ThSelectOption(value: '${c.key}:asc', label: '${c.header} · ${t.tableSortAscending}'),
                    ThSelectOption(value: '${c.key}:desc', label: '${c.header} · ${t.tableSortDescending}'),
                  ],
                ],
              ),
            for (final c in filterable)
              Semantics(
                label: thFill(t.tableFilter, {'column': c.header}),
                excludeSemantics: true,
                button: true,
                onTap: widget.onFiltersChanged == null ? null : () => _openFilter(c),
                child: ThButton(
                  label: (widget.filters[c.key]?.isNotEmpty ?? false)
                      ? '${c.header} (${widget.filters[c.key]!.length})'
                      : c.header,
                  variant: (widget.filters[c.key]?.isNotEmpty ?? false)
                      ? ThButtonVariant.ghost
                      : ThButtonVariant.secondary,
                  leading: const Icon(ThIcons.filter),
                  onPressed: widget.onFiltersChanged == null ? null : () => _openFilter(c),
                ),
              ),
          ],
        ),
      );
    }
    if (sel != null && sel.mode == ThTableSelectionMode.checkbox) {
      final keys = _pageKeys;
      final some = keys.any(sel.selected.contains);
      out.add(
        ThCheckbox(
          label: t.tableSelectPage,
          value: sel.all || allOnPage,
          indeterminate: !sel.all && !allOnPage && some,
          onChanged: keys.isEmpty ? null : (_) => _selectPage(!(sel.all || allOnPage)),
        ),
      );
    }
    return out;
  }

  Widget _cards(BuildContext context, bool bounded) {
    final th = context.th;
    final c = th.colors;
    final state = _state(context, cards: true);
    if (state != null) return Align(alignment: Alignment.topCenter, child: _frame(context, state));
    final cardList = _rowsRegion(
      context,
      th.sizes.row * 3,
      _list(context, bounded, widget.rows.length + (widget.summary == null ? 0 : 1), (context, index) {
        if (index == widget.rows.length) return _summaryCard(context);
        return Padding(
          padding: const EdgeInsets.only(bottom: Sp.x3),
          child: _card(context, index),
        );
      }),
    );
    return DefaultTextStyle(
      style: th.text.body.copyWith(color: c.inkSoft),
      child: cardList,
    );
  }

  Widget _summaryCard(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final sum = widget.summary!;
    return Container(
      padding: EdgeInsets.all(th.sizes.inset),
      decoration: BoxDecoration(
        color: c.paperShade,
        borderRadius: BorderRadius.circular(ThRadius.lg),
        border: Border.all(color: c.ruleStrong, width: Th.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: Sp.x1,
        children: [
          for (final col in widget.columns)
            if (sum[col.key] case final v?)
              col == _title
                  ? Text(
                      v,
                      style: th.text.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                    )
                  : _Field(
                      label: col.header,
                      child: Text(
                        v,
                        style: _valueStyle(context, col).copyWith(color: c.ink, fontWeight: FontWeight.w600),
                      ),
                    ),
        ],
      ),
    );
  }

  TextStyle _valueStyle(BuildContext context, ThTableColumn<T> col) {
    final th = context.th;
    final s = th.text.body.copyWith(color: th.colors.inkSoft);
    return col.numeric
        ? s.copyWith(
            fontFamily: ThFonts.mono,
            package: ThFonts.package,
            fontFeatures: const [FontFeature.tabularFigures()],
          )
        : s;
  }

  Widget _card(BuildContext context, int index) {
    final th = context.th;
    final c = th.colors;
    final t = th.strings;
    final row = widget.rows[index];
    final selected = _isSelected(row);
    final open = _isExpanded(row);
    final name = _rowName(row, index);
    final sel = widget.selection;
    final title = _title;
    final fields = widget.columns.where((col) => col != title && col.card != ThTableCard.hidden);

    final card = Container(
      padding: EdgeInsets.all(th.sizes.inset),
      decoration: BoxDecoration(
        color: selected ? c.accentSoft : c.paperCard,
        borderRadius: BorderRadius.circular(ThRadius.lg),
        border: Border.all(color: selected ? c.accent : c.rule, width: Th.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: Sp.x1,
        children: [
          Row(
            children: [
              if (sel != null)
                Padding(
                  padding: const EdgeInsetsDirectional.only(end: Sp.x1),
                  child: _Box(
                    label: thFill(t.tableSelectRow, {'row': name}),
                    checked: selected,
                    radio: sel.mode == ThTableSelectionMode.radio,
                    onChanged: (sel.enabled?.call(row) ?? true) ? (on) => _toggleRow(row, on) : null,
                  ),
                ),
              Expanded(
                child: ExcludeSemantics(
                  child: title?.cell != null
                      ? title!.cell!(context, row, index)
                      : Text(
                          name,
                          style: th.text.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                        ),
                ),
              ),
              if (widget.rowActions case final actions?) actions(context, row),
            ],
          ),
          for (final col in fields)
            ExcludeSemantics(
              child: _Field(
                label: col.group == null ? col.header : '${col.group} · ${col.header}',
                child: col.cell != null
                    ? Align(alignment: AlignmentDirectional.centerStart, child: col.cell!(context, row, index))
                    : Text(_text(col.value?.call(row)), style: _valueStyle(context, col)),
              ),
            ),
          if (_canExpand(row)) ...[
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: ThButton(
                label: open ? t.collapse : t.expand,
                variant: ThButtonVariant.ghost,
                size: ThButtonSize.sm,
                leading: Icon(open ? ThIcons.chevronDown : ThIcons.chevronRight),
                onPressed: () => _setExpanded(row, !open),
              ),
            ),
            if (open)
              Container(
                padding: const EdgeInsets.only(top: Sp.x3),
                decoration: BoxDecoration(
                  border: Border(
                    top: BorderSide(color: c.rule, width: Th.border),
                  ),
                ),
                child: widget.expandable!.builder(context, row),
              ),
          ],
        ],
      ),
    );

    return KeyedSubtree(
      key: index == _active ? _activeKey : ValueKey(widget.rowKey(row)),
      child: Semantics(
        container: true,
        label: _rowLabel(row),
        selected: sel == null ? null : selected,
        expanded: _canExpand(row) ? open : null,
        onTap: widget.onRowActivated == null ? null : () => widget.onRowActivated!(row),
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () {
            setState(() => _active = index);
            widget.onRowActivated?.call(row);
          },
          child: FocusRing(visible: _focusVisible && index == _active, radius: ThRadius.lg, inside: true, child: card),
        ),
      ),
    );
  }
}

/// A card's "label: value" line.
class _Field extends StatelessWidget {
  const _Field({required this.label, required this.child});

  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: Sp.x4,
      children: [
        ConstrainedBox(
          constraints: const BoxConstraints(minWidth: ThSpace.unit * 24),
          child: Padding(
            padding: const EdgeInsets.only(top: Sp.x1 / 2),
            child: Text(label, style: th.text.small.copyWith(color: th.colors.inkFaint)),
          ),
        ),
        Expanded(child: child),
      ],
    );
  }
}

/// A bare checkbox or radio in a 44 square, named by [label]. The row takes
/// Space and the arrows, so it is not a focus stop of its own.
class _Box extends StatelessWidget {
  const _Box({
    required this.label,
    required this.checked,
    required this.onChanged,
    this.mixed = false,
    this.radio = false,
  });

  final String label;
  final bool checked;
  final bool mixed;
  final bool radio;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final change = onChanged;
    final on = checked || mixed;
    return Semantics(
      container: true,
      label: label,
      checked: mixed ? null : checked,
      mixed: mixed ? true : null,
      inMutuallyExclusiveGroup: radio ? true : null,
      enabled: change != null,
      onTap: change == null ? null : () => change(radio ? true : !checked),
      child: ExcludeSemantics(
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: change == null ? null : () => change(radio ? true : !checked),
          child: MouseRegion(
            cursor: change == null ? MouseCursor.defer : SystemMouseCursors.click,
            child: SizedBox.square(
              dimension: ThSize.hit,
              child: Center(
                child: AnimatedContainer(
                  duration: th.duration(ThMotion.durationFast),
                  width: ThSize.icon,
                  height: ThSize.icon,
                  decoration: BoxDecoration(
                    color: change == null ? (on ? c.ruleStrong : c.paperShade) : (on ? c.accent : c.paperCard),
                    shape: radio ? BoxShape.circle : BoxShape.rectangle,
                    borderRadius: radio ? null : BorderRadius.circular(ThRadius.sm),
                    border: Border.all(
                      color: change == null ? (on ? c.ruleStrong : c.rule) : (on ? c.accent : c.ruleStrong),
                      width: Th.borderStrong,
                    ),
                  ),
                  child: !on
                      ? null
                      : radio
                      ? Center(
                          child: Container(
                            width: Sp.x2,
                            height: Sp.x2,
                            decoration: BoxDecoration(color: c.onAccent, shape: BoxShape.circle),
                          ),
                        )
                      : Icon(mixed ? ThIcons.minus : ThIcons.check, size: ThSize.iconSm, color: c.onAccent),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _ExpandToggle extends StatelessWidget {
  const _ExpandToggle({required this.open, required this.label, required this.onPressed});

  final bool open;
  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Semantics(
      container: true,
      button: true,
      label: label,
      expanded: open,
      onTap: onPressed,
      child: ExcludeSemantics(
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onPressed,
          child: MouseRegion(
            cursor: SystemMouseCursors.click,
            child: SizedBox.square(
              dimension: ThSize.hit,
              child: AnimatedRotation(
                turns: open ? .25 : 0,
                duration: th.duration(ThMotion.durationFast),
                child: Icon(ThIcons.chevronRight, size: ThSize.icon, color: th.colors.inkSoft),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _ResizeHandle extends StatefulWidget {
  const _ResizeHandle({required this.label, required this.width, required this.onResize});

  final String label;
  final double width;
  final ValueChanged<double> onResize;

  @override
  State<_ResizeHandle> createState() => _ResizeHandleState();
}

class _ResizeHandleState extends State<_ResizeHandle> {
  bool _active = false;
  double _start = 0;
  double _dx = 0;

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    return Semantics(
      label: widget.label,
      value: '${widget.width.round()}',
      increasedValue: '${(widget.width + _resizeStep).round()}',
      decreasedValue: '${(widget.width - _resizeStep).round()}',
      onIncrease: () => widget.onResize(widget.width + _resizeStep),
      onDecrease: () => widget.onResize(widget.width - _resizeStep),
      child: MouseRegion(
        cursor: SystemMouseCursors.resizeColumn,
        onEnter: (_) => setState(() => _active = true),
        onExit: (_) => setState(() => _active = false),
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onHorizontalDragStart: (_) {
            _start = widget.width;
            _dx = 0;
            setState(() => _active = true);
          },
          onHorizontalDragUpdate: (d) {
            _dx += rtl ? -d.delta.dx : d.delta.dx;
            widget.onResize(_start + _dx);
          },
          onHorizontalDragEnd: (_) => setState(() => _active = false),
          child: Center(
            child: SizedBox(
              width: Th.borderStrong,
              height: double.infinity,
              child: ColoredBox(color: _active ? c.accent : c.rule),
            ),
          ),
        ),
      ),
    );
  }
}
