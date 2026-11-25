import 'dart:async';

import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../../foundation/field.dart' show FieldBelow, HitInflate;
import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../icons.dart';
import '../../strings.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../banner.dart';
import '../checkbox.dart';
import '../layout/frame.dart';
import '../layout/grid.dart' show thGridColumns;
import '../spinner.dart';
import '../switch.dart';
import '../text_link.dart';
import 'form_controller.dart';

/// Where labels go. React `FormLayout`.
enum ThFormLayout {
  /// Labels above the controls. The default.
  vertical,

  /// Labels in a column beside the controls from `sm` up; above them on
  /// phones.
  horizontal,

  /// Fields in a wrapping row, labels beside them (filter bars).
  inline,
}

/// How labels mark required and optional fields. React `FormRequiredMark`.
enum ThRequiredMark {
  /// An asterisk after required labels. The default.
  required,

  /// "(không bắt buộc)" after the others.
  optional,

  /// No mark.
  hidden,
}

/// Who shows a field's hint and error. React FormField `messages`.
enum ThFormMessages {
  /// The control (every thichhoc field takes `hint` and `error`).
  control,

  /// The [ThFormField], under the control: for controls that cannot
  /// (checkbox, switch, your own).
  field,
}

/// The settings a [ThForm] hands its fields.
class ThFormScope extends InheritedWidget {
  const ThFormScope({
    required this.controller,
    required this.layout,
    required this.labelSpan,
    required this.requiredMark,
    required this.enabled,
    required this.readOnly,
    required super.child,
    super.key,
  });

  /// Null: the form keeps no state (Flutter's `Form` or your own drives the
  /// fields).
  final ThFormController? controller;
  final ThFormLayout layout;
  final int labelSpan;
  final ThRequiredMark requiredMark;
  final bool enabled;
  final bool readOnly;

  static ThFormScope? maybeOf(BuildContext context) => context.dependOnInheritedWidgetOfExactType<ThFormScope>();

  @override
  bool updateShouldNotify(ThFormScope old) =>
      controller != old.controller ||
      layout != old.layout ||
      labelSpan != old.labelSpan ||
      requiredMark != old.requiredMark ||
      enabled != old.enabled ||
      readOnly != old.readOnly;
}

/// A form: lays its [children] out, keeps their values and rules, and
/// submits only when every field passes. It keeps state when given
/// [controller], [initialValues] or [onSubmit]; without them it is layout
/// only and Flutter's `Form` / `FormField` (or your own state) drives the
/// fields. A submit button calls `ThForm.controllerOf(context)!.submit()`
/// (or your controller's). Spec: docs/components/form.md.
class ThForm extends StatefulWidget {
  const ThForm({
    required this.children,
    this.controller,
    this.initialValues,
    this.onSubmit,
    this.onSubmitFailed,
    this.onValuesChanged,
    this.validateOn = ThValidateOn.blur,
    this.layout = ThFormLayout.vertical,
    this.labelSpan = 4,
    this.requiredMark = ThRequiredMark.required,
    this.enabled = true,
    this.readOnly = false,
    this.errorSummary = true,
    this.errors,
    this.scrollToFirstError = true,
    super.key,
  });

  final List<Widget> children;

  /// To reach the state from outside; without it the form keeps its own.
  final ThFormController? controller;
  final ThFormValues? initialValues;

  /// After a submit whose every field passed: the values of the fields on
  /// screen. A [Future] marks the form submitting.
  final FutureOr<void> Function(ThFormValues values)? onSubmit;

  /// After a submit with errors, in page order.
  final ValueChanged<List<ThFormError>>? onSubmitFailed;
  final void Function(String name, Object? value, ThFormValues values)? onValuesChanged;

  /// When fields check themselves; a field's own `validateOn` wins.
  final ThValidateOn validateOn;
  final ThFormLayout layout;

  /// [ThFormLayout.horizontal]: the label column's share of 12 from `sm` up.
  final int labelSpan;
  final ThRequiredMark requiredMark;

  /// false disables every field.
  final bool enabled;

  /// Every field read-only.
  final bool readOnly;

  /// After a failed submit: a danger banner on top listing every error, each
  /// a link to its field.
  final bool errorSummary;

  /// The summary's errors when something else keeps the state.
  final List<ThFormError>? errors;

  /// After a failed submit, scroll to the first failing field and focus it.
  final bool scrollToFirstError;

  /// The controller of the nearest [ThForm] that keeps state.
  static ThFormController? controllerOf(BuildContext context) => ThFormScope.maybeOf(context)?.controller;

  @override
  State<ThForm> createState() => _ThFormState();
}

class _ThFormState extends State<ThForm> {
  ThFormController? _own;

  bool get _managed => widget.controller != null || widget.initialValues != null || widget.onSubmit != null;

  ThFormController? get _controller =>
      widget.controller ?? (_managed ? (_own ??= ThFormController(initialValues: widget.initialValues)) : null);

  @override
  void dispose() {
    _own?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = _controller;
    if (c != null) {
      c
        ..init(widget.initialValues)
        ..strings = context.th.strings
        ..validateOn = widget.validateOn
        ..onSubmit = widget.onSubmit
        ..onSubmitFailed = widget.onSubmitFailed
        ..onValuesChanged = widget.onValuesChanged
        ..scrollToFirstError = widget.scrollToFirstError;
    }
    final inline = widget.layout == ThFormLayout.inline;
    Widget summary(List<ThFormError> errors) =>
        widget.errorSummary && errors.isNotEmpty ? ThFormErrorSummary(errors: errors) : const SizedBox.shrink();
    final top = widget.errors != null || c == null
        ? summary(widget.errors ?? const [])
        : ListenableBuilder(listenable: c, builder: (context, _) => summary(c.submitCount > 0 ? c.errors : const []));
    final fields = inline
        ? Wrap(
            spacing: Sp.x4,
            runSpacing: Sp.x3,
            crossAxisAlignment: WrapCrossAlignment.start,
            children: widget.children,
          )
        : Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            spacing: Sp.x5,
            children: widget.children,
          );
    return ThFormScope(
      controller: c,
      layout: widget.layout,
      labelSpan: widget.labelSpan.clamp(1, 11),
      requiredMark: widget.requiredMark,
      enabled: widget.enabled,
      readOnly: widget.readOnly,
      child: FocusTraversalGroup(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            // The summary's own gap, so an absent one leaves none.
            _Gap(top: top),
            fields,
          ],
        ),
      ),
    );
  }
}

/// The summary with its gap below, or nothing.
class _Gap extends StatelessWidget {
  const _Gap({required this.top});

  final Widget top;

  @override
  Widget build(BuildContext context) => top is SizedBox
      ? top
      : Padding(
          padding: const EdgeInsets.only(bottom: Sp.x5),
          child: top,
        );
}

/// The danger banner on top of a form after a failed submit: how many fields
/// need fixing and a link to each, which scrolls to the field and focuses
/// it. [ThForm] shows it by itself.
class ThFormErrorSummary extends StatelessWidget {
  const ThFormErrorSummary({required this.errors, this.title, this.onSelect, super.key});

  final List<ThFormError> errors;

  /// Null: the theme's `formErrorSummary` ("Còn {count} mục cần sửa").
  final String? title;

  /// A link was pressed; null focuses the field through the form's
  /// controller.
  final ValueChanged<String>? onSelect;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final controller = ThForm.controllerOf(context);
    return ThBanner(
      tone: ThBannerTone.danger,
      title: title ?? thFormat(th.strings.formErrorSummary, {'count': errors.length}),
      action: DefaultTextStyle.merge(
        style: th.text.small,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          spacing: Sp.x1,
          children: [
            for (final e in errors)
              ThTextLink(
                label: e.message,
                tone: ThTextLinkTone.ink,
                onPressed: () => onSelect != null ? onSelect!(e.name) : controller?.focusField(e.name),
              ),
          ],
        ),
      ),
    );
  }
}

/// What a [ThFormField]'s builder receives, to wire its control.
class ThFieldState<T> {
  ThFieldState._(
    this._text, {
    required this.value,
    required this.onChanged,
    required this.label,
    required this.hideLabel,
    required this.hint,
    required this.error,
    required this.required,
    required this.enabled,
    required this.readOnly,
    required this.validating,
  });

  final T? value;

  /// Null while the field is disabled or read-only (a thichhoc control reads
  /// that as disabled; text fields take [readOnly] instead).
  final ValueChanged<T?>? onChanged;

  /// Give it to the control's `label`, with [hideLabel]: the control keeps
  /// it as its accessible name while the ThFormField draws it.
  final String label;
  final bool hideLabel;

  /// For the control (null when the ThFormField shows it).
  final String? hint;

  /// For the control (null when the ThFormField shows it).
  final String? error;
  final bool required;
  final bool enabled;
  final bool readOnly;

  /// An async rule is running.
  final bool validating;
  final TextEditingController Function() _text;

  /// For text fields: a controller kept in step with the form's value (reset
  /// and `setValue` update it). Pair it with `onChanged`.
  TextEditingController get textController => _text();
}

/// One field of a form: label (with required / optional mark and tooltip),
/// the control, hint or error, extra. With a [name] inside a [ThForm] that
/// keeps state, it binds the control through [builder]: value, change, blur
/// (focus leaving the control), rules. Without one it only lays out: give
/// it [error] and a [child] (Flutter's own `FormField` builder, say).
/// Spec: docs/components/form.md.
class ThFormField<T> extends StatefulWidget {
  const ThFormField({
    this.name,
    this.label,
    this.hint,
    this.extra,
    this.tooltip,
    this.required = false,
    this.rules = const [],
    this.validateOn,
    this.dependencies,
    this.initialValue,
    this.error,
    this.enabled,
    this.readOnly,
    this.messages,
    this.inlineWidth = Sp.x14 * 4,
    this.child,
    this.builder,
    super.key,
  }) : assert((child == null) != (builder == null), 'Give a ThFormField a child or a builder.');

  /// The value's path in the form (`'email'`, `'students.0.name'`).
  final String? name;

  /// Drawn by the field with the required mark and tooltip; the control
  /// gets it as `field.label` with `field.hideLabel`.
  final String? label;
  final String? hint;

  /// A second line under everything, kept while there is an error.
  final String? extra;

  /// More about the field, from an (i) button after the label.
  final String? tooltip;

  /// Marks the label and adds a required rule.
  final bool required;
  final List<ThRule> rules;
  final ThValidateOn? validateOn;

  /// Fields this one's rules read: when one changes, this one re-checks
  /// (once it shows an error).
  final List<String>? dependencies;

  /// Starting value when the form's `initialValues` has none.
  final T? initialValue;

  /// An error from outside; wins over the rules'.
  final String? error;
  final bool? enabled;
  final bool? readOnly;

  /// Null: [ThFormMessages.field] for a ThCheckbox or ThSwitch, else
  /// [ThFormMessages.control]; a [child] always gets
  /// [ThFormMessages.control].
  final ThFormMessages? messages;

  /// Width of the control in an inline form.
  final double inlineWidth;
  final Widget? child;
  final Widget Function(BuildContext context, ThFieldState<T> field)? builder;

  @override
  State<ThFormField<T>> createState() => _ThFormFieldState<T>();
}

class _ThFormFieldState<T> extends State<ThFormField<T>> {
  final _focus = FocusNode(debugLabel: 'ThFormField', skipTraversal: true, canRequestFocus: false);
  late final _reg = ThFieldRegistration(context: () => mounted ? context : null, focus: _focusFirst);
  ThFormController? _controller;
  String? _name;
  VoidCallback? _unregister;
  TextEditingController? _text;

  void _focusFirst() => _focus.traversalDescendants.firstOrNull?.requestFocus();

  List<ThRule> get _rules => widget.required && !widget.rules.any((r) => r.required)
      ? [const ThRule(required: true), ...widget.rules]
      : widget.rules;

  void _bind(ThFormController? controller, String? name) {
    if (controller == _controller && name == _name) return;
    _unregister?.call();
    _controller?.removeListener(_syncText);
    _controller = controller;
    _name = name;
    _unregister = controller != null && name != null ? controller.register(name, _reg) : null;
    if (controller != null && name != null) {
      controller.seed(name, widget.initialValue);
      controller.addListener(_syncText);
    }
  }

  /// Keeps [_text] equal to the form's value when it changes from outside.
  void _syncText() {
    final text = _text;
    final name = _name;
    if (text == null || name == null) return;
    final value = '${_controller?.getValue(name) ?? ''}';
    if (text.text != value) text.text = value;
  }

  TextEditingController _textController() {
    final name = _name;
    return _text ??= TextEditingController(text: name == null ? '' : '${_controller?.getValue(name) ?? ''}');
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _bind(ThFormScope.maybeOf(context)?.controller, widget.name);
  }

  @override
  void didUpdateWidget(ThFormField<T> old) {
    super.didUpdateWidget(old);
    _bind(_controller, widget.name);
  }

  @override
  void dispose() {
    _unregister?.call();
    _controller?.removeListener(_syncText);
    _focus.dispose();
    _text?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    _reg
      ..label = widget.label
      ..rules = _rules
      ..validateOn = widget.validateOn
      ..dependencies = widget.dependencies;
    final controller = _controller;
    return controller == null || _name == null
        ? _build(context, null)
        : ListenableBuilder(listenable: controller, builder: (context, _) => _build(context, controller));
  }

  Widget _build(BuildContext context, ThFormController? controller) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final scope = ThFormScope.maybeOf(context);
    final name = _name;
    final layout = scope?.layout ?? ThFormLayout.vertical;
    final required = widget.required || widget.rules.any((r) => r.required);
    final enabled = widget.enabled ?? scope?.enabled ?? true;
    final readOnly = widget.readOnly ?? scope?.readOnly ?? false;
    final error = widget.error ?? (name == null ? null : controller?.errorOf(name));
    final validating = name != null && (controller?.isValidating(name) ?? false);
    final label = widget.label;

    var messages = widget.messages ?? ThFormMessages.control;
    Widget control;
    if (widget.builder case final build?) {
      final raw = name == null ? null : controller?.getValue(name);
      final state = ThFieldState<T>._(
        _textController,
        value: raw is T ? raw : null,
        onChanged: !enabled || readOnly || controller == null || name == null
            ? null
            : (v) => controller.setValue(name, v),
        label: label ?? '',
        hideLabel: label != null,
        hint: widget.hint,
        error: error,
        required: required,
        enabled: enabled,
        readOnly: readOnly,
        validating: validating,
      );
      control = build(context, state);
      if (widget.messages == null && (control is ThCheckbox || control is ThSwitch)) messages = ThFormMessages.field;
    } else {
      control = widget.child!;
    }

    final markStyle = th.text.label;
    final mark = switch (scope?.requiredMark ?? ThRequiredMark.required) {
      ThRequiredMark.hidden => null,
      ThRequiredMark.required when required => WidgetSpan(
        alignment: PlaceholderAlignment.baseline,
        baseline: TextBaseline.alphabetic,
        child: Padding(
          padding: const EdgeInsetsDirectional.only(start: Sp.x1 / 2),
          child: Text('*', style: markStyle.copyWith(color: c.danger)),
        ),
      ),
      ThRequiredMark.optional when !required => TextSpan(
        text: ' ${s.formOptional}',
        style: markStyle.copyWith(color: c.inkFaint, fontWeight: th.text.body.fontWeight),
      ),
      _ => null,
    };

    final labelRow = label == null
        ? null
        : Row(
            mainAxisSize: MainAxisSize.min,
            spacing: Sp.x1,
            children: [
              Flexible(
                // The control keeps the label as its accessible name; this
                // copy is what sighted users see and tap.
                child: ExcludeSemantics(
                  child: GestureDetector(
                    onTap: enabled ? _focusFirst : null,
                    child: Text.rich(TextSpan(text: label, style: markStyle, children: [?mark])),
                  ),
                ),
              ),
              if (widget.tooltip case final tip?) _FieldTooltip(label: label, message: tip),
            ],
          );

    final below = <Widget>[
      if (messages == ThFormMessages.field) FieldBelow(hint: widget.hint, error: error),
      if (validating)
        Padding(
          padding: const EdgeInsets.only(top: Sp.x1 + Sp.x1 / 2),
          child: Semantics(
            liveRegion: true,
            child: Row(
              spacing: Sp.x2,
              children: [
                ThSpinner(size: ThSpinnerSize.sm, label: null, color: c.inkFaint),
                Flexible(
                  child: Text(s.formValidating, style: th.text.small.copyWith(color: c.inkFaint)),
                ),
              ],
            ),
          ),
        ),
      if (widget.extra case final extra?)
        Padding(
          padding: const EdgeInsets.only(top: Sp.x1 + Sp.x1 / 2),
          child: Text(extra, style: th.text.small.copyWith(color: c.inkFaint)),
        ),
    ];

    Widget body = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [control, ...below],
    );
    if (!enabled) body = IgnorePointer(child: body);
    body = Focus(
      focusNode: _focus,
      onFocusChange: (has) {
        if (!has && name != null) controller?.blur(name);
      },
      child: body,
    );

    final wide = ThScreen.of(MediaQuery.sizeOf(context).width) != ThScreen.base;
    if (layout == ThFormLayout.horizontal && wide) {
      final span = scope?.labelSpan ?? 4;
      return Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            flex: span,
            child: Padding(
              padding: const EdgeInsetsDirectional.only(end: Sp.x4),
              child: ConstrainedBox(
                constraints: BoxConstraints(minHeight: th.sizes.controlMd),
                child: Align(alignment: AlignmentDirectional.centerStart, child: labelRow),
              ),
            ),
          ),
          Expanded(flex: thGridColumns - span, child: body),
        ],
      );
    }
    if (layout == ThFormLayout.inline) {
      return Row(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: Sp.x2,
        children: [
          if (labelRow != null)
            ConstrainedBox(
              constraints: BoxConstraints(minHeight: th.sizes.controlMd),
              child: Align(widthFactor: 1, alignment: AlignmentDirectional.centerStart, child: labelRow),
            ),
          SizedBox(width: widget.inlineWidth, child: body),
        ],
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (labelRow != null)
          Padding(
            padding: const EdgeInsets.only(bottom: Sp.x2),
            child: Align(alignment: AlignmentDirectional.centerStart, child: labelRow),
          ),
        body,
      ],
    );
  }
}

/// The (i) after a label: a tap, long press or hover shows the explanation.
class _FieldTooltip extends StatefulWidget {
  const _FieldTooltip({required this.label, required this.message});

  final String label;
  final String message;

  @override
  State<_FieldTooltip> createState() => _FieldTooltipState();
}

class _FieldTooltipState extends State<_FieldTooltip> {
  final _tip = GlobalKey<m.TooltipState>();

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return m.Tooltip(
      key: _tip,
      message: widget.message,
      excludeFromSemantics: true,
      triggerMode: m.TooltipTriggerMode.manual,
      decoration: BoxDecoration(color: c.ink, borderRadius: BorderRadius.circular(ThRadius.md)),
      textStyle: th.text.small.copyWith(color: c.paper),
      padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x2),
      child: HitInflate(
        child: Pressable(
          onPressed: () => _tip.currentState?.ensureTooltipVisible(),
          semantics: SemanticsProperties(
            button: true,
            label: thFormat(th.strings.formMoreInfo, {'label': widget.label}),
            hint: widget.message,
          ),
          builder: (context, s) => FocusRing(
            visible: s.focused,
            radius: ThRadius.pill,
            circle: true,
            child: Icon(ThIcons.info, size: ThSize.iconSm, color: s.hovered || s.pressed ? c.ink : c.inkFaint),
          ),
        ),
      ),
    );
  }
}

/// The buttons row of a form, lined up with the controls (beside the label
/// column in a horizontal form).
class ThFormActions extends StatelessWidget {
  const ThFormActions({required this.children, super.key});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final scope = ThFormScope.maybeOf(context);
    final row = Wrap(
      spacing: Sp.x2,
      runSpacing: Sp.x2,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: children,
    );
    final wide = ThScreen.of(MediaQuery.sizeOf(context).width) != ThScreen.base;
    if (scope?.layout != ThFormLayout.horizontal || !wide) return row;
    return Row(
      children: [
        Spacer(flex: scope!.labelSpan),
        Expanded(flex: thGridColumns - scope.labelSpan, child: row),
      ],
    );
  }
}

/// Rebuilds [builder] with the value of [name] whenever it changes — for
/// fields that show or change with another field. React `useWatch`.
class ThFormWatch<T> extends StatelessWidget {
  const ThFormWatch({required this.name, required this.builder, this.controller, super.key});

  final String name;

  /// Null: the nearest [ThForm]'s.
  final ThFormController? controller;
  final Widget Function(BuildContext context, T? value) builder;

  @override
  Widget build(BuildContext context) {
    final c = controller ?? ThForm.controllerOf(context);
    if (c == null) return builder(context, null);
    return ListenableBuilder(
      listenable: c,
      builder: (context, _) {
        final v = c.getValue(name);
        return builder(context, v is T ? v : null);
      },
    );
  }
}
