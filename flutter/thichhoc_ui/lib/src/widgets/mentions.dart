import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/field_menu.dart';
import '../text_match.dart';
import '../theme.dart';

/// One suggestion of a [ThMentions] source.
@immutable
class ThMentionOption {
  const ThMentionOption({required this.value, required this.label, this.description});

  /// Written after the trigger when picked ("lan.anh" → "@lan.anh").
  final String value;

  /// Shown and matched ("Lan Anh").
  final String label;

  /// A second line ("Lớp 7A").
  final String? description;

  @override
  bool operator ==(Object other) =>
      other is ThMentionOption && other.value == value && other.label == label && other.description == description;

  @override
  int get hashCode => Object.hash(value, label, description);
}

/// A multiline text field where a trigger character (`@` people, `#`
/// topics…) suggests options from [sources]. Spec: docs/components/mentions.md.
///
/// A trigger starts a query only at the start of the text or after a space,
/// and the query ends at a space — "lan@thichhoc.com" never opens the popup.
/// Picking an option replaces the trigger and query with trigger + `value`
/// and a space. ↑ / ↓ move, Enter or Tab insert, Esc closes and keeps the
/// typed text.
class ThMentions extends StatefulWidget {
  const ThMentions({
    required this.label,
    required this.sources,
    this.controller,
    this.focusNode,
    this.initialValue,
    this.onChanged,
    this.onSearch,
    this.onMention,
    this.loading = false,
    this.filter = ThMentions.defaultFilter,
    this.emptyText,
    this.hideLabel = false,
    this.placeholder,
    this.hint,
    this.error,
    this.rows = 3,
    this.maxRows,
    this.maxLength,
    this.counter = false,
    this.enabled = true,
    this.readOnly = false,
    this.autofocus = false,
    super.key,
  }) : assert(controller == null || initialValue == null, 'Pass the initial text through the controller.');

  final String label;

  /// One list per trigger character: `{'@': people, '#': topics}`.
  final Map<String, List<ThMentionOption>> sources;
  final TextEditingController? controller;
  final FocusNode? focusNode;
  final String? initialValue;
  final ValueChanged<String>? onChanged;

  /// The query after [trigger] changed; replace `sources[trigger]` for async
  /// lists.
  final void Function(String trigger, String query)? onSearch;

  /// After an option was inserted.
  final void Function(String trigger, ThMentionOption option)? onMention;

  /// The popup says "Đang tải".
  final bool loading;

  /// Which options show for the query; null shows the source as given.
  final bool Function(ThMentionOption option, String query)? filter;

  /// Shown when nothing matches; null = `strings.noResults`, '' = close.
  final String? emptyText;
  final bool hideLabel;
  final String? placeholder;
  final String? hint;
  final String? error;
  final int rows;
  final int? maxRows;
  final int? maxLength;
  final bool counter;
  final bool enabled;
  final bool readOnly;
  final bool autofocus;

  /// Accent-insensitive match on the label or the value.
  static bool defaultFilter(ThMentionOption option, String query) =>
      ThTextMatch.matches(option.label, query) || ThTextMatch.matches(option.value, query);

  @override
  State<ThMentions> createState() => _ThMentionsState();
}

/// An open query: [trigger] at [start], [query] up to the caret.
typedef _Query = ({String trigger, int start, String query});

class _ThMentionsState extends State<ThMentions> with FieldMenuHost<ThMentions> {
  FocusNode? _ownFocus;
  TextEditingController? _ownController;
  _Query? _open;
  int? _dismissedAt;
  int _highlighted = 0;

  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'ThMentions'));
  TextEditingController get _controller =>
      widget.controller ?? (_ownController ??= TextEditingController(text: widget.initialValue));

  @override
  void initState() {
    super.initState();
    _controller.addListener(_track);
    _focus.addListener(_track);
  }

  @override
  void didUpdateWidget(ThMentions old) {
    super.didUpdateWidget(old);
    if (old.controller != widget.controller) {
      (old.controller ?? _ownController)?.removeListener(_track);
      _controller.addListener(_track);
    }
    if (old.focusNode != widget.focusNode) {
      (old.focusNode ?? _ownFocus)?.removeListener(_track);
      _focus.addListener(_track);
    }
    if (_highlighted >= _matches.length) _highlighted = 0;
  }

  @override
  void dispose() {
    _controller.removeListener(_track);
    _focus.removeListener(_track);
    _ownFocus?.dispose();
    _ownController?.dispose();
    super.dispose();
  }

  static bool _space(String ch) => ch.trim().isEmpty;

  _Query? _find() {
    final v = _controller.value;
    final caret = v.selection.baseOffset;
    if (!v.selection.isCollapsed || caret < 0 || caret > v.text.length) return null;
    var i = caret;
    while (i > 0 && !_space(v.text[i - 1])) {
      i--;
    }
    if (i == caret) return null;
    final trigger = v.text[i];
    if (!widget.sources.containsKey(trigger)) return null;
    return (trigger: trigger, start: i, query: v.text.substring(i + 1, caret));
  }

  void _track() {
    if (!mounted) return;
    final found = widget.enabled && !widget.readOnly && _focus.hasFocus ? _find() : null;
    if (found == null) _dismissedAt = null;
    final q = found != null && found.start != _dismissedAt ? found : null;
    final changed = q?.trigger != _open?.trigger || q?.query != _open?.query;
    if (!changed && (q == null) == !menuOpen) return;
    _open = q;
    if (changed) _highlighted = 0;
    if (q != null && changed) widget.onSearch?.call(q.trigger, q.query);
    setState(() {
      if (q != null && (_matches.isNotEmpty || _message != null)) {
        openMenu(_matches.length);
      } else {
        closeMenu();
      }
    });
  }

  List<ThMentionOption> get _matches {
    final q = _open;
    if (q == null) return const [];
    final source = widget.sources[q.trigger] ?? const [];
    final filter = widget.filter;
    if (filter == null || q.query.isEmpty) return source;
    return [
      for (final o in source)
        if (filter(o, q.query)) o,
    ];
  }

  String? get _message {
    if (widget.loading) return context.th.strings.loading;
    final empty = widget.emptyText ?? context.th.strings.noResults;
    return empty.isEmpty ? null : empty;
  }

  void _insert(ThMentionOption o) {
    final q = _open;
    if (q == null) return;
    final v = _controller.value;
    final caret = v.selection.baseOffset;
    final inserted = '${q.trigger}${o.value} ';
    final text = v.text.replaceRange(q.start, caret, inserted);
    _open = null;
    setState(closeMenu);
    _controller.value = TextEditingValue(
      text: text,
      selection: TextSelection.collapsed(offset: q.start + inserted.length),
    );
    widget.onChanged?.call(text);
    widget.onMention?.call(q.trigger, o);
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (!menuOpen || (event is! KeyDownEvent && event is! KeyRepeatEvent)) return KeyEventResult.ignored;
    final matches = _matches;
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowDown:
        if (matches.isNotEmpty) setState(() => _highlighted = (_highlighted + 1) % matches.length);
        return KeyEventResult.handled;
      case LogicalKeyboardKey.arrowUp:
        if (matches.isNotEmpty) {
          setState(() => _highlighted = _highlighted <= 0 ? matches.length - 1 : _highlighted - 1);
        }
        return KeyEventResult.handled;
      case LogicalKeyboardKey.enter || LogicalKeyboardKey.numpadEnter || LogicalKeyboardKey.tab:
        if (_highlighted < matches.length) {
          _insert(matches[_highlighted]);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      case LogicalKeyboardKey.escape:
        _dismissedAt = _open?.start;
        _open = null;
        setState(closeMenu);
        return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  Widget _popup(BuildContext context) {
    final matches = _matches;
    return FieldMenu(
      label: widget.label,
      items: [for (final o in matches) FieldMenuItem(label: o.label, description: o.description)],
      highlighted: _highlighted,
      query: _open?.query ?? '',
      mark: widget.filter != null,
      message: _message,
      onPick: (i) => _insert(matches[i]),
      onHighlight: (i) => setState(() => _highlighted = i),
    );
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    return FieldCore(
      label: w.label,
      controller: _controller,
      focusNode: _focus,
      hideLabel: w.hideLabel,
      placeholder: w.placeholder,
      hint: w.hint,
      error: w.error,
      multiline: true,
      rows: w.rows,
      maxRows: w.maxRows,
      maxLength: w.maxLength,
      counter: w.counter,
      enabled: w.enabled,
      readOnly: w.readOnly,
      autofocus: w.autofocus,
      groupId: menuGroup,
      onKeyEvent: _key,
      onChanged: w.onChanged,
      frameWrapper: (frame) => menuAnchor(frame, _popup),
    );
  }
}
