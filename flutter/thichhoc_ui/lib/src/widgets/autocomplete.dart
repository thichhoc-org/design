import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/field_menu.dart';
import '../strings.dart';
import '../text_match.dart';
import '../theme.dart';
import 'spinner.dart';
import 'text_field.dart';

/// One suggestion of a [ThAutocomplete].
@immutable
class ThAutocompleteOption<T> {
  const ThAutocompleteOption({required this.value, required this.label, this.description});

  final T value;

  /// The text shown, matched and put in the field when picked.
  final String label;

  /// A second line ("Quận 3").
  final String? description;

  @override
  bool operator ==(Object other) =>
      other is ThAutocompleteOption<T> &&
      other.value == value &&
      other.label == label &&
      other.description == description;

  @override
  int get hashCode => Object.hash(value, label, description);
}

/// A text field that suggests matching [options] as you type; the text
/// stays free. For a fixed choice use [ThSelect]. Spec:
/// docs/components/autocomplete.md.
///
/// Matching is accent-insensitive ([ThTextMatch]): "le loi" finds "Lê Lợi",
/// and the matched part is marked. For async options, replace [options] from
/// [onChanged] and set [loading] meanwhile. The focus stays in the field:
/// ↑ / ↓ move the highlight, Enter picks, Esc closes.
class ThAutocomplete<T> extends StatefulWidget {
  const ThAutocomplete({
    required this.label,
    required this.options,
    this.controller,
    this.focusNode,
    this.initialValue,
    this.onChanged,
    this.onSelected,
    this.filter = ThAutocomplete.defaultFilter,
    this.loading = false,
    this.emptyText,
    this.highlight = true,
    this.hideLabel = false,
    this.placeholder,
    this.hint,
    this.error,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.prefix,
    this.clearable = false,
    this.enabled = true,
    this.readOnly = false,
    this.autofocus = false,
    this.textInputAction,
    this.onSubmitted,
    super.key,
  }) : assert(controller == null || initialValue == null, 'Pass the initial text through the controller.');

  final String label;
  final List<ThAutocompleteOption<T>> options;
  final TextEditingController? controller;
  final FocusNode? focusNode;
  final String? initialValue;

  /// Every edit and every pick (with the option's label). Fetch async
  /// options here.
  final ValueChanged<String>? onChanged;

  /// Only when an option is picked.
  final ValueChanged<ThAutocompleteOption<T>>? onSelected;

  /// Which options show for the text; null shows [options] as given (the
  /// server already filtered).
  final bool Function(ThAutocompleteOption<T> option, String query)? filter;

  /// A spinner in the frame; the popup says "Đang tải" instead of "no results".
  final bool loading;

  /// Shown when nothing matches; null = `strings.noResults`, '' = close.
  final String? emptyText;

  /// Mark the matched part of each option.
  final bool highlight;
  final bool hideLabel;
  final String? placeholder;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final Widget? prefix;
  final bool clearable;
  final bool enabled;
  final bool readOnly;
  final bool autofocus;
  final TextInputAction? textInputAction;

  /// Enter with no option highlighted.
  final ValueChanged<String>? onSubmitted;

  /// The default filter: every word of the text occurs in the label,
  /// ignoring case and accents.
  static bool defaultFilter(ThAutocompleteOption<Object?> option, String query) =>
      ThTextMatch.matches(option.label, query);

  @override
  State<ThAutocomplete<T>> createState() => _ThAutocompleteState<T>();
}

class _ThAutocompleteState<T> extends State<ThAutocomplete<T>> with FieldMenuHost<ThAutocomplete<T>> {
  FocusNode? _ownFocus;
  TextEditingController? _ownController;
  int _highlighted = -1;

  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'ThAutocomplete'));
  TextEditingController get _controller =>
      widget.controller ?? (_ownController ??= TextEditingController(text: widget.initialValue));

  @override
  void initState() {
    super.initState();
    _focus.addListener(_onFocus);
  }

  @override
  void didUpdateWidget(ThAutocomplete<T> old) {
    super.didUpdateWidget(old);
    if (old.focusNode != widget.focusNode) {
      (old.focusNode ?? _ownFocus)?.removeListener(_onFocus);
      _focus.addListener(_onFocus);
    }
    // New (async) options: keep the highlight in range.
    if (_highlighted >= _matches.length) _highlighted = _matches.isEmpty ? -1 : 0;
    // Async options arrived for the text being typed: show them.
    final arrived = old.options != widget.options || old.loading != widget.loading;
    if (arrived && widget.enabled && !menuOpen && _focus.hasFocus && _controller.text.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _focus.hasFocus) _open();
      });
    }
    if (!widget.enabled && menuOpen) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) setState(closeMenu);
      });
    }
  }

  @override
  void dispose() {
    _focus.removeListener(_onFocus);
    _ownFocus?.dispose();
    _ownController?.dispose();
    super.dispose();
  }

  void _onFocus() {
    if (!_focus.hasFocus && menuOpen) setState(closeMenu);
  }

  List<ThAutocompleteOption<T>> get _matches {
    final query = _controller.text;
    final filter = widget.filter;
    if (filter == null || query.trim().isEmpty) return widget.options;
    return [
      for (final o in widget.options)
        if (filter(o, query)) o,
    ];
  }

  String? get _message {
    if (widget.loading) return context.th.strings.loading;
    final empty = widget.emptyText ?? context.th.strings.noResults;
    return empty.isEmpty ? null : empty;
  }

  bool get _hasContent => _matches.isNotEmpty || _message != null;

  void _open() {
    if (!widget.enabled || widget.readOnly) return;
    if (!_hasContent) {
      setState(closeMenu);
      return;
    }
    setState(() => openMenu(_matches.length));
  }

  void _typed(String text) {
    widget.onChanged?.call(text);
    _highlighted = -1;
    if (text.isEmpty) {
      setState(closeMenu);
    } else {
      _open();
    }
  }

  void _pick(ThAutocompleteOption<T> o) {
    _controller.value = TextEditingValue(
      text: o.label,
      selection: TextSelection.collapsed(offset: o.label.length),
    );
    setState(closeMenu);
    widget.onChanged?.call(o.label);
    widget.onSelected?.call(o);
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final matches = _matches;
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowDown:
        if (!menuOpen) {
          _open();
        } else if (matches.isNotEmpty) {
          setState(() => _highlighted = (_highlighted + 1) % matches.length);
        }
        return KeyEventResult.handled;
      case LogicalKeyboardKey.arrowUp:
        if (menuOpen && matches.isNotEmpty) {
          setState(() => _highlighted = _highlighted <= 0 ? matches.length - 1 : _highlighted - 1);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      case LogicalKeyboardKey.enter || LogicalKeyboardKey.numpadEnter:
        if (menuOpen && _highlighted >= 0 && _highlighted < matches.length) {
          _pick(matches[_highlighted]);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      case LogicalKeyboardKey.escape:
        if (menuOpen) {
          setState(closeMenu);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
    }
    return KeyEventResult.ignored;
  }

  Widget _popup(BuildContext context) {
    final matches = _matches;
    final strings = context.th.strings;
    return FieldMenu(
      label: widget.label,
      items: [for (final o in matches) FieldMenuItem(label: o.label, description: o.description)],
      highlighted: _highlighted,
      query: _controller.text,
      mark: widget.highlight && widget.filter != null,
      message: _message,
      announce: widget.loading ? null : thFormat(strings.resultCount, {'count': matches.length}),
      onPick: (i) => _pick(matches[i]),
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
      size: w.size,
      variant: w.variant,
      prefix: w.prefix,
      clearable: w.clearable,
      onClear: () => setState(closeMenu),
      enabled: w.enabled,
      readOnly: w.readOnly,
      autofocus: w.autofocus,
      autocorrect: false,
      textInputAction: w.textInputAction,
      groupId: menuGroup,
      onKeyEvent: _key,
      onChanged: _typed,
      onSubmitted: w.onSubmitted,
      trailing: [if (w.loading) const ThSpinner(size: ThSpinnerSize.sm)],
      frameWrapper: (frame) => menuAnchor(frame, _popup),
    );
  }
}
