import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/field.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// A one-time code split into cells (sign-in OTP, an attendance code).
/// Ported from thichhoc-class `apps/mobile/lib/ui/code_input.dart`: one real
/// text field lies transparent over the drawn cells — typing fills the next
/// cell, Backspace empties the last one, pasting a whole code ("739 204")
/// fills the row, and the phone's one-time-code suggestion works. Spec:
/// docs/components/code-input.md.
class ThCodeInput extends StatefulWidget {
  const ThCodeInput({
    required this.label,
    this.hideLabel = false,
    this.length = 6,
    this.controller,
    this.focusNode,
    this.hint,
    this.error,
    this.enabled = true,
    this.autofocus = false,
    this.onChanged,
    this.onCompleted,
    super.key,
  }) : assert(length > 0);

  /// Shown above the cells and read as the field's name ("Mã xác nhận").
  final String label;

  /// Read, not drawn (the screen's title already says what the code is).
  final bool hideLabel;

  /// Number of cells.
  final int length;
  final TextEditingController? controller;
  final FocusNode? focusNode;
  final String? hint;

  /// Turns every cell's border danger and is announced.
  final String? error;
  final bool enabled;
  final bool autofocus;

  /// The normalised code ([normalize]) after every edit.
  final ValueChanged<String>? onChanged;

  /// All [length] digits are in (typed or pasted), e.g. to submit.
  final ValueChanged<String>? onCompleted;

  /// What the user typed or pasted → the code: digits only, cut to [length]
  /// ("739 204", "739-204" → "739204"). React `normalizeCode`.
  static String normalize(String input, int length) {
    final digits = input.replaceAll(_notDigit, '');
    return digits.length > length ? digits.substring(0, length) : digits;
  }

  static final _notDigit = RegExp(r'\D');

  @override
  State<ThCodeInput> createState() => _ThCodeInputState();
}

class _ThCodeInputState extends State<ThCodeInput> {
  FocusNode? _ownFocus;
  TextEditingController? _ownController;

  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'ThCodeInput'));
  TextEditingController get _controller => widget.controller ?? (_ownController ??= TextEditingController());

  @override
  void initState() {
    super.initState();
    _focus.addListener(_changed);
    _controller.addListener(_changed);
  }

  @override
  void didUpdateWidget(ThCodeInput old) {
    super.didUpdateWidget(old);
    if (old.controller != widget.controller) {
      (old.controller ?? _ownController)?.removeListener(_changed);
      _controller.addListener(_changed);
    }
    if (old.focusNode != widget.focusNode) {
      (old.focusNode ?? _ownFocus)?.removeListener(_changed);
      _focus.addListener(_changed);
    }
  }

  @override
  void dispose() {
    _focus.removeListener(_changed);
    _controller.removeListener(_changed);
    _ownFocus?.dispose();
    _ownController?.dispose();
    super.dispose();
  }

  void _changed() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final w = widget;
    final hasError = w.error != null;
    final digits = _controller.text;
    final focused = _focus.hasFocus && w.enabled;
    final active = digits.length < w.length ? digits.length : w.length - 1;
    final style = th.text.h3.copyWith(fontFeatures: const [FontFeature.tabularFigures()]);

    Widget cell(int i) {
      final ch = i < digits.length ? digits[i] : '';
      final current = focused && i == active;
      final Color border = !w.enabled
          ? c.rule
          : hasError
          ? c.danger
          : (ch.isNotEmpty || current ? c.accent : c.ruleStrong);
      return FocusRing(
        visible: current,
        radius: ThRadius.md,
        child: AnimatedContainer(
          duration: th.duration(ThMotion.durationFast),
          width: ThSize.controlMd,
          height: ThSize.controlLg,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: w.enabled ? c.paperCard : c.paperShade,
            borderRadius: BorderRadius.circular(ThRadius.md),
            border: Border.all(color: border, width: Th.border),
          ),
          child: Text(
            ch,
            style: style.copyWith(color: !w.enabled ? c.inkFaint : (ch.isNotEmpty && !hasError ? c.accent : c.ink)),
          ),
        ),
      );
    }

    final row = Stack(
      children: [
        ExcludeSemantics(
          child: Row(
            mainAxisSize: MainAxisSize.min,
            spacing: Sp.x2,
            children: [for (var i = 0; i < w.length; i++) cell(i)],
          ),
        ),
        // The real field covers the whole row, transparent; the caret always
        // sits at the end (typing more = the next cell).
        Positioned.fill(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            excludeFromSemantics: true,
            onTap: w.enabled ? _focus.requestFocus : null,
            child: MergeSemantics(
              child: Semantics(
                label: w.label,
                hint: w.error,
                child: Opacity(
                  opacity: 0,
                  child: m.TextField(
                    controller: _controller,
                    focusNode: _focus,
                    enabled: w.enabled,
                    autofocus: w.autofocus,
                    keyboardType: TextInputType.number,
                    textInputAction: TextInputAction.go,
                    autofillHints: const [AutofillHints.oneTimeCode],
                    autocorrect: false,
                    enableSuggestions: false,
                    enableInteractiveSelection: false,
                    showCursor: false,
                    inputFormatters: [
                      TextInputFormatter.withFunction((_, next) {
                        final code = ThCodeInput.normalize(next.text, w.length);
                        return TextEditingValue(
                          text: code,
                          selection: TextSelection.collapsed(offset: code.length),
                        );
                      }),
                    ],
                    onChanged: (v) {
                      w.onChanged?.call(v);
                      if (v.length == w.length) w.onCompleted?.call(v);
                    },
                    decoration: const m.InputDecoration.collapsed(hintText: null),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );

    return m.Material(
      type: m.MaterialType.transparency,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (!w.hideLabel) ExcludeSemantics(child: FieldLabel(w.label, onTap: w.enabled ? _focus.requestFocus : null)),
          // Narrow screens: the row shrinks rather than overflows.
          FittedBox(fit: BoxFit.scaleDown, alignment: AlignmentDirectional.centerStart, child: row),
          FieldBelow(hint: w.hint, error: w.error),
        ],
      ),
    );
  }
}
