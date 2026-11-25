import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/field.dart';
import '../foundation/field_menu.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../foundation/select_parts.dart';
import '../icons.dart';
import '../strings.dart';
import '../text_match.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'spinner.dart';
import 'text_field.dart';

/// One node of a [ThCascader]: a leaf, or a branch with [children] (or with
/// [isLeaf] false and no children yet: loaded on open by
/// [ThCascader.onLoadChildren]).
@immutable
class ThCascaderOption<T> {
  const ThCascaderOption({
    required this.value,
    required this.label,
    this.children = const [],
    this.enabled = true,
    this.isLeaf,
  });

  final T value;
  final String label;
  final List<ThCascaderOption<T>> children;
  final bool enabled;

  /// false → a branch whose children are not loaded yet; null → a leaf
  /// unless it has [children].
  final bool? isLeaf;

  /// Opens a next level rather than being picked.
  bool get isBranch => children.isNotEmpty || isLeaf == false;
}

/// Width of one column of the menu: 48 space units (192).
const double _columnWidth = ThSpace.unit * 48;

/// A labelled field that picks a path through nested [options] — Tỉnh/Thành
/// → Phường/Xã. The app supplies the data, whole or level by level
/// ([onLoadChildren]). Spec: docs/components/cascader.md.
///
/// The menu shows one column per level from the `sm` breakpoint, one level
/// at a time with a "‹ back" row below it. Typing ([searchable]) lists every
/// path whose labels match all the words, accent-insensitive across levels.
/// Keyboard: ↓ opens; ↑ ↓ move; → / Enter open a branch; ← goes back a
/// column; Enter on a leaf picks; Esc closes.
class ThCascader<T> extends StatefulWidget {
  const ThCascader({
    required this.label,
    required this.options,
    required this.value,
    required this.onChanged,
    this.onLoadChildren,
    this.changeOnSelect = false,
    this.searchable = true,
    this.separator = ' / ',
    this.displayRender,
    this.placeholder,
    this.clearable = false,
    this.hideLabel = false,
    this.hint,
    this.error,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.readOnly = false,
    super.key,
  });

  final String label;
  final List<ThCascaderOption<T>> options;

  /// The picked path of values, root first; null = nothing.
  final List<T>? value;

  /// The new path, or null when cleared. null → disabled.
  final ValueChanged<List<T>?>? onChanged;

  /// Called when a branch without loaded children opens; add its children
  /// to [options]. A spinner shows until the future completes.
  final Future<void> Function(ThCascaderOption<T> option)? onLoadChildren;

  /// Any level can be picked, not only leaves.
  final bool changeOnSelect;
  final bool searchable;

  /// Joins the labels of the path in the field and in search results.
  final String separator;

  /// Builds the field's text from the labels of the path.
  final String Function(List<String> labels)? displayRender;
  final String? placeholder;
  final bool clearable;
  final bool hideLabel;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;

  @override
  State<ThCascader<T>> createState() => _ThCascaderState<T>();
}

class _ThCascaderState<T> extends State<ThCascader<T>> with FieldMenuHost<ThCascader<T>> {
  final _focus = FocusNode(debugLabel: 'ThCascader');
  final _controller = TextEditingController();
  final _loading = <String>{};

  /// One scroller per column, made when the menu opens so each column
  /// starts at its open or picked row.
  final _scrollers = <int, ScrollController>{};

  /// The open branch of each column, root first.
  List<T> _openPath = [];

  /// Keyboard position: column and row (or the search result index).
  int _col = 0;
  int _row = -1;
  bool _editing = false;
  bool _phone = false;
  bool _focusVisible = false;
  bool _hovered = false;

  bool get _enabled => widget.onChanged != null && !widget.readOnly;
  String get _query => _editing ? _controller.text : '';
  bool get _searching => _query.trim().isNotEmpty;

  @override
  void initState() {
    super.initState();
    _focus.addListener(_onFocus);
    _syncText();
  }

  @override
  void didUpdateWidget(ThCascader<T> old) {
    super.didUpdateWidget(old);
    _syncText();
    if (!_enabled && menuOpen) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) setState(closeMenu);
      });
    }
  }

  @override
  void dispose() {
    _focus
      ..removeListener(_onFocus)
      ..dispose();
    _controller.dispose();
    for (final s in _scrollers.values) {
      s.dispose();
    }
    super.dispose();
  }

  /// The options along [path], as far as they resolve.
  List<ThCascaderOption<T>> _resolve(List<T> path) {
    final out = <ThCascaderOption<T>>[];
    var level = widget.options;
    for (final v in path) {
      final o = level.where((o) => o.value == v).firstOrNull;
      if (o == null) break;
      out.add(o);
      level = o.children;
    }
    return out;
  }

  String get _display {
    final value = widget.value;
    if (value == null || value.isEmpty) return '';
    final labels = [for (final o in _resolve(value)) o.label];
    return widget.displayRender?.call(labels) ?? labels.join(widget.separator);
  }

  void _syncText() {
    if (_editing) return;
    final text = _display;
    if (_controller.text != text) _controller.text = text;
  }

  void _onFocus() {
    if (_focus.hasFocus) {
      // From the keyboard the path is selected so typing replaces it; on
      // touch (where a selection brings up handles) the field empties and
      // shows the path as its placeholder.
      if (widget.searchable) {
        if (FocusManager.instance.highlightMode == FocusHighlightMode.traditional) {
          _controller.selection = TextSelection(baseOffset: 0, extentOffset: _controller.text.length);
        } else if (_controller.text.isNotEmpty) {
          _editing = true;
          _controller.clear();
        }
      }
      setState(() {});
      return;
    }
    setState(() {
      closeMenu();
      _editing = false;
      _syncText();
    });
  }

  /// The columns: the roots, then the children of each open branch.
  List<List<ThCascaderOption<T>>> get _columns {
    final cols = [widget.options];
    for (final v in _openPath) {
      final o = cols.last.where((o) => o.value == v).firstOrNull;
      if (o == null || o.children.isEmpty) break;
      cols.add(o.children);
    }
    return cols;
  }

  /// Every pickable path whose joined labels match the query.
  List<List<ThCascaderOption<T>>> get _results {
    final query = _query;
    final out = <List<ThCascaderOption<T>>>[];
    void walk(List<ThCascaderOption<T>> level, List<ThCascaderOption<T>> path) {
      for (final o in level) {
        if (!o.enabled) continue;
        final here = [...path, o];
        if ((!o.isBranch || widget.changeOnSelect) &&
            ThTextMatch.matches(here.map((p) => p.label).join(widget.separator), query)) {
          out.add(here);
        }
        walk(o.children, here);
      }
    }

    walk(widget.options, const []);
    return out;
  }

  String _key(List<T> path) => path.map((v) => '$v').join('\u0000');

  void _open() {
    if (!_enabled) return;
    // The menu is closed: no column scroller is attached any more.
    for (final s in _scrollers.values) {
      s.dispose();
    }
    _scrollers.clear();
    final value = widget.value ?? const [];
    // Open every branch on the way to the value (a leaf at the end opens nothing).
    _openPath = [for (final o in _resolve(value).takeWhile((o) => o.isBranch)) o.value];
    final cols = _columns;
    _col = math.min(math.max(0, value.length - 1), cols.length - 1);
    _row = value.length > _col ? cols[_col].indexWhere((o) => o.value == value[_col]) : -1;
    if (_row < 0) _row = cols[_col].indexWhere((o) => o.enabled);
    _show();
  }

  void _show() {
    final screen = MediaQuery.sizeOf(context).width;
    _phone = screen < ThBreakpoint.sm;
    setState(() {
      openMenu(math.max(_searching ? _results.length : _columns.last.length, 1));
      final box = menuFieldKey.currentContext?.findRenderObject() as RenderBox?;
      if (box != null && box.hasSize && !_phone) {
        final left = box.localToGlobal(Offset.zero).dx;
        final room = screen - left - Sp.x4;
        final need = _columns.length * _columnWidth + Sp.x2 + Th.border * 2;
        menuWidth = math.max(box.size.width, math.min(need, room));
      }
    });
  }

  void _close() => setState(closeMenu);

  void _typed(String text) {
    _editing = true;
    _row = text.trim().isEmpty ? -1 : 0;
    _show();
  }

  void _pick(List<ThCascaderOption<T>> path, {bool close = true}) {
    final values = [for (final o in path) o.value];
    widget.onChanged?.call(values);
    _editing = false;
    if (close) {
      _controller.text =
          (widget.displayRender?.call([for (final o in path) o.label])) ??
          path.map((o) => o.label).join(widget.separator);
      setState(closeMenu);
    } else {
      setState(() {});
    }
  }

  /// Opens [option] at column [col]: its children become the next column,
  /// loaded first when needed.
  Future<void> _openBranch(int col, ThCascaderOption<T> option, {bool enter = false}) async {
    final path = [..._openPath.take(col), option.value];
    setState(() {
      _openPath = path;
      _col = col;
      _row = _columns[col].indexOf(option);
    });
    if (widget.changeOnSelect) _pick([..._resolve(path.sublist(0, col)), option], close: false);
    if (option.children.isEmpty && option.isLeaf == false && widget.onLoadChildren != null) {
      final key = _key(path);
      if (_loading.contains(key)) return;
      setState(() => _loading.add(key));
      try {
        await widget.onLoadChildren!(option);
      } finally {
        if (mounted) setState(() => _loading.remove(key));
      }
    }
    if (!mounted || !menuOpen) return;
    final cols = _columns;
    if (enter && cols.length > col + 1) {
      setState(() {
        _col = col + 1;
        _row = cols[col + 1].indexWhere((o) => o.enabled);
      });
    }
    // The menu grows by a column.
    if (!_phone) _show();
  }

  void _activate(int col, ThCascaderOption<T> option, {bool enter = false}) {
    if (!option.enabled) return;
    if (option.isBranch) {
      _openBranch(col, option, enter: enter || _phone);
    } else {
      _pick([..._resolve(_openPath.take(col).toList()), option]);
    }
  }

  void _back() {
    if (_openPath.isEmpty) return;
    setState(() {
      final last = _openPath.removeLast();
      _col = math.max(0, _openPath.length);
      _row = _columns[_col].indexWhere((o) => o.value == last);
    });
  }

  void _moveRow(int delta) {
    if (_searching) {
      final n = _results.length;
      if (n == 0) return;
      setState(() => _row = _row < 0 ? (delta > 0 ? 0 : n - 1) : (_row + delta) % n);
      return;
    }
    final cols = _columns;
    final col = _phone ? cols.length - 1 : _col;
    final items = cols[col];
    if (items.isEmpty) return;
    var i = _row;
    for (var n = 0; n < items.length; n++) {
      i = i < 0 ? (delta > 0 ? 0 : items.length - 1) : (i + delta) % items.length;
      if (i < 0) i += items.length;
      if (items[i].enabled) break;
    }
    setState(() {
      _col = col;
      _row = i;
    });
  }

  ThCascaderOption<T>? get _highlightedOption {
    final cols = _columns;
    if (_col >= cols.length || _row < 0 || _row >= cols[_col].length) return null;
    return cols[_col][_row];
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowDown:
        menuOpen ? _moveRow(1) : _open();
        return KeyEventResult.handled;
      case LogicalKeyboardKey.arrowUp:
        menuOpen ? _moveRow(-1) : _open();
        return KeyEventResult.handled;
      case LogicalKeyboardKey.arrowRight when menuOpen && !_searching:
        final o = _highlightedOption;
        if (o != null && o.isBranch && o.enabled) _openBranch(_col, o, enter: true);
        return KeyEventResult.handled;
      case LogicalKeyboardKey.arrowLeft when menuOpen && !_searching:
        if (_col > 0) {
          setState(() {
            _col -= 1;
            _openPath = _openPath.take(_col + 1).toList();
            _row = _columns[_col].indexWhere((o) => o.value == _openPath[_col]);
          });
        }
        return KeyEventResult.handled;
      case LogicalKeyboardKey.enter || LogicalKeyboardKey.numpadEnter || LogicalKeyboardKey.space:
        if (event.logicalKey == LogicalKeyboardKey.space && widget.searchable) return KeyEventResult.ignored;
        if (!menuOpen) {
          if (!widget.searchable) return KeyEventResult.ignored;
          _open();
          return KeyEventResult.handled;
        }
        if (_searching) {
          final results = _results;
          if (_row >= 0 && _row < results.length) _pick(results[_row]);
        } else if (_highlightedOption case final o?) {
          _activate(_col, o, enter: true);
        }
        return KeyEventResult.handled;
      case LogicalKeyboardKey.escape:
        if (menuOpen) {
          _close();
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
    }
    return KeyEventResult.ignored;
  }

  Widget _column(BuildContext context, int col, List<ThCascaderOption<T>> items, {Widget? header}) {
    final th = context.th;
    final c = th.colors;
    final value = widget.value ?? const [];
    final open = col < _openPath.length ? _openPath[col] : null;
    final chosenPrefix = value.length > col && _listStartsWith(value, _openPath.take(col).toList());
    final at = items.indexWhere((o) => o.value == open || (chosenPrefix && o.value == value[col]));
    final scroller = _scrollers.putIfAbsent(
      col,
      () => ScrollController(initialScrollOffset: math.max(0, at - 2) * ThSize.hit),
    );
    return SingleChildScrollView(
      controller: scroller,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ?header,
          for (final (i, o) in items.indexed)
            SelectMenuRow(
              label: o.label,
              enabled: o.enabled,
              selected: chosenPrefix && value[col] == o.value,
              highlighted: (col == _col && i == _row) || (o.isBranch && o.value == open),
              expanded: o.isBranch ? o.value == open : null,
              trailing: o.isBranch
                  ? (_loading.contains(_key([..._openPath.take(col), o.value]))
                        ? const ThSpinner(size: ThSpinnerSize.sm)
                        : Icon(ThIcons.chevronRight, size: ThSize.icon, color: c.inkFaint))
                  : null,
              onTap: () => _activate(col, o),
              onHover: () => setState(() {
                _col = col;
                _row = i;
              }),
            ),
        ],
      ),
    );
  }

  Widget _popup(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final strings = th.strings;
    if (_searching) {
      final results = _results;
      return SelectMenuSurface(
        label: widget.label,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Semantics(
              liveRegion: true,
              label: thFormat(strings.resultCount, {'count': results.length}),
              child: const SizedBox.shrink(),
            ),
            if (results.isEmpty) SelectMessage(strings.noResults),
            if (results.isNotEmpty)
              Flexible(
                child: ListView.builder(
                  shrinkWrap: true,
                  padding: EdgeInsets.zero,
                  itemCount: results.length,
                  itemBuilder: (context, i) {
                    final path = results[i];
                    return SelectMenuRow(
                      label: path.map((o) => o.label).join(widget.separator),
                      query: _query,
                      highlighted: i == _row,
                      onTap: () => _pick(path),
                      onHover: () => setState(() => _row = i),
                    );
                  },
                ),
              ),
          ],
        ),
      );
    }
    final cols = _columns;
    if (_phone) {
      final col = cols.length - 1;
      final parent = col > 0 ? _resolve(_openPath.take(col).toList()).last : null;
      final header = parent == null
          ? null
          : SelectMenuRow(
              label: parent.label,
              semanticsHint: strings.back,
              leading: Icon(ThIcons.back, size: ThSize.icon, color: c.inkSoft),
              trailing: const SizedBox.shrink(),
              onTap: _back,
            );
      return SelectMenuSurface(
        label: parent?.label ?? widget.label,
        child: _column(context, col, cols[col], header: header),
      );
    }
    final row = Row(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final (i, items) in cols.indexed)
          Container(
            width: _columnWidth,
            padding: EdgeInsetsDirectional.only(start: i == 0 ? 0 : Sp.x1),
            decoration: i == 0
                ? null
                : BoxDecoration(
                    border: BorderDirectional(
                      start: BorderSide(color: c.rule, width: Th.border),
                    ),
                  ),
            child: Semantics(
              explicitChildNodes: true,
              label: i == 0 ? widget.label : _resolve(_openPath.take(i).toList()).lastOrNull?.label,
              child: _column(context, i, items),
            ),
          ),
      ],
    );
    return SelectMenuSurface(
      child: Align(
        alignment: AlignmentDirectional.topStart,
        widthFactor: 1,
        heightFactor: 1,
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: IntrinsicHeight(child: row),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final th = context.th;
    final c = th.colors;
    final text = th.text;
    final hasError = w.error != null;
    final enabled = w.onChanged != null;
    final focused = _focus.hasFocus;
    final hasValue = (w.value ?? const []).isNotEmpty;
    final trailing = <Widget>[
      if (w.clearable && hasValue && _enabled)
        FieldIconButton(
          icon: ThIcons.clear,
          label: th.strings.clear,
          onPressed: () {
            _editing = false;
            _controller.clear();
            w.onChanged?.call(null);
            _focus.requestFocus();
          },
        ),
    ];

    final Widget frame;
    if (w.searchable) {
      frame = MouseRegion(
        cursor: enabled ? SystemMouseCursors.text : SystemMouseCursors.forbidden,
        onEnter: (_) => setState(() => _hovered = true),
        onExit: (_) => setState(() => _hovered = false),
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onTap: _enabled
              ? () {
                  _focus.requestFocus();
                  if (!menuOpen) _open();
                }
              : null,
          child: FocusRing(
            visible: focused,
            radius: ThRadius.md,
            child: SelectBox(
              size: w.size,
              variant: w.variant,
              enabled: enabled,
              readOnly: w.readOnly,
              error: hasError,
              active: focused || menuOpen,
              hovered: _hovered,
              open: menuOpen,
              trailing: trailing,
              child: Focus(
                canRequestFocus: false,
                skipTraversal: true,
                onKeyEvent: _onKey,
                child: Semantics(
                  label: w.label,
                  hint: w.error,
                  child: m.TextField(
                    controller: _controller,
                    focusNode: _focus,
                    enabled: enabled,
                    readOnly: w.readOnly,
                    autocorrect: false,
                    enableSuggestions: false,
                    groupId: menuGroup,
                    onChanged: _typed,
                    onTap: () {
                      if (!menuOpen) _open();
                    },
                    style: text.body.copyWith(color: enabled ? c.ink : c.inkFaint),
                    cursorColor: c.accent,
                    decoration: m.InputDecoration.collapsed(
                      hintText: _editing && _display.isNotEmpty ? _display : w.placeholder,
                      hintStyle: text.body.copyWith(color: c.inkFaint),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    } else {
      final display = _display;
      void toggle() => menuOpen ? _close() : _open();
      frame = Focus(
        canRequestFocus: false,
        skipTraversal: true,
        onKeyEvent: _onKey,
        child: FocusableActionDetector(
          focusNode: _focus,
          enabled: _enabled,
          mouseCursor: _enabled ? SystemMouseCursors.click : MouseCursor.defer,
          onShowFocusHighlight: (v) => setState(() => _focusVisible = v),
          onShowHoverHighlight: (v) => setState(() => _hovered = v),
          actions: {
            ActivateIntent: CallbackAction<ActivateIntent>(
              onInvoke: (_) {
                toggle();
                return null;
              },
            ),
          },
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            excludeFromSemantics: true,
            onTap: _enabled
                ? () {
                    _focus.requestFocus();
                    toggle();
                  }
                : null,
            child: Semantics(
              button: true,
              enabled: _enabled,
              label: w.label,
              value: display.isEmpty ? w.placeholder : display,
              hint: w.error,
              onTap: _enabled ? toggle : null,
              child: FocusRing(
                visible: _focusVisible,
                radius: ThRadius.md,
                child: SelectBox(
                  size: w.size,
                  variant: w.variant,
                  enabled: enabled,
                  readOnly: w.readOnly,
                  error: hasError,
                  active: _focusVisible || menuOpen,
                  hovered: _hovered,
                  open: menuOpen,
                  trailing: trailing,
                  child: ExcludeSemantics(
                    child: Text(
                      display.isEmpty ? (w.placeholder ?? '') : display,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: text.body.copyWith(color: display.isEmpty || !enabled ? c.inkFaint : c.ink),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    }
    Widget anchored = menuAnchor(frame, _popup);
    if (w.size == ThFieldSize.sm) anchored = HitInflate(child: anchored);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (!w.hideLabel)
          ExcludeSemantics(
            child: FieldLabel(
              w.label,
              onTap: _enabled
                  ? () {
                      _focus.requestFocus();
                      if (!menuOpen) _open();
                    }
                  : null,
            ),
          ),
        anchored,
        FieldBelow(hint: w.hint, error: w.error),
      ],
    );
  }
}

bool _listStartsWith<T>(List<T> list, List<T> prefix) {
  if (prefix.length > list.length) return false;
  for (var i = 0; i < prefix.length; i++) {
    if (list[i] != prefix[i]) return false;
  }
  return true;
}
