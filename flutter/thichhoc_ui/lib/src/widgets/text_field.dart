import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/field.dart';

/// Height of a field (text field and the fields built on it): sm
/// `controlSm`, md `controlMd`, lg `controlLg`, following density. The text
/// stays `body`; sm keeps a 44 hit area. React `FieldSize`.
enum ThFieldSize {
  /// 36 drawn (32 compact), 44 hit area.
  sm,

  /// 44 (36 compact). The default.
  md,

  /// 52 (44 compact).
  lg,
}

/// How a field's frame is drawn. React `FieldVariant`.
enum ThFieldVariant {
  /// `paperCard` with a `ruleStrong` border: forms. The default.
  outlined,

  /// `paperShade`, border invisible until hover.
  filled,

  /// Transparent, border invisible: inline editing, toolbars.
  borderless,
}

/// What a [ThTextField] holds: picks the keyboard, autocorrect and masking.
enum ThTextFieldType {
  /// Free text.
  text,

  /// An e-mail address: e-mail keyboard, no autocorrect.
  email,

  /// Masked input, no autocorrect, no suggestions.
  password,

  /// Digits (and a decimal separator).
  number,

  /// A phone number.
  tel,
}

/// A labelled text input. Spec: docs/components/text-field.md.
///
/// Anatomy: [label] above (or only read, with [hideLabel]), the frame —
/// optional [addonBefore] / [addonAfter] joined outside it, [prefix] /
/// [suffix] and the [clearable] button inside — and below it either [hint]
/// or, replacing it, in danger and announced, [error]; [counter] at the end.
/// Border `ruleStrong` ([variant] outlined); focus — any focus, tap
/// included, as on the web — turns it `accent` and draws the focus ring,
/// error turns it `danger`. Disabled fields sit on `paperShade` with faint
/// text; [readOnly] ones on `paperShade` with ink text. Every parameter
/// added after v0.1 defaults to the v0.1 look.
class ThTextField extends StatefulWidget {
  const ThTextField({
    required this.label,
    this.controller,
    this.focusNode,
    this.initialValue,
    this.placeholder,
    this.hint,
    this.error,
    this.prefix,
    this.suffix,
    this.multiline = false,
    this.rows = 3,
    this.type = ThTextFieldType.text,
    this.enabled = true,
    this.readOnly = false,
    this.autofocus = false,
    this.maxLength,
    this.textInputAction,
    this.autofillHints,
    this.onChanged,
    this.onSubmitted,
    this.hideLabel = false,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.addonBefore,
    this.addonAfter,
    this.clearable = false,
    this.onClear,
    this.clearLabel,
    this.counter = false,
    this.autosize = false,
    this.maxRows,
    super.key,
  }) : assert(controller == null || initialValue == null, 'Pass the initial text through the controller.');

  final String label;
  final TextEditingController? controller;
  final FocusNode? focusNode;

  /// Starting text when there is no [controller].
  final String? initialValue;

  /// Greyed example inside the empty field.
  final String? placeholder;

  /// Helper text under the field.
  final String? hint;

  /// Replaces [hint], turns the border danger and is announced.
  final String? error;

  /// Widget before the text, inside the frame (icon, "+84"…).
  final Widget? prefix;

  /// Widget after the text, inside the frame (unit, icon button…).
  final Widget? suffix;

  /// Several lines; grows with the text from [rows] lines (up to [maxRows]).
  final bool multiline;

  /// Starting height of a [multiline] field, in lines.
  final int rows;
  final ThTextFieldType type;
  final bool enabled;
  final bool readOnly;
  final bool autofocus;

  /// Cuts input at this many characters. With [counter], shown as `12/100`
  /// and read as the field's limit.
  final int? maxLength;
  final TextInputAction? textInputAction;
  final Iterable<String>? autofillHints;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;

  /// Keep [label] as the accessible name only, not drawn.
  final bool hideLabel;

  /// Height: sm `controlSm`, md `controlMd`, lg `controlLg`.
  final ThFieldSize size;

  /// outlined (forms), filled, borderless.
  final ThFieldVariant variant;

  /// A shaded box joined to the frame's start ("https://").
  final Widget? addonBefore;

  /// A shaded box joined to the frame's end (".thichhoc.com").
  final Widget? addonAfter;

  /// A clear button while there is text (not disabled or read-only).
  final bool clearable;

  /// After the clear button emptied the field ([onChanged] gets '' first).
  final VoidCallback? onClear;

  /// The clear button's name; null = the theme's `strings.clear`.
  final String? clearLabel;

  /// Character count under the field, end-aligned.
  final bool counter;

  /// Grow with the text from [rows] to [maxRows] lines. A Flutter field has
  /// no resize handle, so a [multiline] field grows either way; kept for
  /// parity with the web, where it removes the handle.
  final bool autosize;

  /// Most lines a [multiline] field grows to before it scrolls.
  final int? maxRows;

  @override
  State<ThTextField> createState() => _ThTextFieldState();
}

class _ThTextFieldState extends State<ThTextField> {
  FocusNode? _ownFocus;
  TextEditingController? _ownController;

  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'ThTextField'));
  TextEditingController get _controller =>
      widget.controller ?? (_ownController ??= TextEditingController(text: widget.initialValue));

  @override
  void dispose() {
    _ownFocus?.dispose();
    _ownController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final (keyboard, obscure, autocorrect) = switch (w.type) {
      ThTextFieldType.text => (w.multiline ? TextInputType.multiline : TextInputType.text, false, true),
      ThTextFieldType.email => (TextInputType.emailAddress, false, false),
      ThTextFieldType.password => (TextInputType.visiblePassword, true, false),
      ThTextFieldType.number => (const TextInputType.numberWithOptions(decimal: true), false, false),
      ThTextFieldType.tel => (TextInputType.phone, false, false),
    };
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
      suffix: w.suffix,
      addonBefore: w.addonBefore,
      addonAfter: w.addonAfter,
      clearable: w.clearable,
      clearLabel: w.clearLabel,
      onClear: w.onClear,
      counter: w.counter,
      maxLength: w.maxLength,
      multiline: w.multiline,
      rows: w.rows,
      maxRows: w.maxRows,
      enabled: w.enabled,
      readOnly: w.readOnly,
      autofocus: w.autofocus,
      obscureText: obscure,
      keyboardType: keyboard,
      autocorrect: autocorrect,
      enableSuggestions: !obscure,
      textInputAction: w.textInputAction,
      autofillHints: w.autofillHints,
      onChanged: w.onChanged,
      onSubmitted: w.onSubmitted,
    );
  }
}
