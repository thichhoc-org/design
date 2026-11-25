import 'package:flutter/widgets.dart';

import '../../foundation/field.dart' show FieldBelow;
import '../../foundation/metrics.dart';
import '../../icons.dart';
import '../../strings.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../button.dart';
import '../icon_button.dart';
import 'form.dart';
import 'form_controller.dart';

/// One row, as [ThFormList.rowBuilder] sees it.
@immutable
class ThFormListRow {
  const ThFormListRow({required this.key, required this.index, required this.label, required String listName})
    : _list = listName;

  /// Stable across moves.
  final Key key;

  /// Position from 0.
  final int index;

  /// The row's name for buttons and announcements ("Đáp án 2").
  final String label;
  final String _list;

  /// The path of a value in this row: `row.name('text')` →
  /// `'choices.1.text'`; `row.name()` → `'choices.1'`.
  String name([String? field]) => field == null ? '$_list.$index' : '$_list.$index.$field';
}

/// Rows of fields with add, remove and move up / down (students, answer
/// choices). After a change focus stays on the row that moved, goes to the
/// next row after a removal and to a new row's first field after an add;
/// every change is announced. Bound to the list at [name] inside a [ThForm]
/// that keeps state, or controlled with [keys] and the callbacks. Spec:
/// docs/components/form.md.
class ThFormList extends StatefulWidget {
  const ThFormList({
    required this.name,
    required this.label,
    required this.rowBuilder,
    this.hideLabel = false,
    this.hint,
    this.error,
    this.initialValue,
    this.min = 0,
    this.max,
    this.rules = const [],
    this.newItem,
    this.addLabel,
    this.reorderable = true,
    this.rowLabel,
    this.keys,
    this.onAdd,
    this.onRemove,
    this.onMove,
    this.enabled,
    this.readOnly,
    super.key,
  });

  /// The list's path in the form.
  final String name;

  /// The group's label ("Đáp án").
  final String label;
  final Widget Function(BuildContext context, ThFormListRow row) rowBuilder;

  /// Keep [label] for screen readers only.
  final bool hideLabel;
  final String? hint;

  /// An error about the whole list; the form's [rules] set it otherwise.
  final String? error;

  /// Starting rows when the form's `initialValues` has none.
  final List<Object?>? initialValue;

  /// Remove is off at this many rows.
  final int min;

  /// Add is off at this many rows.
  final int? max;

  /// Rules on the whole list (`ThRule(min: 2)`).
  final List<ThRule> rules;

  /// The value of a new row (default an empty map).
  final Object? Function()? newItem;

  /// Null: the theme's `formListAdd` ("Thêm dòng").
  final String? addLabel;

  /// Move up / down buttons on each row.
  final bool reorderable;

  /// A row's name (default: `formListRow`, "dòng 2").
  final String Function(int index)? rowLabel;

  /// Controlled rows: one key per row, when something else keeps the list.
  /// The list then calls [onAdd], [onRemove] and [onMove] instead of
  /// changing values itself.
  final List<Key>? keys;
  final VoidCallback? onAdd;
  final ValueChanged<int>? onRemove;
  final void Function(int from, int to)? onMove;
  final bool? enabled;
  final bool? readOnly;

  @override
  State<ThFormList> createState() => _ThFormListState();
}

enum _Action { up, down, remove }

class _ThFormListState extends State<ThFormList> {
  late final _reg = ThFieldRegistration(context: () => mounted ? context : null, focus: _focusFirst);
  final _group = FocusNode(debugLabel: 'ThFormList', skipTraversal: true, canRequestFocus: false);
  final _addFocus = FocusNode(debugLabel: 'ThFormList add');
  final Map<(Key, _Action), FocusNode> _buttons = {};
  final Map<Key, FocusNode> _rows = {};
  ThFormController? _controller;
  VoidCallback? _unregister;
  List<Key> _own = [];
  int _reset = -1;
  int _next = 0;
  (Key?, _Action?)? _pending;

  void _focusFirst() => _group.traversalDescendants.firstOrNull?.requestFocus();

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final c = widget.keys == null ? ThFormScope.maybeOf(context)?.controller : null;
    if (c == _controller) return;
    _unregister?.call();
    _controller = c;
    _unregister = c?.register(widget.name, _reg);
    c?.seed(widget.name, widget.initialValue);
  }

  @override
  void dispose() {
    _unregister?.call();
    _group.dispose();
    _addFocus.dispose();
    for (final n in [..._buttons.values, ..._rows.values]) {
      n.dispose();
    }
    super.dispose();
  }

  FocusNode _button(Key key, _Action a) => _buttons[(key, a)] ??= FocusNode(debugLabel: 'ThFormList $a');
  FocusNode _row(Key key) =>
      _rows[key] ??= FocusNode(debugLabel: 'ThFormList row', skipTraversal: true, canRequestFocus: false);

  String _rowName(int i, ThStrings s) => widget.rowLabel?.call(i) ?? thFormat(s.formListRow, {'index': i + 1});

  String _announcement = '';

  /// Read out by the live region under the list.
  void _announce(String message) => setState(() => _announcement = message);

  /// After the rebuild: focus what the last change asked for.
  void _afterChange() {
    final p = _pending;
    _pending = null;
    if (p == null) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final (key, action) = p;
      if (key == null) return _addFocus.requestFocus();
      if (action == null) return _rows[key]?.traversalDescendants.firstOrNull?.requestFocus();
      final order = switch (action) {
        _Action.up => [_Action.up, _Action.down, _Action.remove],
        _Action.down => [_Action.down, _Action.up, _Action.remove],
        _Action.remove => [_Action.remove],
      };
      for (final a in order) {
        final n = _buttons[(key, a)];
        if (n != null && n.context != null && n.canRequestFocus) return n.requestFocus();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    _reg
      ..label = widget.label
      ..rules = widget.rules;
    final c = _controller;
    return c == null
        ? _build(context, null)
        : ListenableBuilder(listenable: c, builder: (context, _) => _build(context, c));
  }

  Widget _build(BuildContext context, ThFormController? c) {
    final th = context.th;
    final s = th.strings;
    final scope = ThFormScope.maybeOf(context);
    final controlled = widget.keys != null;
    final raw = c?.getValue(widget.name);
    final items = raw is List ? List<Object?>.of(raw) : <Object?>[];
    if (!controlled) {
      if (_reset != (c?.resetCount ?? 0)) {
        _reset = c?.resetCount ?? 0;
        _own = [];
      }
      while (_own.length < items.length) {
        _own.add(ValueKey('row${_next++}'));
      }
      if (_own.length > items.length) _own = _own.sublist(0, items.length);
    }
    final keys = widget.keys ?? _own;
    final enabled = widget.enabled ?? scope?.enabled ?? true;
    final readOnly = widget.readOnly ?? scope?.readOnly ?? false;
    final editable = enabled && !readOnly;
    final error = widget.error ?? c?.errorOf(widget.name);
    final max = widget.max;

    void add() {
      final index = keys.length;
      if (controlled) {
        widget.onAdd?.call();
      } else if (c != null) {
        _own.add(ValueKey('row${_next++}'));
        c.listChange(widget.name, [...items, widget.newItem?.call() ?? <String, Object?>{}], (i) => i);
      }
      _pending = controlled ? null : (_own.last, null);
      _announce(thFormat(s.formListAdded, {'row': _rowName(index, s)}));
      _afterChange();
    }

    void remove(int index) {
      final removed = _rowName(index, s);
      final next = index + 1 < keys.length ? keys[index + 1] : (index > 0 ? keys[index - 1] : null);
      if (controlled) {
        widget.onRemove?.call(index);
      } else if (c != null) {
        _own.removeAt(index);
        c.listChange(widget.name, [...items]..removeAt(index), (i) => i == index ? -1 : (i > index ? i - 1 : i));
      }
      _pending = (next, next == null ? null : _Action.remove);
      _announce(thFormat(s.formListRemoved, {'row': removed}));
      _afterChange();
    }

    void move(int from, int to, _Action action) {
      final key = keys[from];
      if (controlled) {
        widget.onMove?.call(from, to);
      } else if (c != null) {
        final k = _own[from];
        _own[from] = _own[to];
        _own[to] = k;
        final next = [...items];
        final v = next[from];
        next[from] = next[to];
        next[to] = v;
        c.listChange(widget.name, next, (i) => i == from ? to : (i == to ? from : i));
      }
      _pending = (key, action);
      _announce(thFormat(s.formListMoved, {'row': _rowName(from, s), 'index': to + 1}));
      _afterChange();
    }

    final cl = th.colors;
    final rows = [
      for (var i = 0; i < keys.length; i++)
        Builder(
          key: keys[i],
          builder: (context) {
            final key = keys[i];
            final name = _rowName(i, s);
            final row = ThFormListRow(key: key, index: i, label: name, listName: widget.name);
            final actions = [
              if (widget.reorderable) ...[
                ThIconButton(
                  icon: ThIcons.sortAscending,
                  label: thFormat(s.formListMoveUp, {'row': name}),
                  size: ThIconButtonSize.sm,
                  focusNode: _button(key, _Action.up),
                  onPressed: i == 0 ? null : () => move(i, i - 1, _Action.up),
                ),
                ThIconButton(
                  icon: ThIcons.sortDescending,
                  label: thFormat(s.formListMoveDown, {'row': name}),
                  size: ThIconButtonSize.sm,
                  focusNode: _button(key, _Action.down),
                  onPressed: i == keys.length - 1 ? null : () => move(i, i + 1, _Action.down),
                ),
              ],
              ThIconButton(
                icon: ThIcons.close,
                label: thFormat(s.formListRemove, {'row': name}),
                size: ThIconButtonSize.sm,
                focusNode: _button(key, _Action.remove),
                onPressed: keys.length <= widget.min ? null : () => remove(i),
              ),
            ];
            return DecoratedBox(
              decoration: BoxDecoration(
                color: cl.paperCard,
                border: Border.all(color: cl.rule, width: Th.border),
                borderRadius: BorderRadius.circular(ThRadius.lg),
              ),
              child: Padding(
                padding: const EdgeInsets.all(Sp.x3),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  mainAxisSize: MainAxisSize.min,
                  spacing: Sp.x2,
                  children: [
                    Focus(focusNode: _row(key), child: widget.rowBuilder(context, row)),
                    if (editable) Row(mainAxisAlignment: MainAxisAlignment.end, spacing: Sp.x2, children: actions),
                  ],
                ),
              ),
            );
          },
        ),
    ];

    return Focus(
      focusNode: _group,
      child: Semantics(
        container: true,
        explicitChildNodes: true,
        label: widget.label,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (!widget.hideLabel)
              ExcludeSemantics(
                child: Padding(
                  padding: const EdgeInsets.only(bottom: Sp.x2),
                  child: Text(widget.label, style: th.text.label),
                ),
              ),
            if (widget.hint case final hint?)
              Padding(
                padding: const EdgeInsets.only(bottom: Sp.x2),
                child: Text(hint, style: th.text.small.copyWith(color: cl.inkFaint)),
              ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              spacing: Sp.x3,
              children: rows,
            ),
            if (editable)
              Padding(
                padding: EdgeInsets.only(top: keys.isEmpty ? 0 : Sp.x3),
                child: Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: ThButton(
                    label: widget.addLabel ?? s.formListAdd,
                    variant: ThButtonVariant.secondary,
                    size: ThButtonSize.sm,
                    leading: const Icon(ThIcons.add),
                    focusNode: _addFocus,
                    onPressed: max != null && keys.length >= max ? null : add,
                  ),
                ),
              ),
            FieldBelow(error: error),
            Semantics(liveRegion: true, label: _announcement, child: const SizedBox.shrink()),
          ],
        ),
      ),
    );
  }
}
