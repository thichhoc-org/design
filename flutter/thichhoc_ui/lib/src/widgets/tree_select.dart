import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/field_menu.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart' show FocusRing;
import '../foundation/select_parts.dart';
import '../foundation/tree_model.dart';
import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'search_field.dart';
import 'text_field.dart';
import 'tree.dart';

/// Which checked values a checkable [ThMultiTreeSelect] shows and reports.
enum ThShowChecked {
  /// Every checked leaf and every fully checked branch.
  all,

  /// A fully checked branch stands for its leaves (the default).
  parent,

  /// Leaves only.
  child,
}

/// A labelled field whose menu is a [ThTree]: pick one node — React's
/// `TreeSelect`. For several, [ThMultiTreeSelect]. Spec:
/// docs/components/tree-select.md.
///
/// The menu opens under the field (above when there is no room) with a
/// search box ([searchable], accent-insensitive) over the tree. A pick closes
/// it; with [selectableBranches] false a branch only opens.
class ThTreeSelect<T extends Object> extends StatelessWidget {
  const ThTreeSelect({
    required this.label,
    required this.items,
    required this.value,
    required this.onChanged,
    this.searchable = true,
    this.selectableBranches = true,
    this.onLoadChildren,
    this.initiallyExpanded,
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
  final List<ThTreeItem<T>> items;

  /// The picked value; null shows [placeholder].
  final T? value;

  /// null → disabled. Clearing reports null.
  final ValueChanged<T?>? onChanged;
  final bool searchable;
  final bool selectableBranches;
  final Future<void> Function(ThTreeItem<T> item)? onLoadChildren;

  /// Open branches when the menu first opens; null = the value's ancestors.
  final List<T>? initiallyExpanded;
  final String? placeholder;
  final bool clearable;
  final bool hideLabel;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;

  @override
  Widget build(BuildContext context) {
    final change = onChanged;
    return _TreeSelectField<T>(
      label: label,
      items: items,
      values: [?value],
      onChanged: change == null ? null : (v) => change(v.isEmpty ? null : v.last),
      multiple: false,
      searchable: searchable,
      selectableBranches: selectableBranches,
      onLoadChildren: onLoadChildren,
      initiallyExpanded: initiallyExpanded,
      placeholder: placeholder,
      clearable: clearable,
      hideLabel: hideLabel,
      hint: hint,
      error: error,
      size: size,
      variant: variant,
      readOnly: readOnly,
    );
  }
}

/// A [ThTreeSelect] for several values, shown as chips — React's
/// `TreeSelect multiple`. [checkable] adds the tree's checkbox cascade; what
/// it reports follows [showCheckedStrategy]. The menu stays open while
/// picking.
class ThMultiTreeSelect<T extends Object> extends StatelessWidget {
  const ThMultiTreeSelect({
    required this.label,
    required this.items,
    required this.values,
    required this.onChanged,
    this.checkable = false,
    this.showCheckedStrategy = ThShowChecked.parent,
    this.maxTags,
    this.searchable = true,
    this.selectableBranches = true,
    this.onLoadChildren,
    this.initiallyExpanded,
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
  final List<ThTreeItem<T>> items;
  final List<T> values;

  /// null → disabled.
  final ValueChanged<List<T>>? onChanged;
  final bool checkable;
  final ThShowChecked showCheckedStrategy;

  /// Chips beyond it collapse into "+n".
  final int? maxTags;
  final bool searchable;
  final bool selectableBranches;
  final Future<void> Function(ThTreeItem<T> item)? onLoadChildren;
  final List<T>? initiallyExpanded;
  final String? placeholder;
  final bool clearable;
  final bool hideLabel;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;

  @override
  Widget build(BuildContext context) => _TreeSelectField<T>(
    label: label,
    items: items,
    values: values,
    onChanged: onChanged,
    multiple: true,
    checkable: checkable,
    strategy: showCheckedStrategy,
    maxTags: maxTags,
    searchable: searchable,
    selectableBranches: selectableBranches,
    onLoadChildren: onLoadChildren,
    initiallyExpanded: initiallyExpanded,
    placeholder: placeholder,
    clearable: clearable,
    hideLabel: hideLabel,
    hint: hint,
    error: error,
    size: size,
    variant: variant,
    readOnly: readOnly,
  );
}

class _TreeSelectField<T extends Object> extends StatefulWidget {
  const _TreeSelectField({
    required this.label,
    required this.items,
    required this.values,
    required this.onChanged,
    required this.multiple,
    required this.searchable,
    required this.selectableBranches,
    required this.onLoadChildren,
    required this.initiallyExpanded,
    required this.placeholder,
    required this.clearable,
    required this.hideLabel,
    required this.hint,
    required this.error,
    required this.size,
    required this.variant,
    required this.readOnly,
    this.checkable = false,
    this.strategy = ThShowChecked.parent,
    this.maxTags,
  });

  final String label;
  final List<ThTreeItem<T>> items;
  final List<T> values;
  final ValueChanged<List<T>>? onChanged;
  final bool multiple;
  final bool checkable;
  final ThShowChecked strategy;
  final int? maxTags;
  final bool searchable;
  final bool selectableBranches;
  final Future<void> Function(ThTreeItem<T> item)? onLoadChildren;
  final List<T>? initiallyExpanded;
  final String? placeholder;
  final bool clearable;
  final bool hideLabel;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;

  @override
  State<_TreeSelectField<T>> createState() => _TreeSelectFieldState<T>();
}

class _TreeSelectFieldState<T extends Object> extends State<_TreeSelectField<T>>
    with FieldMenuHost<_TreeSelectField<T>> {
  final _fieldFocus = FocusNode(debugLabel: 'ThTreeSelect');
  List<T>? _expanded;
  String _query = '';
  bool _hovered = false;
  bool _focusShown = false;

  bool get _enabled => widget.onChanged != null && !widget.readOnly;

  @override
  void didUpdateWidget(_TreeSelectField<T> old) {
    super.didUpdateWidget(old);
    if (widget.onChanged == null && menuOpen) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) setState(closeMenu);
      });
    }
  }

  @override
  void dispose() {
    _fieldFocus.dispose();
    super.dispose();
  }

  void _open() {
    if (!_enabled || menuOpen) return;
    _expanded ??=
        widget.initiallyExpanded ?? {for (final v in widget.values) ...treeAncestors(widget.items, v)}.toList();
    _query = '';
    setState(() => openMenu(7));
  }

  void _close({bool refocus = true}) {
    if (!menuOpen) return;
    setState(closeMenu);
    if (refocus) _fieldFocus.requestFocus();
  }

  void _toggleExpanded(T value) {
    final e = _expanded ?? const [];
    setState(() => _expanded = e.contains(value) ? [...e.where((v) => v != value)] : [...e, value]);
  }

  /// The full checked set (leaves + fully checked branches) for the values.
  List<T> get _fullChecked => treeNormalizeChecked(widget.items, treeExpandChecked(widget.items, widget.values));

  /// [full] reduced to what the strategy reports.
  List<T> _report(List<T> full) {
    final set = full.toSet();
    return switch (widget.strategy) {
      ThShowChecked.all => full,
      ThShowChecked.child => [
        for (final v in full)
          if (!(treeFind(widget.items, v)?.children?.isNotEmpty ?? false)) v,
      ],
      ThShowChecked.parent => [
        for (final v in full)
          if (!treeAncestors(widget.items, v).any(set.contains)) v,
      ],
    };
  }

  void _picked(List<T> selected) {
    final change = widget.onChanged;
    if (change == null) return;
    final before = widget.values.toSet();
    final toggled = selected.toSet().difference(before).followedBy(before.difference(selected.toSet())).firstOrNull;
    final item = toggled == null ? null : treeFind(widget.items, toggled);
    if (item != null && item.isBranch && !widget.selectableBranches) {
      _toggleExpanded(item.value);
      return;
    }
    if (!widget.multiple) {
      if (selected.isNotEmpty) change([selected.last]);
      _close();
      return;
    }
    change(selected);
  }

  void _remove(T value) {
    final change = widget.onChanged;
    if (change == null) return;
    if (widget.checkable) {
      final item = treeFind(widget.items, value);
      if (item == null) return change([...widget.values.where((v) => v != value)]);
      change(_report(treeToggleChecked(widget.items, _fullChecked.toSet(), item, false)));
    } else {
      change([...widget.values.where((v) => v != value)]);
    }
  }

  String _labelOf(T value) => treeFind(widget.items, value)?.label ?? '$value';

  Widget _popup(BuildContext context) {
    final th = context.th;
    final w = widget;
    final tree = ThTree<T>(
      label: w.label,
      items: w.items,
      expanded: _expanded ?? const [],
      onExpandedChanged: (v) => setState(() => _expanded = v),
      selectionMode: w.checkable
          ? ThTreeSelectionMode.none
          : (w.multiple ? ThTreeSelectionMode.multiple : ThTreeSelectionMode.single),
      selected: w.checkable ? const [] : w.values,
      onSelectedChanged: _picked,
      checkable: w.checkable,
      checked: w.checkable ? _fullChecked : null,
      onCheckedChanged: (full) => w.onChanged?.call(_report(full)),
      onLoadChildren: w.onLoadChildren,
      query: _query,
      autofocus: !w.searchable,
    );
    final empty = _query.trim().isNotEmpty && treeRows(w.items, const {}, _query).isEmpty;
    return CallbackShortcuts(
      bindings: {const SingleActivator(LogicalKeyboardKey.escape): _close},
      child: FocusScope(
        child: SelectMenuSurface(
          label: w.label,
          maxHeight: fieldMenuMaxHeight + ThSize.controlSm + Sp.x2,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (w.searchable)
                Padding(
                  padding: const EdgeInsets.only(bottom: Sp.x1),
                  child: ThSearchField(
                    label: th.strings.search,
                    size: ThFieldSize.sm,
                    autofocus: true,
                    onChanged: (q) => setState(() => _query = q),
                  ),
                ),
              Flexible(
                child: empty
                    ? Padding(
                        padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x3),
                        child: Text(th.strings.noResults, style: th.text.body.copyWith(color: th.colors.inkFaint)),
                      )
                    : SingleChildScrollView(child: tree),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final w = widget;
    final values = w.values;
    final error = w.error != null;
    final placeholder = Text(
      w.placeholder ?? '',
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: th.text.body.copyWith(color: c.inkFaint),
    );

    final Widget content;
    final String? semanticValue;
    if (!w.multiple) {
      final v = values.firstOrNull;
      semanticValue = v == null ? w.placeholder : _labelOf(v);
      content = v == null
          ? placeholder
          : Text(
              _labelOf(v),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: th.text.body.copyWith(color: _enabled || w.readOnly ? c.ink : c.inkFaint),
            );
    } else {
      final shown = w.maxTags == null ? values : values.take(w.maxTags!).toList();
      final hidden = values.length - shown.length;
      semanticValue = values.isEmpty ? w.placeholder : thFormat(th.strings.selectedCount, {'count': values.length});
      content = values.isEmpty
          ? placeholder
          : Wrap(
              spacing: Sp.x1,
              runSpacing: Sp.x1,
              children: [
                for (final v in shown) SelectChip(label: _labelOf(v), onRemove: _enabled ? () => _remove(v) : null),
                if (hidden > 0)
                  SelectChip(
                    label: '+$hidden',
                    semanticsLabel: thFormat(th.strings.selectedCount, {'count': values.length}),
                  ),
              ],
            );
    }

    final showClear = w.clearable && _enabled && values.isNotEmpty;
    // Not a Pressable: that would hide the chips' × buttons from screen
    // readers. The field is one button node with the chips inside it.
    final open = _enabled ? () => menuOpen ? _close() : _open() : null;
    final trigger = Semantics(
      container: true,
      explicitChildNodes: true,
      button: true,
      enabled: _enabled,
      label: w.label,
      value: semanticValue,
      hint: w.error,
      expanded: menuOpen,
      onTap: open,
      child: FocusableActionDetector(
        enabled: _enabled,
        focusNode: _fieldFocus,
        mouseCursor: _enabled ? SystemMouseCursors.click : MouseCursor.defer,
        onShowFocusHighlight: (v) => setState(() => _focusShown = v),
        onShowHoverHighlight: (v) => setState(() => _hovered = v),
        actions: {
          ActivateIntent: CallbackAction<ActivateIntent>(
            onInvoke: (_) {
              open?.call();
              return null;
            },
          ),
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onTap: open,
          child: FocusRing(
            visible: _focusShown,
            radius: ThRadius.md,
            child: SelectBox(
              enabled: w.onChanged != null,
              readOnly: w.readOnly,
              error: error,
              active: menuOpen || _focusShown,
              open: menuOpen,
              hovered: _hovered,
              size: w.size,
              variant: w.variant,
              trailing: [
                if (showClear)
                  FieldIconButton(icon: ThIcons.clear, label: th.strings.clear, onPressed: () => w.onChanged?.call([])),
              ],
              child: content,
            ),
          ),
        ),
      ),
    );

    final field = Shortcuts(
      shortcuts: const {
        SingleActivator(LogicalKeyboardKey.arrowDown): ActivateIntent(),
        SingleActivator(LogicalKeyboardKey.arrowUp): ActivateIntent(),
      },
      child: menuAnchor(trigger, _popup),
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (!w.hideLabel) ExcludeSemantics(child: FieldLabel(w.label, onTap: _enabled ? _open : null)),
        field,
        FieldBelow(hint: w.hint, error: w.error),
      ],
    );
  }
}
