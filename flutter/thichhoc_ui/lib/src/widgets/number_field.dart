import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../icons.dart';
import '../number_format.dart';
import '../strings.dart';
import '../theme.dart';
import 'text_field.dart';

/// A number input with − / + steppers, bounds and the locale's number
/// formatting (`vi`: `1.000.000`, `2,5`; [currency] adds `đ`). Spec:
/// docs/components/number-field.md.
///
/// [onChanged] fires on every valid edit and every step; typed values are
/// clamped to [min] / [max] and reformatted when the field loses focus.
/// Keyboard: ↑ / ↓ step by [step], Page Up / Page Down by [largeStep].
class ThNumberField extends StatefulWidget {
  const ThNumberField({
    required this.label,
    required this.value,
    required this.onChanged,
    this.min,
    this.max,
    this.step = 1,
    this.largeStep,
    this.decimals = 0,
    this.currency = false,
    this.stepper = true,
    this.incrementLabel,
    this.decrementLabel,
    this.hideLabel = false,
    this.placeholder,
    this.hint,
    this.error,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.prefix,
    this.suffix,
    this.enabled = true,
    this.readOnly = false,
    this.autofocus = false,
    this.focusNode,
    this.textInputAction,
    this.onSubmitted,
    super.key,
  }) : assert(step > 0);

  final String label;

  /// null = empty.
  final num? value;

  /// The new value, or null when the field was emptied.
  final ValueChanged<num?>? onChanged;
  final num? min;
  final num? max;
  final num step;

  /// Page Up / Page Down; null = [step] × 10.
  final num? largeStep;

  /// Most fraction digits shown and kept (0 when [currency]).
  final int decimals;

  /// Vietnamese đồng: suffix `đ`, no fraction digits.
  final bool currency;

  /// Show the − / + buttons.
  final bool stepper;

  /// The + button's name; null = `strings.increment`.
  final String? incrementLabel;

  /// The − button's name; null = `strings.decrement`.
  final String? decrementLabel;
  final bool hideLabel;
  final String? placeholder;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final Widget? prefix;

  /// After the number; [currency] puts `đ` here.
  final Widget? suffix;
  final bool enabled;
  final bool readOnly;
  final bool autofocus;
  final FocusNode? focusNode;
  final TextInputAction? textInputAction;

  /// Enter, with the committed value.
  final ValueChanged<num?>? onSubmitted;

  @override
  State<ThNumberField> createState() => _ThNumberFieldState();
}

class _ThNumberFieldState extends State<ThNumberField> {
  final _controller = TextEditingController();
  FocusNode? _ownFocus;
  ThLocale? _locale;

  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'ThNumberField'));
  int get _decimals => widget.currency ? 0 : widget.decimals;
  bool get _editable => widget.enabled && !widget.readOnly && widget.onChanged != null;

  @override
  void initState() {
    super.initState();
    _focus.addListener(_onFocus);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final locale = context.th.locale;
    if (locale != _locale) {
      _locale = locale;
      _show(widget.value);
    }
  }

  @override
  void didUpdateWidget(ThNumberField old) {
    super.didUpdateWidget(old);
    if (old.focusNode != widget.focusNode) {
      (old.focusNode ?? _ownFocus)?.removeListener(_onFocus);
      _focus.addListener(_onFocus);
    }
    // An outside change (not the echo of what is being typed) replaces the text.
    if (widget.value != _parse(_controller.text) || (!_focus.hasFocus && old.value != widget.value)) {
      _show(widget.value);
    }
  }

  @override
  void dispose() {
    _focus.removeListener(_onFocus);
    _ownFocus?.dispose();
    _controller.dispose();
    super.dispose();
  }

  String _format(num v) => ThNumberFormat.format(v, decimals: _decimals, locale: _locale ?? ThLocale.vi);
  num? _parse(String text) => ThNumberFormat.parse(text, locale: _locale ?? ThLocale.vi);

  void _show(num? v) {
    final text = v == null ? '' : _format(v);
    if (_controller.text != text) {
      _controller.value = TextEditingValue(
        text: text,
        selection: TextSelection.collapsed(offset: text.length),
      );
    }
  }

  num _clamp(num v) {
    var r = v;
    if (widget.min case final lo?) r = math.max(r, lo);
    if (widget.max case final hi?) r = math.min(r, hi);
    return r;
  }

  num _round(num v) {
    final f = math.pow(10, _decimals);
    final r = (v * f).round() / f;
    return _decimals == 0 ? r.round() : r;
  }

  /// Clamped, rounded value of the current text, or null when empty / invalid.
  num? _committed() {
    final v = _parse(_controller.text);
    return v == null ? null : _round(_clamp(v));
  }

  void _onFocus() {
    if (_focus.hasFocus) return;
    _commit();
  }

  void _commit() {
    final v = _committed();
    _show(v);
    if (v != widget.value) widget.onChanged?.call(v);
  }

  void _typed(String text) {
    final v = _parse(text);
    if (text.trim().isEmpty) {
      widget.onChanged?.call(null);
    } else if (v != null && v != widget.value) {
      widget.onChanged?.call(v);
    }
  }

  num? _stepped(num by) {
    final base = _committed() ?? widget.value ?? widget.min ?? 0;
    final next = _round(_clamp(base + by));
    return next;
  }

  void _step(num by) {
    if (!_editable) return;
    final next = _stepped(by);
    if (next == null) return;
    _show(next);
    if (next != widget.value) widget.onChanged?.call(next);
  }

  bool get _canUp => widget.max == null || (_committed() ?? widget.value ?? widget.min ?? 0) < widget.max!;
  bool get _canDown => widget.min == null || (_committed() ?? widget.value ?? widget.max ?? 0) > widget.min!;

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final large = widget.largeStep ?? widget.step * 10;
    final by = switch (event.logicalKey) {
      LogicalKeyboardKey.arrowUp => widget.step,
      LogicalKeyboardKey.arrowDown => -widget.step,
      LogicalKeyboardKey.pageUp => large,
      LogicalKeyboardKey.pageDown => -large,
      _ => null,
    };
    if (by == null || !_editable) return KeyEventResult.ignored;
    _step(by);
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final th = context.th;
    final strings = th.strings;
    final editable = _editable;
    final up = editable && _canUp ? _stepped(w.step) : null;
    final down = editable && _canDown ? _stepped(-w.step) : null;
    final suffix = w.suffix ?? (w.currency ? const Text('đ') : null);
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
      suffix: suffix,
      enabled: w.enabled,
      readOnly: w.readOnly || w.onChanged == null,
      autofocus: w.autofocus,
      keyboardType: TextInputType.numberWithOptions(decimal: _decimals > 0, signed: (w.min ?? -1) < 0),
      autocorrect: false,
      enableSuggestions: false,
      textInputAction: w.textInputAction,
      inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9.,\-\s]'))],
      onChanged: _typed,
      onSubmitted: (_) {
        _commit();
        w.onSubmitted?.call(_committed());
      },
      onKeyEvent: _key,
      semanticsHint: w.currency ? strings.currencyUnit : null,
      onIncrease: up == null ? null : () => _step(w.step),
      onDecrease: down == null ? null : () => _step(-w.step),
      increasedValue: up == null ? null : _format(up),
      decreasedValue: down == null ? null : _format(down),
      start: [
        if (w.stepper)
          FieldIconButton(
            icon: ThIcons.minus,
            label: w.decrementLabel ?? strings.decrement,
            focusable: false,
            onPressed: down == null ? null : () => _step(-w.step),
          ),
      ],
      end: [
        if (w.stepper)
          FieldIconButton(
            icon: ThIcons.plus,
            label: w.incrementLabel ?? strings.increment,
            focusable: false,
            onPressed: up == null ? null : () => _step(w.step),
          ),
      ],
    );
  }
}
