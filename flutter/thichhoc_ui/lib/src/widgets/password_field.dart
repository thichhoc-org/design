import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'text_field.dart';

/// How strong a password is, weakest first. React `PasswordStrength`.
enum ThPasswordStrength {
  /// Under 8 characters, or long but of one kind.
  weak,

  /// Some length and variety.
  fair,

  /// Good length or variety.
  good,

  /// Long and varied.
  strong;

  /// The built-in score (React `passwordStrength`): fewer than 8 characters
  /// is [weak]; otherwise one point for 12+ characters, one for 16+, and one
  /// for each kind beyond the first among lower case, upper case, digits and
  /// symbols (Vietnamese letters count as letters). 0–1 [weak], 2 [fair],
  /// 3 [good], 4+ [strong].
  static ThPasswordStrength of(String value) {
    final chars = value.characters;
    if (chars.length < 8) return weak;
    var lower = false, upper = false, digit = false, symbol = false;
    for (final ch in chars) {
      if (_digit.hasMatch(ch)) {
        digit = true;
      } else if (ch.toLowerCase() != ch.toUpperCase()) {
        if (ch == ch.toLowerCase()) {
          lower = true;
        } else {
          upper = true;
        }
      } else {
        symbol = true;
      }
    }
    final kinds = [lower, upper, digit, symbol].where((k) => k).length;
    final points = (chars.length >= 12 ? 1 : 0) + (chars.length >= 16 ? 1 : 0) + (kinds - 1);
    return switch (points) {
      <= 1 => weak,
      2 => fair,
      3 => good,
      _ => strong,
    };
  }

  static final _digit = RegExp(r'^[0-9]$');
}

/// A [ThTextField] for a password: a show / hide toggle inside the frame and,
/// for a new password, a strength meter ([showStrength]). Spec:
/// docs/components/password-field.md.
class ThPasswordField extends StatefulWidget {
  const ThPasswordField({
    required this.label,
    this.controller,
    this.focusNode,
    this.initialValue,
    this.placeholder,
    this.hint,
    this.error,
    this.prefix,
    this.hideLabel = false,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.addonBefore,
    this.addonAfter,
    this.counter = false,
    this.maxLength,
    this.enabled = true,
    this.readOnly = false,
    this.autofocus = false,
    this.textInputAction,
    this.autofillHints,
    this.showStrength = false,
    this.measure,
    this.visible,
    this.onVisibleChanged,
    this.showPasswordLabel,
    this.hidePasswordLabel,
    this.onChanged,
    this.onSubmitted,
    super.key,
  }) : assert(controller == null || initialValue == null, 'Pass the initial text through the controller.');

  final String label;
  final TextEditingController? controller;
  final FocusNode? focusNode;
  final String? initialValue;
  final String? placeholder;
  final String? hint;
  final String? error;
  final Widget? prefix;
  final bool hideLabel;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final Widget? addonBefore;
  final Widget? addonAfter;
  final bool counter;
  final int? maxLength;
  final bool enabled;
  final bool readOnly;
  final bool autofocus;
  final TextInputAction? textInputAction;

  /// Default: `password`, or `newPassword` with [showStrength].
  final Iterable<String>? autofillHints;

  /// Draw the meter once something is typed. New passwords only.
  final bool showStrength;

  /// Replaces the built-in [ThPasswordStrength.of].
  final ThPasswordStrength Function(String value)? measure;

  /// Controlled reveal; null = the field keeps its own state (hidden first).
  final bool? visible;
  final ValueChanged<bool>? onVisibleChanged;

  /// The toggle's name while hidden; null = `strings.showPassword`.
  final String? showPasswordLabel;

  /// The toggle's name while shown; null = `strings.hidePassword`.
  final String? hidePasswordLabel;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;

  @override
  State<ThPasswordField> createState() => _ThPasswordFieldState();
}

class _ThPasswordFieldState extends State<ThPasswordField> {
  FocusNode? _ownFocus;
  TextEditingController? _ownController;
  bool _visible = false;

  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'ThPasswordField'));
  TextEditingController get _controller =>
      widget.controller ?? (_ownController ??= TextEditingController(text: widget.initialValue));

  bool get _shown => widget.visible ?? _visible;

  @override
  void dispose() {
    _ownFocus?.dispose();
    _ownController?.dispose();
    super.dispose();
  }

  void _toggle() {
    final next = !_shown;
    if (widget.visible == null) setState(() => _visible = next);
    widget.onVisibleChanged?.call(next);
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final strings = context.th.strings;
    final shown = _shown;
    final enabled = w.enabled;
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
      addonBefore: w.addonBefore,
      addonAfter: w.addonAfter,
      counter: w.counter,
      maxLength: w.maxLength,
      enabled: enabled,
      readOnly: w.readOnly,
      autofocus: w.autofocus,
      obscureText: !shown,
      keyboardType: TextInputType.visiblePassword,
      autocorrect: false,
      enableSuggestions: false,
      textInputAction: w.textInputAction,
      autofillHints: w.autofillHints ?? [if (w.showStrength) AutofillHints.newPassword else AutofillHints.password],
      onChanged: w.onChanged,
      onSubmitted: w.onSubmitted,
      trailing: [
        FieldIconButton(
          icon: shown ? ThIcons.eyeOff : ThIcons.eye,
          label: shown ? (w.hidePasswordLabel ?? strings.hidePassword) : (w.showPasswordLabel ?? strings.showPassword),
          onPressed: enabled ? _toggle : null,
        ),
      ],
      belowField: w.showStrength
          ? ListenableBuilder(
              listenable: _controller,
              builder: (context, _) {
                final value = _controller.text;
                if (value.isEmpty) return const SizedBox.shrink();
                return _StrengthMeter((w.measure ?? ThPasswordStrength.of)(value));
              },
            )
          : null,
    );
  }
}

class _StrengthMeter extends StatelessWidget {
  const _StrengthMeter(this.strength);

  final ThPasswordStrength strength;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final (Color color, String word) = switch (strength) {
      ThPasswordStrength.weak => (c.danger, s.strengthWeak),
      ThPasswordStrength.fair => (c.warning, s.strengthFair),
      ThPasswordStrength.good => (c.success, s.strengthGood),
      ThPasswordStrength.strong => (c.success, s.strengthStrong),
    };
    final filled = strength.index + 1;
    return Padding(
      padding: const EdgeInsets.only(top: Sp.x2),
      child: Semantics(
        liveRegion: true,
        label: '${s.passwordStrength}: $word',
        excludeSemantics: true,
        child: Row(
          spacing: Sp.x3,
          children: [
            Expanded(
              child: Row(
                spacing: Sp.x1,
                children: [
                  for (var i = 0; i < ThPasswordStrength.values.length; i++)
                    Expanded(
                      child: AnimatedContainer(
                        duration: th.duration(ThMotion.durationFast),
                        height: Sp.x1,
                        decoration: BoxDecoration(
                          color: i < filled ? color : c.rule,
                          borderRadius: BorderRadius.circular(ThRadius.pill),
                        ),
                      ),
                    ),
                ],
              ),
            ),
            Text(
              word,
              style: th.text.small.copyWith(color: color, fontWeight: FontWeight.w600),
            ),
          ],
        ),
      ),
    );
  }
}
