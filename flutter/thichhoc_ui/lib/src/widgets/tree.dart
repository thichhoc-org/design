import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/field_menu.dart' show markedSpan;
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../foundation/tree_model.dart';
import '../icons.dart';
import '../text_match.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'spinner.dart';

/// One node of a [ThTree] (and [ThTreeSelect]).
@immutable
class ThTreeItem<T> {
  const ThTreeItem({
    required this.value,
    required this.label,
    this.children,
    this.enabled = true,
    this.isLeaf,
    this.icon,
  });

  final T value;
  final String label;

  /// The nodes under this one; null with [isLeaf] false = not loaded yet
  /// (loaded with [ThTree.onLoadChildren] when it opens).
  final List<ThTreeItem<T>>? children;

  /// false → shown dimmed, cannot be selected, checked or dragged.
  final bool enabled;

  /// null: a leaf when it has no [children]. false without children: a
  /// branch whose children load on expand.
  final bool? isLeaf;

  /// A glyph before the label (a folder, a lesson).
  final IconData? icon;

  /// Whether the node opens (it has, or will load, children).
  bool get isBranch => (children?.isNotEmpty ?? false) || (children == null && isLeaf == false);
}

/// What a click or Enter does to a [ThTree] row.
enum ThTreeSelectionMode {
  /// Rows are not selectable; a press opens or closes a branch (or checks
  /// it, when checkable).
  none,

  /// One row at a time.
  single,

  /// A press toggles a row.
  multiple,
}

/// Where a dragged row lands relative to the target row.
enum ThTreeDropPosition {
  /// Just above the target, as its previous sibling.
  before,

  /// Just below the target, as its next sibling.
  after,

  /// Into the target, as a child.
  inside,
}

/// A drag (or Alt + ↑ / ↓) of [value] to [position] of [target]. The app
/// reorders the items.
@immutable
class ThTreeMove<T> {
  const ThTreeMove({required this.value, required this.target, required this.position});

  final T value;
  final T target;
  final ThTreeDropPosition position;

  @override
  bool operator ==(Object other) =>
      other is ThTreeMove<T> && other.value == value && other.target == target && other.position == position;

  @override
  int get hashCode => Object.hash(value, target, position);

  @override
  String toString() => 'ThTreeMove($value → ${position.name} $target)';
}

/// A hierarchy that opens level by level — React's `Tree`. Spec:
/// docs/components/tree.md.
///
/// Every value collection ([expanded], [selected], [checked]) is a list in
/// document order, like the web's `string[]`. Pass null to let the tree keep
/// it itself (seeded by [initiallyExpanded]); pass a list and the matching
/// callback to own it.
///
/// Keyboard (one tab stop): ↑ ↓ rows, → open / first child, ← close /
/// parent, Home / End, Enter selects, Space checks (checkable) or selects, a
/// letter jumps to the next row starting with it, Alt + ↑ / ↓ moves a row
/// among its siblings ([draggable]).
class ThTree<T extends Object> extends StatefulWidget {
  const ThTree({
    required this.label,
    required this.items,
    this.expanded,
    this.initiallyExpanded = const [],
    this.onExpandedChanged,
    this.selectionMode = ThTreeSelectionMode.single,
    this.selected,
    this.onSelectedChanged,
    this.checkable = false,
    this.checked,
    this.onCheckedChanged,
    this.onLoadChildren,
    this.draggable = false,
    this.onMove,
    this.height,
    this.query = '',
    this.labelBuilder,
    this.autofocus = false,
    this.focusNode,
    super.key,
  });

  /// Accessible name of the tree.
  final String label;
  final List<ThTreeItem<T>> items;

  /// Open branches; null = kept by the tree, starting at [initiallyExpanded].
  final List<T>? expanded;
  final List<T> initiallyExpanded;
  final ValueChanged<List<T>>? onExpandedChanged;
  final ThTreeSelectionMode selectionMode;

  /// Selected rows; null = kept by the tree.
  final List<T>? selected;
  final ValueChanged<List<T>>? onSelectedChanged;

  /// A checkbox per row, with the cascade (see [checked]).
  final bool checkable;

  /// Checked values: every checked leaf and every fully checked branch;
  /// null = kept by the tree.
  final List<T>? checked;
  final ValueChanged<List<T>>? onCheckedChanged;

  /// Loads a branch's children when it opens (the app adds them to
  /// [items]); a spinner shows until it completes.
  final Future<void> Function(ThTreeItem<T> item)? onLoadChildren;

  /// Rows can be dragged: long-press, or the grip with a mouse.
  final bool draggable;
  final ValueChanged<ThTreeMove<T>>? onMove;

  /// Scroll inside this height; rows are then virtual (only the visible ones
  /// are built), each [ThSize.hit] tall.
  final double? height;

  /// Only items matching this (accent-insensitive) and their ancestors, all
  /// open, with the match marked.
  final String query;

  /// Replaces a row's label (a badge after it…).
  final Widget Function(BuildContext context, ThTreeItem<T> item)? labelBuilder;
  final bool autofocus;
  final FocusNode? focusNode;

  @override
  State<ThTree<T>> createState() => _ThTreeState<T>();
}

class _ThTreeState<T extends Object> extends State<ThTree<T>> {
  late List<T> _ownExpanded = [...widget.initiallyExpanded];
  List<T> _ownSelected = const [];
  List<T> _ownChecked = const [];
  final Set<T> _loading = {};
  FocusNode? _ownFocus;
  final _scroll = ScrollController();
  T? _active;
  bool _focused = false;
  T? _hovered;
  T? _dropTarget;
  final Map<T, GlobalKey> _rowKeys = {};
  ThTreeDropPosition? _dropPosition;
  String _typed = '';
  Timer? _typedReset;

  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'ThTree'));
  List<T> get _expanded => widget.expanded ?? _ownExpanded;
  List<T> get _selected => widget.selected ?? _ownSelected;
  List<T> get _checked => widget.checked ?? _ownChecked;

  @override
  void dispose() {
    _typedReset?.cancel();
    _ownFocus?.dispose();
    _scroll.dispose();
    super.dispose();
  }

  List<TreeRow<T>> get _rows => treeRows(widget.items, _expanded.toSet(), widget.query);

  void _setExpanded(List<T> next) {
    if (widget.expanded == null) setState(() => _ownExpanded = next);
    widget.onExpandedChanged?.call(next);
  }

  void _toggleExpanded(ThTreeItem<T> item, {bool? open}) {
    if (!item.isBranch) return;
    final isOpen = _expanded.contains(item.value);
    final want = open ?? !isOpen;
    if (want == isOpen) return;
    _setExpanded(want ? [..._expanded, item.value] : [..._expanded.where((v) => v != item.value)]);
    if (want && item.children == null) _load(item);
  }

  void _load(ThTreeItem<T> item) {
    final load = widget.onLoadChildren;
    if (load == null || _loading.contains(item.value)) return;
    setState(() => _loading.add(item.value));
    load(item).whenComplete(() {
      if (mounted) setState(() => _loading.remove(item.value));
    });
  }

  void _select(ThTreeItem<T> item) {
    if (!item.enabled) return;
    final List<T> next;
    switch (widget.selectionMode) {
      case ThTreeSelectionMode.none:
        if (widget.checkable) {
          _check(item);
        } else {
          _toggleExpanded(item);
        }
        return;
      case ThTreeSelectionMode.single:
        next = [item.value];
      case ThTreeSelectionMode.multiple:
        final on = _selected.contains(item.value);
        final set = on ? (_selected.toSet()..remove(item.value)) : {..._selected, item.value};
        next = [
          for (final i in treeWalk(widget.items))
            if (set.contains(i.value)) i.value,
        ];
    }
    if (widget.selected == null) setState(() => _ownSelected = next);
    widget.onSelectedChanged?.call(next);
  }

  void _check(ThTreeItem<T> item) {
    if (!item.enabled || !widget.checkable) return;
    final states = treeCheckStates(widget.items, _checked.toSet());
    final next = treeToggleChecked(widget.items, _checked.toSet(), item, states[item.value] != true);
    if (widget.checked == null) setState(() => _ownChecked = next);
    widget.onCheckedChanged?.call(next);
  }

  // ---- keyboard ----

  void _activate(List<TreeRow<T>> rows, int index) {
    if (rows.isEmpty) return;
    final i = index.clamp(0, rows.length - 1);
    setState(() => _active = rows[i].item.value);
    if (widget.height != null && _scroll.hasClients) {
      final top = i * ThSize.hit;
      final view = _scroll.position.viewportDimension;
      if (top < _scroll.offset) {
        _scroll.jumpTo(top);
      } else if (top + ThSize.hit > _scroll.offset + view) {
        _scroll.jumpTo(top + ThSize.hit - view);
      }
    }
  }

  void _moveBySibling(TreeRow<T> row, int delta) {
    final onMove = widget.onMove;
    if (!widget.draggable || onMove == null || !row.item.enabled) return;
    final j = row.index + delta;
    if (j < 0 || j >= row.count) return;
    onMove(
      ThTreeMove(
        value: row.item.value,
        target: row.siblings[j].value,
        position: delta < 0 ? ThTreeDropPosition.before : ThTreeDropPosition.after,
      ),
    );
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final rows = _rows;
    if (rows.isEmpty) return KeyEventResult.ignored;
    var at = rows.indexWhere((r) => r.item.value == _active);
    if (at < 0) at = 0;
    final row = rows[at];
    final alt = HardwareKeyboard.instance.isAltPressed;
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowDown:
        alt ? _moveBySibling(row, 1) : _activate(rows, at + 1);
      case LogicalKeyboardKey.arrowUp:
        alt ? _moveBySibling(row, -1) : _activate(rows, at - 1);
      case LogicalKeyboardKey.home:
        _activate(rows, 0);
      case LogicalKeyboardKey.end:
        _activate(rows, rows.length - 1);
      case LogicalKeyboardKey.arrowRight:
        final item = row.item;
        if (item.isBranch && !_expanded.contains(item.value) && widget.query.trim().isEmpty) {
          _toggleExpanded(item, open: true);
        } else if (at + 1 < rows.length && rows[at + 1].parent?.value == item.value) {
          _activate(rows, at + 1);
        }
      case LogicalKeyboardKey.arrowLeft:
        final item = row.item;
        if (item.isBranch && _expanded.contains(item.value) && widget.query.trim().isEmpty) {
          _toggleExpanded(item, open: false);
        } else if (row.parent case final p?) {
          _activate(rows, rows.indexWhere((r) => r.item.value == p.value));
        }
      case LogicalKeyboardKey.enter || LogicalKeyboardKey.numpadEnter:
        _select(row.item);
      case LogicalKeyboardKey.space:
        widget.checkable ? _check(row.item) : _select(row.item);
      default:
        final ch = event.character;
        if (ch == null || ch.trim().isEmpty || ch.length != 1) return KeyEventResult.ignored;
        _typedReset?.cancel();
        _typed += ThTextMatch.fold(ch);
        _typedReset = Timer(ThMotion.durationSlow * 3, () => _typed = '');
        for (var k = 1; k <= rows.length; k++) {
          final i = (at + (_typed.length == 1 ? k : k - 1)) % rows.length;
          if (ThTextMatch.fold(rows[i].item.label).startsWith(_typed)) {
            _activate(rows, i);
            break;
          }
        }
    }
    return KeyEventResult.handled;
  }

  // ---- drag ----

  bool _canDrop(T dragged, ThTreeItem<T> target) {
    final source = treeFind(widget.items, dragged);
    return source != null && !treeIsWithin(source, target.value);
  }

  ThTreeDropPosition _positionAt(BuildContext rowContext, Offset global) {
    final box = rowContext.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return ThTreeDropPosition.inside;
    final y = box.globalToLocal(global).dy / box.size.height;
    return y < 1 / 3 ? ThTreeDropPosition.before : (y > 2 / 3 ? ThTreeDropPosition.after : ThTreeDropPosition.inside);
  }

  @override
  Widget build(BuildContext context) {
    final rows = _rows;
    final Map<T, bool?> states = widget.checkable ? treeCheckStates(widget.items, _checked.toSet()) : {};
    if (_active == null || !rows.any((r) => r.item.value == _active)) {
      _active = rows.isEmpty ? null : rows.first.item.value;
    }
    final showFocus = _focused && FocusManager.instance.highlightMode == FocusHighlightMode.traditional;
    Widget row(int i) => _buildRow(context, rows[i], states, active: showFocus && rows[i].item.value == _active);

    final h = widget.height;
    final Widget list = h != null
        ? SizedBox(
            height: h,
            child: ListView.builder(
              controller: _scroll,
              itemExtent: ThSize.hit,
              itemCount: rows.length,
              itemBuilder: (context, i) => row(i),
            ),
          )
        : Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [for (var i = 0; i < rows.length; i++) row(i)],
          );

    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: widget.label,
      child: Focus(
        focusNode: _focus,
        autofocus: widget.autofocus,
        onKeyEvent: _key,
        onFocusChange: (f) => setState(() => _focused = f),
        child: list,
      ),
    );
  }

  Widget _buildRow(BuildContext context, TreeRow<T> row, Map<T, bool?> states, {required bool active}) {
    final th = context.th;
    final c = th.colors;
    final item = row.item;
    final value = item.value;
    final enabled = item.enabled;
    final branch = item.isBranch;
    final open = branch && (widget.query.trim().isNotEmpty || _expanded.contains(value));
    final loading = _loading.contains(value);
    final selected = widget.selectionMode != ThTreeSelectionMode.none && _selected.contains(value);
    final checkState = widget.checkable ? states[value] : false;
    final virtual = widget.height != null;
    final dropHere = _dropTarget == value ? _dropPosition : null;

    final chevron = SizedBox.square(
      dimension: Sp.x6,
      child: loading
          ? const Center(child: ThSpinner(size: ThSpinnerSize.sm))
          : branch
          ? GestureDetector(
              behavior: HitTestBehavior.opaque,
              excludeFromSemantics: true,
              onTap: () => _toggleExpanded(item),
              child: AnimatedRotation(
                turns: open ? .25 : 0,
                duration: th.duration(ThMotion.durationFast),
                child: Icon(ThIcons.chevronRight, size: ThSize.icon, color: c.inkSoft),
              ),
            )
          : null,
    );

    final checkbox = widget.checkable
        ? GestureDetector(
            behavior: HitTestBehavior.opaque,
            excludeFromSemantics: true,
            onTap: enabled ? () => _check(item) : null,
            child: SizedBox(
              width: Sp.x8,
              height: ThSize.hit,
              child: Center(child: _Box(state: checkState, enabled: enabled)),
            ),
          )
        : null;

    final style = th.text.body.copyWith(color: c.ink);
    final label =
        widget.labelBuilder?.call(context, item) ??
        Text.rich(
          markedSpan(context, item.label, widget.query, style),
          maxLines: virtual ? 1 : 2,
          overflow: TextOverflow.ellipsis,
        );

    Widget content = Container(
      constraints: BoxConstraints(minHeight: ThSize.hit, maxHeight: virtual ? ThSize.hit : double.infinity),
      padding: EdgeInsetsDirectional.only(start: Sp.x2 + row.depth * Sp.x6, end: Sp.x2),
      decoration: BoxDecoration(
        color: selected
            ? c.accentSoft
            : (enabled && (_hovered == value || dropHere == ThTreeDropPosition.inside) ? c.paperShade : null),
        borderRadius: BorderRadius.circular(ThRadius.sm),
        border: dropHere == ThTreeDropPosition.inside ? Border.all(color: c.accent, width: Th.borderStrong) : null,
      ),
      child: Opacity(
        opacity: enabled ? 1 : Th.disabledOpacity,
        child: Row(
          spacing: Sp.x1,
          children: [
            chevron,
            ?checkbox,
            if (item.icon case final i?)
              Padding(
                padding: const EdgeInsetsDirectional.only(end: Sp.x1),
                child: Icon(i, size: ThSize.icon, color: c.inkSoft),
              ),
            Expanded(child: label),
            if (widget.draggable && enabled)
              Draggable<T>(
                data: value,
                dragAnchorStrategy: pointerDragAnchorStrategy,
                feedback: _DragFeedback(label: item.label),
                child: MouseRegion(
                  cursor: SystemMouseCursors.grab,
                  child: SizedBox(
                    width: Sp.x8,
                    height: ThSize.hit,
                    child: Icon(ThIcons.grip, size: ThSize.icon, color: c.inkFaint),
                  ),
                ),
              ),
          ],
        ),
      ),
    );

    // The drop line before / after the row.
    if (dropHere == ThTreeDropPosition.before || dropHere == ThTreeDropPosition.after) {
      content = Stack(
        children: [
          content,
          PositionedDirectional(
            start: Sp.x2 + row.depth * Sp.x6,
            end: 0,
            top: dropHere == ThTreeDropPosition.before ? 0 : null,
            bottom: dropHere == ThTreeDropPosition.after ? 0 : null,
            child: SizedBox(height: Th.borderStrong, child: ColoredBox(color: c.accent)),
          ),
        ],
      );
    }

    content = FocusRing(visible: active, radius: ThRadius.sm, inside: true, child: content);

    final rowWidget = MouseRegion(
      cursor: enabled ? SystemMouseCursors.click : MouseCursor.defer,
      onEnter: (_) => setState(() => _hovered = value),
      onExit: (_) => setState(() => _hovered = _hovered == value ? null : _hovered),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        excludeFromSemantics: true,
        onTap: () {
          setState(() => _active = value);
          if (enabled) _select(item);
        },
        child: content,
      ),
    );

    final hint = loading ? th.strings.loading : null;
    Widget semantic = Semantics(
      container: true,
      enabled: enabled,
      button: true,
      label: item.label,
      hint: hint,
      expanded: branch ? open : null,
      selected: widget.selectionMode == ThTreeSelectionMode.none ? null : selected,
      checked: widget.checkable && checkState != null ? checkState : null,
      mixed: widget.checkable && checkState == null ? true : null,
      onTap: enabled ? () => _select(item) : null,
      excludeSemantics: true,
      child: rowWidget,
    );

    if (!widget.draggable || widget.onMove == null) return semantic;
    final rowKey = _rowKeys.putIfAbsent(value, GlobalKey.new);
    final inner = semantic;
    semantic = DragTarget<T>(
      onWillAcceptWithDetails: (d) => _canDrop(d.data, item),
      onMove: (d) {
        // The feedback is anchored at the pointer (pointerDragAnchorStrategy),
        // so its offset is where the pointer is.
        final rowContext = rowKey.currentContext;
        if (rowContext == null) return;
        final p = _positionAt(rowContext, d.offset);
        if (_dropTarget != value || _dropPosition != p) {
          setState(() {
            _dropTarget = value;
            _dropPosition = p;
          });
        }
      },
      onLeave: (_) => setState(() => _dropTarget = _dropTarget == value ? null : _dropTarget),
      onAcceptWithDetails: (d) {
        final position = _dropTarget == value ? (_dropPosition ?? ThTreeDropPosition.inside) : ThTreeDropPosition.inside;
        setState(() => _dropTarget = _dropPosition = null);
        widget.onMove?.call(ThTreeMove(value: d.data, target: value, position: position));
      },
      builder: (context, candidates, rejected) => KeyedSubtree(key: rowKey, child: inner),
    );
    if (!enabled) return semantic;
    return LongPressDraggable<T>(
      data: value,
      dragAnchorStrategy: pointerDragAnchorStrategy,
      feedback: _DragFeedback(label: item.label),
      // A long press (touch) anywhere on the row; a mouse also has the grip.
      child: semantic,
    );
  }
}

/// A checkbox glyph: checked, unchecked or (null) mixed.
class _Box extends StatelessWidget {
  const _Box({required this.state, required this.enabled});

  final bool? state;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final on = state != false;
    final (Color fill, Color edge) = switch ((enabled, on)) {
      (true, true) => (c.accent, c.accent),
      (true, false) => (c.paperCard, c.ruleStrong),
      (false, true) => (c.ruleStrong, c.ruleStrong),
      (false, false) => (c.paperShade, c.rule),
    };
    return AnimatedContainer(
      duration: th.duration(ThMotion.durationFast),
      width: ThSize.icon,
      height: ThSize.icon,
      decoration: BoxDecoration(
        color: fill,
        borderRadius: BorderRadius.circular(ThRadius.sm),
        border: Border.all(color: edge, width: Th.borderStrong),
      ),
      child: on ? Icon(state == null ? ThIcons.minus : ThIcons.check, size: ThSize.iconSm, color: c.onAccent) : null,
    );
  }
}

/// What follows the pointer while a row is dragged.
class _DragFeedback extends StatelessWidget {
  const _DragFeedback({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x2),
      decoration: BoxDecoration(
        color: c.paperCard,
        borderRadius: BorderRadius.circular(ThRadius.sm),
        border: Border.all(color: c.accent, width: Th.border),
        boxShadow: thShadow(2, dark: th.isDark),
      ),
      child: Text(label, style: th.text.body.copyWith(color: c.ink, decoration: TextDecoration.none)),
    );
  }
}
