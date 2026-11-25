import 'dart:math' as math;

import 'package:flutter/foundation.dart' show listEquals;
import 'package:flutter/semantics.dart';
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

/// One choice of a [ThSelect] or [ThMultiSelect].
@immutable
class ThSelectOption<T> {
  const ThSelectOption({required this.value, required this.label, this.enabled = true, this.group, this.description});

  final T value;
  final String label;

  /// false → shown dimmed, cannot be picked.
  final bool enabled;

  /// Options with the same group are listed together under this heading,
  /// in order of first appearance.
  final String? group;

  /// A second line in the menu.
  final String? description;

  @override
  bool operator ==(Object other) =>
      other is ThSelectOption<T> &&
      other.value == value &&
      other.label == label &&
      other.enabled == enabled &&
      other.group == group &&
      other.description == description;

  @override
  int get hashCode => Object.hash(value, label, enabled, group, description);
}

/// The default filter of a searchable select: every word of the text occurs
/// in the label, ignoring case and accents.
bool _defaultFilter(ThSelectOption<Object?> option, String query) => ThTextMatch.matches(option.label, query);

/// A labelled field that opens a menu of [options] anchored under it (above
/// when there is no room below). Looks like [ThTextField]: [label] above,
/// [hint] or [error] below. Spec: docs/components/select.md.
///
/// Keyboard: Enter / Space / arrows open it, the picked (or first) option
/// takes focus, Esc or a tap outside closes it and returns focus to the field.
/// The menu closes by itself when the field is disabled or the options change.
///
/// [searchable], [creatable] or [onSearch] turn the field into an input that
/// filters the options (accent-insensitive); the focus then stays in the
/// input: ↑ / ↓ move, Enter picks, Esc closes. Several values: [ThMultiSelect].
class ThSelect<T> extends StatefulWidget {
  const ThSelect({
    required this.label,
    required this.options,
    required this.value,
    required this.onChanged,
    this.placeholder,
    this.hint,
    this.error,
    this.hideLabel = false,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.readOnly = false,
    this.searchable = false,
    this.creatable = false,
    this.onCreate,
    this.onSearch,
    this.loading = false,
    this.filter = _defaultFilter,
    this.emptyText,
    this.clearable = false,
    this.onClear,
    this.virtualized,
    super.key,
  });

  final String label;

  /// Keep [label] for screen readers only (a [ThFormField] draws it).
  final bool hideLabel;

  final List<ThSelectOption<T>> options;

  /// The picked value; null shows [placeholder].
  final T? value;

  /// null → disabled.
  final ValueChanged<T>? onChanged;
  final String? placeholder;
  final String? hint;

  /// Replaces [hint], turns the border danger and is announced.
  final String? error;

  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;

  /// An input in the field filters the options.
  final bool searchable;

  /// Typed text that matches no label can be added ("Thêm “…”").
  final bool creatable;

  /// Turns typed text into a value; null → the text itself (T is String).
  final T Function(String label)? onCreate;

  /// Async options: called on every edit; replace [options] (they are shown
  /// as given, the server already filtered).
  final ValueChanged<String>? onSearch;

  /// A spinner in the field; the menu says "Đang tải".
  final bool loading;

  /// Which options show for the typed text; null shows them as given.
  final bool Function(ThSelectOption<T> option, String query)? filter;

  /// Shown when nothing matches; null = `strings.noResults`, '' = nothing.
  final String? emptyText;

  /// A clear button while something is picked. It calls [onClear], or
  /// `onChanged(null)` when T is nullable.
  final bool clearable;
  final VoidCallback? onClear;

  /// Render only the rows in view, one line each; null → when there are
  /// more than 100 options.
  final bool? virtualized;

  /// The default filter: every word of the text in the label, ignoring case
  /// and accents.
  static bool defaultFilter(ThSelectOption<Object?> option, String query) => _defaultFilter(option, query);

  bool get _extended => searchable || creatable || onSearch != null || options.length > _virtualThreshold;

  @override
  State<ThSelect<T>> createState() => _ThSelectState<T>();
}

/// Tallest the menu grows before it scrolls: six and a half rows, so a cut-off
/// row says "there is more".
const double _menuMaxHeight = ThSize.hit * 6.5;

/// Lists above this many options render lazily by default.
const int _virtualThreshold = 100;

/// A menu entry: a group heading, the "add" row, or an option.
sealed class _Entry<T> {
  const _Entry();
}

class _Heading<T> extends _Entry<T> {
  const _Heading(this.label);
  final String label;
}

class _Create<T> extends _Entry<T> {
  const _Create(this.label);
  final String label;
}

class _Pick<T> extends _Entry<T> {
  const _Pick(this.option);
  final ThSelectOption<T> option;
}

/// [options] grouped by [ThSelectOption.group] (in order of first
/// appearance), each named group after its heading.
List<_Entry<T>> _grouped<T>(Iterable<ThSelectOption<T>> options) {
  final groups = <String?, List<ThSelectOption<T>>>{};
  for (final o in options) {
    (groups[o.group] ??= []).add(o);
  }
  return [
    for (final MapEntry(key: group, value: list) in groups.entries) ...[
      if (group != null) _Heading<T>(group),
      for (final o in list) _Pick<T>(o),
    ],
  ];
}

class _ThSelectState<T> extends State<ThSelect<T>> {
  final _overlay = OverlayPortalController();
  final _link = LayerLink();
  final _fieldFocus = FocusNode(debugLabel: 'ThSelect');
  final _tapGroup = Object();
  final _fieldKey = GlobalKey();
  bool _closing = false;
  bool _up = false;
  double _width = 0;

  bool get _open => _overlay.isShowing;
  bool get _enabled => widget.onChanged != null && !widget.readOnly;
  bool get _virtual => widget.virtualized ?? widget.options.length > _virtualThreshold;

  @override
  void dispose() {
    _fieldFocus.dispose();
    super.dispose();
  }

  ThSelectOption<T>? get _current {
    for (final o in widget.options) {
      if (o.value == widget.value) return o;
    }
    return null;
  }

  VoidCallback? get _clearAction {
    final onClear = widget.onClear;
    if (onClear != null) return onClear;
    final onChanged = widget.onChanged;
    if (onChanged != null && null is T) return () => onChanged(null as T);
    return null;
  }

  @override
  void didUpdateWidget(ThSelect<T> old) {
    super.didUpdateWidget(old);
    // Disabled or new options while open: close so a stale option cannot be
    // picked. The overlay cannot be hidden during build — blank it now, close
    // after the frame.
    if (_open && !_closing && (!_enabled || !listEquals(old.options, widget.options))) {
      _closing = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _closing = false;
        _close(refocus: _enabled);
      });
    }
  }

  void _measure() {
    final box = _fieldKey.currentContext?.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return;
    final top = box.localToGlobal(Offset.zero).dy;
    final bottom = top + box.size.height;
    final screen = MediaQuery.sizeOf(context).height;
    final rows = _grouped(widget.options).length;
    final need = math.min(_menuMaxHeight, rows * ThSize.hit + Sp.x2) + Sp.x2;
    _up = bottom + need > screen && top - need > 0;
    _width = box.size.width;
  }

  void _show() {
    if (!_enabled || _open) return;
    _measure();
    setState(_overlay.show);
  }

  void _close({bool refocus = true}) {
    if (!_open) return;
    setState(_overlay.hide);
    if (refocus) _fieldFocus.requestFocus();
  }

  void _toggle() => _open ? _close() : _show();

  void _pick(ThSelectOption<T> o) {
    _close();
    if (o.value != widget.value) widget.onChanged?.call(o.value);
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    if (w._extended) {
      final onChanged = w.onChanged;
      final clear = _clearAction;
      return _Combo<T>(
        label: w.label,
        options: w.options,
        values: [?w.value],
        onChanged: onChanged == null
            ? null
            : (values) {
                if (values.isNotEmpty) {
                  if (values.first != w.value) onChanged(values.first);
                } else {
                  clear?.call();
                }
              },
        multiple: false,
        searchable: true,
        placeholder: w.placeholder,
        hint: w.hint,
        error: w.error,
        hideLabel: w.hideLabel,
        size: w.size,
        variant: w.variant,
        readOnly: w.readOnly,
        creatable: w.creatable,
        onCreate: w.onCreate,
        onSearch: w.onSearch,
        loading: w.loading,
        filter: w.filter,
        emptyText: w.emptyText,
        clearable: w.clearable && clear != null,
        virtualized: _virtual,
      );
    }
    final th = context.th;
    final c = th.colors;
    final text = th.text;
    final current = _current;
    final hasError = w.error != null;
    final clear = _clearAction;
    final showClear = w.clearable && clear != null && current != null && _enabled;
    final padX = w.size == ThFieldSize.lg ? Sp.x4 : Sp.x3;

    Widget trigger = Pressable(
      onPressed: _enabled ? _toggle : null,
      focusNode: _fieldFocus,
      semantics: SemanticsProperties(
        button: true,
        label: w.label,
        value: current?.label ?? w.placeholder,
        hint: w.error,
      ),
      builder: (context, s) => FocusRing(
        visible: s.focused,
        radius: ThRadius.md,
        child: SelectBox(
          size: w.size,
          variant: w.variant,
          enabled: w.onChanged != null,
          readOnly: w.readOnly,
          error: hasError,
          active: _open || s.focused,
          hovered: s.hovered,
          open: _open,
          trailing: [
            if (w.loading) const ThSpinner(size: ThSpinnerSize.sm),
            // Room for the clear button laid over the box (outside the
            // trigger's semantics, so it keeps its own name).
            if (showClear) const SizedBox(width: Sp.x6),
          ],
          child: Text(
            current?.label ?? w.placeholder ?? '',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: text.body.copyWith(color: current == null || !s.enabled ? c.inkFaint : c.ink),
          ),
        ),
      ),
    );
    if (w.size == ThFieldSize.sm) trigger = HitInflate(child: trigger);
    if (showClear) {
      trigger = Stack(
        children: [
          trigger,
          PositionedDirectional(
            end: padX + ThSize.icon + Sp.x2,
            top: 0,
            bottom: 0,
            child: Center(
              child: FieldIconButton(
                icon: ThIcons.clear,
                label: th.strings.clear,
                onPressed: () {
                  clear();
                  _fieldFocus.requestFocus();
                },
              ),
            ),
          ),
        ],
      );
    }

    final field = Shortcuts(
      shortcuts: const {
        SingleActivator(LogicalKeyboardKey.arrowDown): ActivateIntent(),
        SingleActivator(LogicalKeyboardKey.arrowUp): ActivateIntent(),
      },
      child: CallbackShortcuts(
        bindings: {const SingleActivator(LogicalKeyboardKey.escape): _close},
        child: TapRegion(
          groupId: _tapGroup,
          child: CompositedTransformTarget(
            key: _fieldKey,
            link: _link,
            child: OverlayPortal(controller: _overlay, overlayChildBuilder: _menu, child: trigger),
          ),
        ),
      ),
    );

    final below = w.error ?? w.hint;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        // The field already carries the label for screen readers.
        // A tap on the label opens the menu, like a web <label>.
        if (!w.hideLabel)
          ExcludeSemantics(
            child: GestureDetector(
              onTap: _enabled ? _show : null,
              child: Padding(
                padding: const EdgeInsets.only(bottom: Sp.x2),
                child: Text(w.label, style: text.label),
              ),
            ),
          ),
        field,
        if (below != null)
          Padding(
            padding: const EdgeInsets.only(top: Sp.x1 + Sp.x1 / 2),
            child: Semantics(
              liveRegion: hasError,
              child: Text(below, style: text.small.copyWith(color: hasError ? c.danger : c.inkFaint)),
            ),
          ),
      ],
    );
  }

  Widget _menu(BuildContext context) {
    if (_closing) return const SizedBox.shrink();
    final th = context.th;
    final c = th.colors;
    final entries = _grouped(widget.options);
    final enabled = widget.options.where((o) => o.enabled);
    final focusFirst = enabled.where((o) => o.value == widget.value).followedBy(enabled).firstOrNull;
    final virtual = _virtual;

    Widget entry(_Entry<T> e) => switch (e) {
      _Heading(:final label) => SelectHeading(label),
      _Create() => const SizedBox.shrink(),
      _Pick(:final option) => _Option(
        label: option.label,
        description: virtual ? null : option.description,
        selected: option.value == widget.value,
        autofocus: identical(option, focusFirst),
        singleLine: virtual,
        onTap: option.enabled ? () => _pick(option) : null,
      ),
    };

    final Widget list;
    if (virtual) {
      final at = entries.indexWhere((e) => e is _Pick<T> && identical(e.option, focusFirst));
      list = ListView.builder(
        controller: ScrollController(initialScrollOffset: math.max(0, at - 2) * ThSize.hit),
        padding: EdgeInsets.zero,
        itemExtent: ThSize.hit,
        itemCount: entries.length,
        itemBuilder: (context, i) => entry(entries[i]),
      );
    } else {
      list = SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [for (final e in entries) entry(e)],
        ),
      );
    }
    return CompositedTransformFollower(
      link: _link,
      showWhenUnlinked: false,
      targetAnchor: _up ? Alignment.topLeft : Alignment.bottomLeft,
      followerAnchor: _up ? Alignment.bottomLeft : Alignment.topLeft,
      offset: Offset(0, _up ? -Sp.x1 : Sp.x1),
      child: Align(
        alignment: _up ? Alignment.bottomLeft : Alignment.topLeft,
        child: TapRegion(
          groupId: _tapGroup,
          onTapOutside: (_) => _close(refocus: false),
          child: CallbackShortcuts(
            bindings: {const SingleActivator(LogicalKeyboardKey.escape): _close},
            child: FocusScope(
              child: Container(
                width: _width,
                constraints: const BoxConstraints(maxHeight: _menuMaxHeight),
                padding: const EdgeInsets.all(Sp.x1),
                decoration: BoxDecoration(
                  color: c.paperCard,
                  borderRadius: BorderRadius.circular(ThRadius.md),
                  border: Border.all(color: c.rule, width: Th.border),
                  boxShadow: thShadow(2, dark: th.isDark),
                ),
                child: Semantics(explicitChildNodes: true, label: widget.label, child: list),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Option extends StatelessWidget {
  const _Option({
    required this.label,
    required this.selected,
    required this.autofocus,
    required this.onTap,
    this.description,
    this.singleLine = false,
  });

  final String label;
  final String? description;
  final bool selected;
  final bool autofocus;
  final bool singleLine;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final text = Text(
      label,
      maxLines: singleLine ? 1 : 2,
      overflow: TextOverflow.ellipsis,
      style: th.text.body.copyWith(
        fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
        color: selected ? c.accent : c.ink,
      ),
    );
    final description = this.description;
    return Pressable(
      onPressed: onTap,
      autofocus: autofocus && onTap != null,
      semantics: SemanticsProperties(button: true, selected: selected, label: label, hint: description),
      builder: (context, s) => Opacity(
        opacity: s.enabled ? 1 : Th.disabledOpacity,
        child: Container(
          constraints: const BoxConstraints(minHeight: ThSize.hit),
          padding: EdgeInsets.symmetric(horizontal: Sp.x3, vertical: singleLine ? 0 : Sp.x2),
          decoration: BoxDecoration(
            color: s.enabled && (s.hovered || s.focused || s.pressed) ? c.paperShade : null,
            borderRadius: BorderRadius.circular(ThRadius.sm),
          ),
          child: Row(
            spacing: Sp.x2,
            children: [
              Expanded(
                child: description == null
                    ? text
                    : Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          text,
                          Text(
                            description,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: th.text.small.copyWith(color: c.inkFaint),
                          ),
                        ],
                      ),
              ),
              Opacity(
                opacity: selected ? 1 : 0,
                child: Icon(ThIcons.check, size: ThSize.icon, color: c.accent),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// A labelled field that picks several [options]: the picked ones show as
/// chips (each with a ×), the menu stays open while toggling. With
/// [creatable], typed text becomes a value — tags mode. React: `Select
/// multiple`. Spec: docs/components/select.md.
class ThMultiSelect<T> extends StatelessWidget {
  const ThMultiSelect({
    required this.label,
    required this.options,
    required this.values,
    required this.onChanged,
    this.maxTags,
    this.placeholder,
    this.hint,
    this.error,
    this.hideLabel = false,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.readOnly = false,
    this.searchable = false,
    this.creatable = false,
    this.onCreate,
    this.onSearch,
    this.loading = false,
    this.filter = _defaultFilter,
    this.emptyText,
    this.clearable = false,
    this.virtualized,
    super.key,
  });

  final String label;
  final List<ThSelectOption<T>> options;

  /// The picked values, in the order they were picked.
  final List<T> values;

  /// null → disabled.
  final ValueChanged<List<T>>? onChanged;

  /// Chips beyond this many collapse into "+n".
  final int? maxTags;
  final String? placeholder;
  final String? hint;
  final String? error;
  final bool hideLabel;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;

  /// An input among the chips filters the options (on with [creatable] or
  /// [onSearch]).
  final bool searchable;

  /// Typed text that matches no label can be added: tags mode.
  final bool creatable;

  /// Turns typed text into a value; null → the text itself (T is String).
  final T Function(String label)? onCreate;
  final ValueChanged<String>? onSearch;
  final bool loading;
  final bool Function(ThSelectOption<T> option, String query)? filter;
  final String? emptyText;
  final bool clearable;
  final bool? virtualized;

  @override
  Widget build(BuildContext context) => _Combo<T>(
    label: label,
    options: options,
    values: values,
    onChanged: onChanged,
    multiple: true,
    searchable: searchable || creatable || onSearch != null,
    maxTags: maxTags,
    placeholder: placeholder,
    hint: hint,
    error: error,
    hideLabel: hideLabel,
    size: size,
    variant: variant,
    readOnly: readOnly,
    creatable: creatable,
    onCreate: onCreate,
    onSearch: onSearch,
    loading: loading,
    filter: filter,
    emptyText: emptyText,
    clearable: clearable,
    virtualized: virtualized ?? options.length > _virtualThreshold,
  );
}

/// The searchable / multiple select: chips, an optional input, and a menu
/// whose rows never take the focus.
class _Combo<T> extends StatefulWidget {
  const _Combo({
    required this.label,
    required this.options,
    required this.values,
    required this.onChanged,
    required this.multiple,
    required this.searchable,
    required this.virtualized,
    this.maxTags,
    this.placeholder,
    this.hint,
    this.error,
    this.hideLabel = false,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.readOnly = false,
    this.creatable = false,
    this.onCreate,
    this.onSearch,
    this.loading = false,
    this.filter,
    this.emptyText,
    this.clearable = false,
  });

  final String label;
  final List<ThSelectOption<T>> options;
  final List<T> values;
  final ValueChanged<List<T>>? onChanged;
  final bool multiple;
  final bool searchable;
  final bool virtualized;
  final int? maxTags;
  final String? placeholder;
  final String? hint;
  final String? error;
  final bool hideLabel;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final bool readOnly;
  final bool creatable;
  final T Function(String label)? onCreate;
  final ValueChanged<String>? onSearch;
  final bool loading;
  final bool Function(ThSelectOption<T> option, String query)? filter;
  final String? emptyText;
  final bool clearable;

  @override
  State<_Combo<T>> createState() => _ComboState<T>();
}

class _ComboState<T> extends State<_Combo<T>> with FieldMenuHost<_Combo<T>> {
  final _focus = FocusNode(debugLabel: 'ThSelect');
  final _controller = TextEditingController();
  final _scroll = ScrollController();
  final _highlightKey = GlobalKey();
  final _created = <T, String>{};
  int _highlighted = -1;

  /// Single: the text is a query being typed, not the picked label.
  bool _editing = false;
  bool _focusVisible = false;
  bool _hovered = false;

  bool get _enabled => widget.onChanged != null && !widget.readOnly;
  String get _query => widget.searchable && (widget.multiple || _editing) ? _controller.text : '';

  @override
  void initState() {
    super.initState();
    _focus.addListener(_onFocus);
    _syncText();
  }

  @override
  void didUpdateWidget(_Combo<T> old) {
    super.didUpdateWidget(old);
    _syncText();
    final picks = _picks;
    if (_highlighted >= picks.length) _highlighted = picks.isEmpty ? -1 : 0;
    final arrived = old.options != widget.options || old.loading != widget.loading;
    if (arrived && _enabled && !menuOpen && _focus.hasFocus && _query.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _focus.hasFocus) _open();
      });
    }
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
    _scroll.dispose();
    super.dispose();
  }

  String _labelOf(T value) {
    for (final o in widget.options) {
      if (o.value == value) return o.label;
    }
    return _created[value] ?? '$value';
  }

  void _syncText() {
    if (widget.multiple || !widget.searchable || _editing) return;
    final label = widget.values.isEmpty ? '' : _labelOf(widget.values.first);
    if (_controller.text != label) _controller.text = label;
  }

  void _onFocus() {
    if (_focus.hasFocus) {
      // From the keyboard, the picked label is selected so typing replaces it
      // On touch, where a selection brings up handles, the field empties
      // instead and shows the picked label as its placeholder.
      if (!widget.multiple && widget.searchable) {
        if (FocusManager.instance.highlightMode == FocusHighlightMode.traditional) {
          _controller.selection = TextSelection(baseOffset: 0, extentOffset: _controller.text.length);
        } else if (widget.values.isNotEmpty) {
          _editing = true;
          _controller.clear();
        }
      }
      setState(() {});
      return;
    }
    setState(() {
      closeMenu();
      if (_editing) {
        _editing = false;
        _syncText();
      }
      if (widget.multiple && _controller.text.isNotEmpty) _controller.clear();
    });
  }

  List<ThSelectOption<T>> get _matches {
    final query = _query;
    final filter = widget.filter;
    if (query.trim().isEmpty || filter == null || widget.onSearch != null) return widget.options;
    return [
      for (final o in widget.options)
        if (filter(o, query)) o,
    ];
  }

  String? get _createLabel {
    final text = _query.trim();
    if (!widget.creatable || text.isEmpty) return null;
    final folded = ThTextMatch.fold(text);
    if (widget.options.any((o) => ThTextMatch.fold(o.label) == folded)) return null;
    if (_created.values.any((l) => ThTextMatch.fold(l) == folded)) return null;
    return text;
  }

  List<_Entry<T>> get _entries => [if (_createLabel case final label?) _Create<T>(label), ..._grouped(_matches)];

  List<_Entry<T>> get _picks => [
    for (final e in _entries)
      if (e is! _Heading<T>) e,
  ];

  bool _pickable(_Entry<T> e) => e is _Create<T> || (e is _Pick<T> && e.option.enabled);

  void _open({bool atSelection = false}) {
    if (!_enabled) return;
    final entries = _entries;
    if (atSelection) {
      final picks = _picks;
      final at = picks.indexWhere((e) => e is _Pick<T> && widget.values.contains(e.option.value));
      _highlighted = at >= 0 ? at : picks.indexWhere(_pickable);
    }
    setState(() => openMenu(math.max(entries.length, 1)));
    _reveal();
  }

  void _toggleMenu() {
    if (menuOpen) {
      setState(closeMenu);
    } else {
      _open(atSelection: true);
    }
  }

  void _typed(String text) {
    _editing = true;
    widget.onSearch?.call(text);
    final picks = _picks;
    _highlighted = text.trim().isEmpty ? -1 : picks.indexWhere(_pickable);
    _open();
  }

  void _activate(_Entry<T> e) {
    switch (e) {
      case _Create(:final label):
        final onCreate = widget.onCreate;
        final T value;
        if (onCreate != null) {
          value = onCreate(label);
        } else if (label is T) {
          value = label as T;
        } else {
          return;
        }
        _created[value] = label;
        _choose(value, label);
      case _Pick(:final option) when option.enabled:
        _choose(option.value, option.label);
      default:
    }
  }

  void _choose(T value, String label) {
    final onChanged = widget.onChanged;
    if (onChanged == null) return;
    if (widget.multiple) {
      final next = widget.values.contains(value)
          ? [
              for (final v in widget.values)
                if (v != value) v,
            ]
          : [...widget.values, value];
      if (_controller.text.isNotEmpty) {
        _controller.clear();
        widget.onSearch?.call('');
      }
      setState(() {});
      onChanged(next);
    } else {
      _editing = false;
      _controller.value = TextEditingValue(
        text: label,
        selection: TextSelection.collapsed(offset: label.length),
      );
      setState(closeMenu);
      onChanged([value]);
    }
  }

  void _remove(T value) {
    widget.onChanged?.call([
      for (final v in widget.values)
        if (v != value) v,
    ]);
  }

  void _clearAll() {
    _editing = false;
    _controller.clear();
    widget.onChanged?.call(const []);
    _focus.requestFocus();
  }

  void _move(int delta) {
    final picks = _picks;
    if (picks.isEmpty) return;
    var i = _highlighted;
    for (var n = 0; n < picks.length; n++) {
      i = i < 0 ? (delta > 0 ? 0 : picks.length - 1) : (i + delta) % picks.length;
      if (i < 0) i += picks.length;
      if (_pickable(picks[i])) break;
    }
    setState(() => _highlighted = i);
    _reveal(down: delta > 0);
  }

  /// Scrolls the highlighted row into view after the next frame.
  void _reveal({bool down = true}) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !menuOpen || _highlighted < 0) return;
      if (widget.virtualized) {
        if (!_scroll.hasClients) return;
        final picks = _picks;
        if (_highlighted >= picks.length) return;
        final at = _entries.indexOf(picks[_highlighted]);
        final top = at * ThSize.hit;
        final view = _scroll.position.viewportDimension;
        if (top < _scroll.offset) {
          _scroll.jumpTo(top);
        } else if (top + ThSize.hit > _scroll.offset + view) {
          _scroll.jumpTo(top + ThSize.hit - view);
        }
      } else if (_highlightKey.currentContext case final c?) {
        Scrollable.ensureVisible(
          c,
          alignmentPolicy: down
              ? ScrollPositionAlignmentPolicy.keepVisibleAtEnd
              : ScrollPositionAlignmentPolicy.keepVisibleAtStart,
        );
      }
    });
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final picks = _picks;
    final valid = _highlighted >= 0 && _highlighted < picks.length;
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowDown:
        menuOpen ? _move(1) : _open(atSelection: true);
        return KeyEventResult.handled;
      case LogicalKeyboardKey.arrowUp:
        menuOpen ? _move(-1) : _open(atSelection: true);
        return KeyEventResult.handled;
      case LogicalKeyboardKey.enter || LogicalKeyboardKey.numpadEnter:
        if (menuOpen && valid) {
          _activate(picks[_highlighted]);
          return KeyEventResult.handled;
        }
        if (!menuOpen && widget.searchable) {
          _open(atSelection: true);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      case LogicalKeyboardKey.space when !widget.searchable:
        if (menuOpen && valid) {
          _activate(picks[_highlighted]);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      case LogicalKeyboardKey.escape:
        if (menuOpen) {
          setState(closeMenu);
          return KeyEventResult.handled;
        }
        if (widget.searchable && _query.isNotEmpty) {
          _controller.clear();
          _editing = false;
          widget.onSearch?.call('');
          setState(_syncText);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      case LogicalKeyboardKey.backspace:
        if (widget.multiple && widget.searchable && _controller.text.isEmpty && widget.values.isNotEmpty && _enabled) {
          _remove(widget.values.last);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
    }
    return KeyEventResult.ignored;
  }

  Widget _popup(BuildContext context) {
    final th = context.th;
    final strings = th.strings;
    final entries = _entries;
    final picks = _picks;
    final query = _query;
    final mark = widget.filter != null && widget.onSearch == null ? query : '';
    final String? message;
    if (widget.loading) {
      message = strings.loading;
    } else if (picks.isEmpty) {
      final empty = widget.emptyText ?? strings.noResults;
      message = empty.isEmpty ? null : empty;
    } else {
      message = null;
    }
    final virtual = widget.virtualized;

    Widget row(_Entry<T> e) {
      final index = picks.indexOf(e);
      final highlighted = index >= 0 && index == _highlighted;
      final Widget child = switch (e) {
        _Heading(:final label) => SelectHeading(label),
        _Create(:final label) => SelectMenuRow(
          label: thFormat(strings.createOption, {'label': label}),
          leading: Icon(ThIcons.plus, size: ThSize.icon, color: th.colors.accent),
          trailing: const SizedBox.shrink(),
          highlighted: highlighted,
          singleLine: virtual,
          onTap: () => _activate(e),
          onHover: () => setState(() => _highlighted = index),
        ),
        _Pick(:final option) => SelectMenuRow(
          label: option.label,
          query: mark,
          description: option.description,
          selected: widget.values.contains(option.value),
          highlighted: highlighted,
          enabled: option.enabled,
          singleLine: virtual,
          onTap: () => _activate(e),
          onHover: () => setState(() => _highlighted = index),
        ),
      };
      return highlighted && !virtual ? KeyedSubtree(key: _highlightKey, child: child) : child;
    }

    final Widget list = virtual
        ? ListView.builder(
            controller: _scroll,
            padding: EdgeInsets.zero,
            itemExtent: ThSize.hit,
            itemCount: entries.length,
            itemBuilder: (context, i) => row(entries[i]),
          )
        : SingleChildScrollView(
            controller: _scroll,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [for (final e in entries) row(e)],
            ),
          );
    final matched = picks.whereType<_Pick<T>>().length;
    return SelectMenuSurface(
      label: widget.label,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (query.isNotEmpty && !widget.loading)
            Semantics(
              liveRegion: true,
              label: thFormat(strings.resultCount, {'count': matched}),
              child: const SizedBox.shrink(),
            ),
          if (message != null) SelectMessage(message),
          if (entries.isNotEmpty) Flexible(child: list),
        ],
      ),
    );
  }

  List<Widget> _chips(ThThemeData th) {
    final values = widget.values;
    final max = widget.maxTags;
    final shown = max == null ? values : values.take(max).toList();
    return [
      for (final v in shown)
        SelectChip(
          label: _labelOf(v),
          onRemove: _enabled ? () => _remove(v) : null,
          onShade: widget.variant == ThFieldVariant.filled,
        ),
      if (shown.length < values.length)
        SelectChip(
          onShade: widget.variant == ThFieldVariant.filled,
          label: '+${values.length - shown.length}',
          semanticsLabel: thFormat(th.strings.selectedCount, {'count': values.length}),
        ),
    ];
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
    final trailing = <Widget>[
      if (w.loading) const ThSpinner(size: ThSpinnerSize.sm),
      if (w.clearable && w.values.isNotEmpty && _enabled)
        FieldIconButton(icon: ThIcons.clear, label: th.strings.clear, onPressed: _clearAll),
    ];

    final Widget frame;
    if (w.searchable) {
      final input = Focus(
        canRequestFocus: false,
        skipTraversal: true,
        onKeyEvent: _key,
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
              if (!menuOpen) _open(atSelection: true);
            },
            style: text.body.copyWith(color: enabled ? c.ink : c.inkFaint),
            cursorColor: c.accent,
            decoration: m.InputDecoration.collapsed(
              hintText: !w.multiple && _editing && w.values.isNotEmpty
                  ? _labelOf(w.values.first)
                  : (w.values.isEmpty || !w.multiple ? w.placeholder : null),
              hintStyle: text.body.copyWith(color: c.inkFaint),
            ),
          ),
        ),
      );
      final content = w.multiple
          ? LayoutBuilder(
              builder: (context, box) => Wrap(
                spacing: Sp.x1,
                runSpacing: Sp.x1,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  ..._chips(th),
                  if (w.values.isEmpty)
                    SizedBox(width: box.maxWidth, child: input)
                  else
                    ConstrainedBox(
                      constraints: BoxConstraints(minWidth: math.min(Sp.x8 * 2, box.maxWidth), maxWidth: box.maxWidth),
                      child: IntrinsicWidth(child: input),
                    ),
                ],
              ),
            )
          : input;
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
                  if (!menuOpen) _open(atSelection: true);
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
              child: content,
            ),
          ),
        ),
      );
    } else {
      final labels = [for (final v in w.values) _labelOf(v)];
      frame = Focus(
        canRequestFocus: false,
        skipTraversal: true,
        onKeyEvent: _key,
        child: FocusableActionDetector(
          focusNode: _focus,
          enabled: _enabled,
          mouseCursor: _enabled ? SystemMouseCursors.click : MouseCursor.defer,
          onShowFocusHighlight: (v) => setState(() => _focusVisible = v),
          onShowHoverHighlight: (v) => setState(() => _hovered = v),
          actions: {
            ActivateIntent: CallbackAction<ActivateIntent>(
              onInvoke: (_) {
                _toggleMenu();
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
                    _toggleMenu();
                  }
                : null,
            child: Semantics(
              button: true,
              enabled: _enabled,
              label: w.label,
              value: labels.isEmpty ? w.placeholder : labels.join(', '),
              hint: w.error,
              onTap: _enabled ? _toggleMenu : null,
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
                  child: w.values.isEmpty
                      ? ExcludeSemantics(
                          child: Text(
                            w.placeholder ?? '',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: text.body.copyWith(color: c.inkFaint),
                          ),
                        )
                      : Wrap(
                          spacing: Sp.x1,
                          runSpacing: Sp.x1,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: _chips(th),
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
                      if (!menuOpen) _open(atSelection: true);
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
