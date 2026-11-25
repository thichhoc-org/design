import 'dart:math' as math;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import '../widgets/text_field.dart' show ThFieldSize, ThFieldVariant;
import 'join.dart';
import 'metrics.dart';
import 'pressable.dart';

// The frame every text-like field shares (ThTextField, ThPasswordField,
// ThSearchField, ThNumberField, ThAutocomplete, ThMentions), so they look and
// behave the same. Spec: docs/components/text-field.md. Not exported.

/// Drawn height of a field of [size] at the theme's density.
double fieldHeight(ThThemeData th, ThFieldSize size) => switch (size) {
  ThFieldSize.sm => th.sizes.controlSm,
  ThFieldSize.md => th.sizes.controlMd,
  ThFieldSize.lg => th.sizes.controlLg,
};

/// Vertical padding of a single-line field [height] tall: 8 at the
/// comfortable md height, shrunk or grown by half the height difference
/// (the same as [thFieldPadY] for md).
double fieldPadY(double height) => Sp.x2 - (ThSize.controlMd - height) / 2;

/// Corner radii of a field piece: round on the corners that stay outside,
/// square where it meets an addon ([squareStart] / [squareEnd]) or a
/// neighbour in a compact [ThSpaceGroup] ([ThJoin]).
BorderRadiusGeometry fieldRadius(BuildContext context, {bool squareStart = false, bool squareEnd = false}) {
  final join = ThJoin.maybeOf(context);
  const r = Radius.circular(ThRadius.md);
  var topStart = true, topEnd = true, bottomStart = true, bottomEnd = true;
  if (join != null && join.axis == Axis.horizontal) {
    topStart = bottomStart = join.first;
    topEnd = bottomEnd = join.last;
  } else if (join != null) {
    topStart = topEnd = join.first;
    bottomStart = bottomEnd = join.last;
  }
  if (squareStart) topStart = bottomStart = false;
  if (squareEnd) topEnd = bottomEnd = false;
  return BorderRadiusDirectional.only(
    topStart: topStart ? r : Radius.zero,
    topEnd: topEnd ? r : Radius.zero,
    bottomStart: bottomStart ? r : Radius.zero,
    bottomEnd: bottomEnd ? r : Radius.zero,
  );
}

/// The label above a field: a tap focuses the field (a web `<label>`).
class FieldLabel extends StatelessWidget {
  const FieldLabel(this.label, {this.onTap, super.key});

  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => GestureDetector(
    onTap: onTap,
    excludeFromSemantics: true,
    child: Padding(
      padding: const EdgeInsets.only(bottom: Sp.x2),
      child: Text(label, style: context.th.text.label),
    ),
  );
}

/// The line under a field: [hint] or — replacing it, in danger and
/// announced — [error], and an end-aligned [counter]. Nothing when all are
/// null.
class FieldBelow extends StatelessWidget {
  const FieldBelow({this.hint, this.error, this.counter, super.key});

  final String? hint;
  final String? error;
  final String? counter;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final error = this.error;
    final below = error ?? hint;
    final counter = this.counter;
    if (below == null && counter == null) return const SizedBox.shrink();
    final message = below == null
        ? null
        : Semantics(
            liveRegion: error != null,
            child: Text(below, style: th.text.small.copyWith(color: error != null ? c.danger : c.inkFaint)),
          );
    return Padding(
      padding: const EdgeInsets.only(top: Sp.x1 + Sp.x1 / 2),
      child: counter == null
          ? message
          : Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: Sp.x3,
              children: [
                Expanded(child: message ?? const SizedBox.shrink()),
                ExcludeSemantics(
                  child: Text(counter, style: th.text.small.copyWith(color: c.inkFaint)),
                ),
              ],
            ),
    );
  }
}

/// A small glyph button inside a field's frame (clear, show password,
/// steppers): the glyph at [ThSize.icon] on a 24 square, its hit area
/// grown to 44 where the frame allows. [focusable] false keeps it out of
/// the Tab order (the arrow keys already do what it does).
class FieldIconButton extends StatelessWidget {
  const FieldIconButton({
    required this.icon,
    required this.label,
    required this.onPressed,
    this.focusable = true,
    super.key,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onPressed;
  final bool focusable;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final button = HitInflate(
      child: Pressable(
        onPressed: onPressed,
        label: label,
        builder: (context, s) => Opacity(
          opacity: s.enabled ? 1 : Th.disabledOpacity,
          child: FocusRing(
            visible: s.focused,
            radius: ThRadius.sm,
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: s.enabled && (s.hovered || s.pressed) ? c.paperShade : Th.transparent,
                borderRadius: BorderRadius.circular(ThRadius.sm),
              ),
              child: SizedBox.square(
                dimension: Sp.x6,
                child: Center(
                  child: Icon(
                    icon,
                    size: ThSize.icon,
                    color: s.enabled && (s.hovered || s.pressed) ? c.ink : c.inkSoft,
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    return focusable ? button : ExcludeFocus(child: button);
  }
}

/// Lets [child] take pointer hits in a [ThSize.hit] square around it, as far
/// as its ancestors' bounds allow, without changing the layout.
class HitInflate extends SingleChildRenderObjectWidget {
  const HitInflate({required super.child, super.key});

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderHitInflate();
}

class _RenderHitInflate extends RenderProxyBox {
  @override
  bool hitTest(BoxHitTestResult result, {required Offset position}) {
    final dx = math.max(0.0, (ThSize.hit - size.width) / 2);
    final dy = math.max(0.0, (ThSize.hit - size.height) / 2);
    final area = Rect.fromLTRB(-dx, -dy, size.width + dx, size.height + dy);
    if (!area.contains(position)) return false;
    final inside = Offset(
      position.dx.clamp(0.0, math.max(0.0, size.width - _epsilon)),
      position.dy.clamp(0.0, math.max(0.0, size.height - _epsilon)),
    );
    if (hitTestChildren(result, position: inside)) {
      result.add(BoxHitTestEntry(this, position));
      return true;
    }
    return false;
  }
}

/// The shared field: label, frame (addons, prefix, input, clear button,
/// suffix), [belowField] extras, and hint / error / counter. The caller owns
/// [controller] and [focusNode].
class FieldCore extends StatefulWidget {
  const FieldCore({
    required this.label,
    required this.controller,
    required this.focusNode,
    this.hideLabel = false,
    this.placeholder,
    this.hint,
    this.error,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.prefix,
    this.suffix,
    this.addonBefore,
    this.addonAfter,
    this.start = const [],
    this.trailing = const [],
    this.end = const [],
    this.clearable = false,
    this.clearLabel,
    this.onClear,
    this.counter = false,
    this.maxLength,
    this.multiline = false,
    this.rows = 3,
    this.maxRows,
    this.enabled = true,
    this.readOnly = false,
    this.autofocus = false,
    this.obscureText = false,
    this.keyboardType,
    this.autocorrect = true,
    this.enableSuggestions = true,
    this.textInputAction,
    this.autofillHints,
    this.inputFormatters = const [],
    this.onChanged,
    this.onSubmitted,
    this.groupId,
    this.onKeyEvent,
    this.frameWrapper,
    this.belowField,
    this.semanticsHint,
    this.onIncrease,
    this.onDecrease,
    this.increasedValue,
    this.decreasedValue,
    super.key,
  });

  final String label;
  final TextEditingController controller;
  final FocusNode focusNode;
  final bool hideLabel;
  final String? placeholder;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final Widget? prefix;
  final Widget? suffix;
  final Widget? addonBefore;
  final Widget? addonAfter;

  /// Inside the frame before [prefix] (a decrement stepper).
  final List<Widget> start;

  /// Between the input and the clear button (a spinner, a reveal toggle).
  final List<Widget> trailing;

  /// Inside the frame after [suffix] (an increment stepper).
  final List<Widget> end;
  final bool clearable;
  final String? clearLabel;
  final VoidCallback? onClear;
  final bool counter;
  final int? maxLength;
  final bool multiline;
  final int rows;
  final int? maxRows;
  final bool enabled;
  final bool readOnly;
  final bool autofocus;
  final bool obscureText;
  final TextInputType? keyboardType;
  final bool autocorrect;
  final bool enableSuggestions;
  final TextInputAction? textInputAction;
  final Iterable<String>? autofillHints;
  final List<TextInputFormatter> inputFormatters;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;

  /// Tap-region group shared with a popup, so a tap in it keeps the focus.
  final Object? groupId;

  /// Sees key events before the input (menus: arrows, Enter, Esc).
  final FocusOnKeyEventCallback? onKeyEvent;

  /// Wraps the frame (an overlay anchor).
  final Widget Function(Widget frame)? frameWrapper;

  /// Between the frame and the hint (strength meter, recent searches).
  final Widget? belowField;

  /// Extra description read with the field (a unit, a length limit).
  final String? semanticsHint;
  final VoidCallback? onIncrease;
  final VoidCallback? onDecrease;
  final String? increasedValue;
  final String? decreasedValue;

  @override
  State<FieldCore> createState() => _FieldCoreState();
}

class _FieldCoreState extends State<FieldCore> {
  bool _hovered = false;

  @override
  void initState() {
    super.initState();
    widget.focusNode.addListener(_changed);
    widget.controller.addListener(_changed);
  }

  @override
  void didUpdateWidget(FieldCore old) {
    super.didUpdateWidget(old);
    if (old.focusNode != widget.focusNode) {
      old.focusNode.removeListener(_changed);
      widget.focusNode.addListener(_changed);
    }
    if (old.controller != widget.controller) {
      old.controller.removeListener(_changed);
      widget.controller.addListener(_changed);
    }
  }

  @override
  void dispose() {
    widget.focusNode.removeListener(_changed);
    widget.controller.removeListener(_changed);
    super.dispose();
  }

  void _changed() {
    if (mounted) setState(() {});
  }

  void _clear() {
    widget.controller.clear();
    widget.onChanged?.call('');
    widget.onClear?.call();
    widget.focusNode.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final th = context.th;
    final c = th.colors;
    final text = th.text;
    final hasError = w.error != null;
    final focused = w.focusNode.hasFocus;
    final enabled = w.enabled;
    final muted = !enabled || w.readOnly;
    final height = fieldHeight(th, w.size);
    final padY = fieldPadY(height);
    final padX = w.size == ThFieldSize.lg ? Sp.x4 : Sp.x3;
    final multiline = w.multiline && !w.obscureText;

    final Color fill;
    final Color edge;
    switch (w.variant) {
      case ThFieldVariant.outlined:
        fill = muted ? c.paperShade : c.paperCard;
        edge = !enabled ? c.rule : (hasError ? c.danger : (focused ? c.accent : c.ruleStrong));
      case ThFieldVariant.filled:
        fill = c.paperShade;
        edge = !enabled
            ? Th.transparent
            : (hasError ? c.danger : (focused ? c.accent : (_hovered && !w.readOnly ? c.ruleStrong : Th.transparent)));
      case ThFieldVariant.borderless:
        fill = Th.transparent;
        edge = !enabled ? Th.transparent : (hasError ? c.danger : (focused ? c.accent : Th.transparent));
    }

    Widget input = m.TextField(
      controller: w.controller,
      focusNode: w.focusNode,
      enabled: enabled,
      readOnly: w.readOnly,
      autofocus: w.autofocus,
      obscureText: w.obscureText,
      autocorrect: w.autocorrect,
      enableSuggestions: w.enableSuggestions,
      keyboardType: w.keyboardType ?? (multiline ? TextInputType.multiline : TextInputType.text),
      textInputAction: multiline ? TextInputAction.newline : w.textInputAction,
      minLines: multiline ? w.rows : 1,
      maxLines: multiline ? (w.maxRows == null ? null : math.max(w.rows, w.maxRows!)) : 1,
      autofillHints: w.autofillHints,
      onChanged: w.onChanged,
      onSubmitted: w.onSubmitted,
      groupId: w.groupId ?? EditableText,
      inputFormatters: [if (w.maxLength case final n?) LengthLimitingTextInputFormatter(n), ...w.inputFormatters],
      style: text.body.copyWith(color: enabled ? c.ink : c.inkFaint),
      cursorColor: c.accent,
      decoration: m.InputDecoration.collapsed(
        hintText: w.placeholder,
        hintStyle: text.body.copyWith(color: c.inkFaint),
      ),
    );
    if (w.onKeyEvent case final onKey?) {
      input = Focus(canRequestFocus: false, skipTraversal: true, onKeyEvent: onKey, child: input);
    }

    Widget adorn(Widget child) {
      final styled = IconTheme(
        data: IconThemeData(color: c.inkFaint, size: ThSize.icon),
        child: DefaultTextStyle(
          style: text.body.copyWith(color: c.inkFaint),
          child: child,
        ),
      );
      return multiline
          ? Padding(
              padding: EdgeInsets.only(top: padY),
              child: styled,
            )
          : styled;
    }

    final showClear = w.clearable && enabled && !w.readOnly && w.controller.text.isNotEmpty;
    final frame = MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      cursor: enabled ? SystemMouseCursors.text : SystemMouseCursors.forbidden,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        excludeFromSemantics: true,
        onTap: enabled ? w.focusNode.requestFocus : null,
        child: AnimatedContainer(
          duration: th.duration(ThMotion.durationFast),
          constraints: BoxConstraints(minHeight: height),
          padding: EdgeInsets.symmetric(horizontal: padX),
          decoration: BoxDecoration(
            color: fill,
            borderRadius: fieldRadius(context, squareStart: w.addonBefore != null, squareEnd: w.addonAfter != null),
            border: Border.all(color: edge, width: Th.border),
          ),
          child: Row(
            crossAxisAlignment: multiline ? CrossAxisAlignment.start : CrossAxisAlignment.center,
            spacing: Sp.x2,
            children: [
              for (final s in w.start) adorn(s),
              if (w.prefix case final p?) adorn(p),
              Expanded(
                child: Padding(
                  padding: EdgeInsets.symmetric(vertical: padY),
                  child: input,
                ),
              ),
              for (final t in w.trailing) adorn(t),
              if (showClear)
                adorn(FieldIconButton(icon: ThIcons.clear, label: w.clearLabel ?? th.strings.clear, onPressed: _clear)),
              if (w.suffix case final s?) adorn(s),
              for (final e in w.end) adorn(e),
            ],
          ),
        ),
      ),
    );

    // Any focus, not only keyboard: the field takes typing however it was
    // focused, so where the typing goes must show.
    Widget framed = FocusRing(visible: focused, radius: ThRadius.md, child: frame);
    if (w.size == ThFieldSize.sm) framed = _HitTall(child: framed);
    if (w.addonBefore != null || w.addonAfter != null) {
      Widget addon(Widget child, {required bool before}) => Container(
        alignment: Alignment.center,
        padding: EdgeInsets.symmetric(horizontal: padX),
        decoration: BoxDecoration(
          color: c.paperShade,
          borderRadius: fieldRadius(context, squareStart: !before, squareEnd: before),
          border: Border.all(color: enabled ? c.ruleStrong : c.rule, width: Th.border),
        ),
        child: IconTheme(
          data: IconThemeData(color: c.inkSoft, size: ThSize.icon),
          child: DefaultTextStyle(
            style: text.body.copyWith(color: enabled ? c.inkSoft : c.inkFaint),
            child: child,
          ),
        ),
      );
      framed = IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (w.addonBefore case final a?) JoinOverlap(axis: Axis.horizontal, child: addon(a, before: true)),
            Expanded(
              child: w.addonAfter == null ? framed : JoinOverlap(axis: Axis.horizontal, child: framed),
            ),
            if (w.addonAfter case final a?) addon(a, before: false),
          ],
        ),
      );
    }
    if (w.frameWrapper case final wrap?) framed = wrap(framed);

    final count = w.controller.text.characters.length;
    final semanticsHint = [
      ?w.semanticsHint,
      if (w.counter && w.maxLength != null) thFormat(th.strings.maxLength, {'max': w.maxLength!}),
    ].join('. ');

    return m.Material(
      type: m.MaterialType.transparency,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          // The visible label and the field form one node: screen readers
          // announce "label, text field".
          MergeSemantics(
            child: Semantics(
              label: w.hideLabel ? w.label : null,
              hint: semanticsHint.isEmpty ? null : semanticsHint,
              onIncrease: w.onIncrease,
              onDecrease: w.onDecrease,
              increasedValue: w.increasedValue,
              decreasedValue: w.decreasedValue,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (!w.hideLabel) FieldLabel(w.label, onTap: enabled ? w.focusNode.requestFocus : null),
                  framed,
                ],
              ),
            ),
          ),
          ?w.belowField,
          FieldBelow(
            hint: w.hint,
            error: w.error,
            counter: w.counter ? (w.maxLength == null ? '$count' : '$count/${w.maxLength}') : null,
          ),
        ],
      ),
    );
  }
}

/// Grows a small (sm) field's hit area to [ThSize.hit] tall without
/// changing its layout, as far as the ancestors' bounds allow.
class _HitTall extends SingleChildRenderObjectWidget {
  const _HitTall({required super.child});

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderHitTall();
}

class _RenderHitTall extends RenderProxyBox {
  @override
  bool hitTest(BoxHitTestResult result, {required Offset position}) {
    final dy = math.max(0.0, (ThSize.hit - size.height) / 2);
    if (position.dx < 0 || position.dx >= size.width || position.dy < -dy || position.dy >= size.height + dy) {
      return false;
    }
    final inside = Offset(position.dx, position.dy.clamp(0.0, math.max(0.0, size.height - _epsilon)));
    if (hitTestChildren(result, position: inside)) {
      result.add(BoxHitTestEntry(this, position));
      return true;
    }
    return false;
  }
}

/// Keeps a clamped hit position strictly inside a box (its edges are exclusive).
const _epsilon = 1e-3;
