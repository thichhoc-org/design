import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/join.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../theme.dart';
import '../tokens.g.dart';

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

/// A labelled text input.
///
/// Anatomy: [label] above, the field (optional [prefix] / [suffix]), and
/// below it either [hint] or — replacing it, in danger and announced —
/// [error]. Border `ruleStrong`; focus — any focus, tap included, as on the
/// web — turns it `accent` and draws the focus ring, error turns it `danger`. Disabled fields
/// sit on `paperShade` with faint text; [readOnly] ones on `paperShade` with
/// ink text.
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

  /// Widget before the text (icon, "+84"…).
  final Widget? prefix;

  /// Widget after the text (unit, icon button…).
  final Widget? suffix;

  /// Several lines; grows with the text from [rows] lines.
  final bool multiline;

  /// Starting height of a [multiline] field, in lines.
  final int rows;
  final ThTextFieldType type;
  final bool enabled;
  final bool readOnly;
  final bool autofocus;

  /// Cuts input at this many characters (no counter shown).
  final int? maxLength;
  final TextInputAction? textInputAction;
  final Iterable<String>? autofillHints;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;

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
  void initState() {
    super.initState();
    _focus.addListener(_onFocus);
  }

  @override
  void didUpdateWidget(ThTextField old) {
    super.didUpdateWidget(old);
    if (old.focusNode != widget.focusNode) {
      (old.focusNode ?? _ownFocus)?.removeListener(_onFocus);
      _focus.addListener(_onFocus);
    }
  }

  void _onFocus() => setState(() {});

  @override
  void dispose() {
    _focus.removeListener(_onFocus);
    _ownFocus?.dispose();
    _ownController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final text = th.text;
    final error = widget.error;
    final hasError = error != null;
    final focused = _focus.hasFocus;
    final enabled = widget.enabled;
    final muted = !enabled || widget.readOnly;
    final edge = !enabled ? c.rule : (hasError ? c.danger : (focused ? c.accent : c.ruleStrong));

    final (keyboard, obscure, autocorrect) = switch (widget.type) {
      ThTextFieldType.text => (widget.multiline ? TextInputType.multiline : TextInputType.text, false, true),
      ThTextFieldType.email => (TextInputType.emailAddress, false, false),
      ThTextFieldType.password => (TextInputType.visiblePassword, true, false),
      ThTextFieldType.number => (const TextInputType.numberWithOptions(decimal: true), false, false),
      ThTextFieldType.tel => (TextInputType.phone, false, false),
    };
    final multiline = widget.multiline && !obscure;

    final input = m.TextField(
      controller: _controller,
      focusNode: _focus,
      enabled: widget.enabled,
      readOnly: widget.readOnly,
      autofocus: widget.autofocus,
      obscureText: obscure,
      autocorrect: autocorrect,
      enableSuggestions: !obscure,
      keyboardType: keyboard,
      textInputAction: multiline ? TextInputAction.newline : widget.textInputAction,
      minLines: multiline ? widget.rows : 1,
      maxLines: multiline ? null : 1,
      autofillHints: widget.autofillHints,
      onChanged: widget.onChanged,
      onSubmitted: widget.onSubmitted,
      inputFormatters: [if (widget.maxLength case final n?) LengthLimitingTextInputFormatter(n)],
      style: text.body.copyWith(color: enabled ? c.ink : c.inkFaint),
      cursorColor: c.accent,
      decoration: m.InputDecoration.collapsed(
        hintText: widget.placeholder,
        hintStyle: text.body.copyWith(color: c.inkFaint),
      ),
    );

    Widget adorn(Widget w) => IconTheme(
      data: IconThemeData(color: c.inkFaint, size: ThSize.icon),
      child: DefaultTextStyle(
        style: text.body.copyWith(color: c.inkFaint),
        child: w,
      ),
    );

    final field = AnimatedContainer(
      duration: th.duration(ThMotion.durationFast),
      constraints: BoxConstraints(minHeight: th.sizes.controlMd),
      padding: EdgeInsets.symmetric(horizontal: Sp.x3, vertical: thFieldPadY(th)),
      decoration: BoxDecoration(
        color: muted ? c.paperShade : c.paperCard,
        // inner corners square inside a compact ThSpaceGroup
        borderRadius: ThJoin.radius(context, ThRadius.md),
        border: Border.all(color: edge, width: Th.border),
      ),
      child: Row(
        crossAxisAlignment: multiline ? CrossAxisAlignment.start : CrossAxisAlignment.center,
        spacing: Sp.x2,
        children: [
          if (widget.prefix case final p?) adorn(p),
          Expanded(child: input),
          if (widget.suffix case final s?) adorn(s),
        ],
      ),
    );

    final below = error ?? widget.hint;
    return m.Material(
      type: m.MaterialType.transparency,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          // The visible label and the field form one node: screen readers
          // announce "label, text field".
          MergeSemantics(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              children: [
                Padding(
                  padding: const EdgeInsets.only(bottom: Sp.x2),
                  child: Text(widget.label, style: text.label),
                ),
                // Any focus, not only keyboard: the field takes typing however it
                // was focused, so where the typing goes must show (the web's
                // :focus-visible matches a text input on click too).
                FocusRing(visible: focused, radius: ThRadius.md, child: field),
              ],
            ),
          ),
          if (below != null)
            Padding(
              padding: const EdgeInsets.only(top: Sp.x1 + Sp.x1 / 2),
              child: Semantics(
                liveRegion: hasError,
                child: Text(below, style: text.small.copyWith(color: hasError ? c.danger : c.inkFaint)),
              ),
            ),
        ],
      ),
    );
  }
}
