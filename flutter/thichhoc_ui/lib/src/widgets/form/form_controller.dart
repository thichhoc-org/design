import 'dart:async';

import 'package:flutter/foundation.dart' show mergeSort;
import 'package:flutter/widgets.dart';

import '../../strings.dart';
import '../../tokens.g.dart';

// Form state for ThForm, ThFormField and ThFormList: values, rules, errors,
// touched fields and submits. React's form-store.ts mirrors it, rule for rule;
// why it is our own and not Flutter's Form: docs/architecture.md ("Forms").

/// A form's values. [ThFormList] rows are lists inside it; a field's name is
/// a dotted path into it (`'students.0.name'`).
typedef ThFormValues = Map<String, Object?>;

/// Your own check: the error message, or null when the value is fine. A
/// [Future] makes it async — async rules run when a field is left and on
/// submit, not on every keystroke.
typedef ThValidator = FutureOr<String?> Function(Object? value, ThFormValues values);

/// When a field checks itself. Once it shows an error — or after the first
/// submit — it re-checks on every change, so the error goes away as soon as
/// it is fixed. React `ValidateOn`.
enum ThValidateOn {
  /// When focus leaves the field. The default.
  blur,

  /// On every change.
  change,

  /// Only on submit.
  submit,
}

/// The built-in format checks of a [ThRule].
enum ThRuleType {
  /// An e-mail address.
  email,

  /// An http(s) link.
  url,

  /// A number (a numeric string counts).
  number,

  /// A whole number.
  integer,
}

/// One validation rule. The checks run in this order and stop at the first
/// failure: [required], then — only when there is a value — [type], [min],
/// [max], [pattern], then [validator]. [message] replaces the built-in
/// Vietnamese message; `{label}`, `{min}` and `{max}` are filled in. React
/// `Rule`.
@immutable
class ThRule {
  const ThRule({
    this.required = false,
    this.whitespace = false,
    this.min,
    this.max,
    this.pattern,
    this.type,
    this.validator,
    this.message,
  });

  /// Empty fails: null, `''`, an empty list, an unticked checkbox (`false`).
  final bool required;

  /// With [required]: text of only spaces counts as empty.
  final bool whitespace;

  /// Text: characters. Number: the value. List: items.
  final num? min;

  /// Text: characters. Number: the value. List: items.
  final num? max;
  final RegExp? pattern;
  final ThRuleType? type;
  final ThValidator? validator;
  final String? message;
}

/// One failing field, in page order.
@immutable
class ThFormError {
  const ThFormError({required this.name, required this.message, this.label});

  final String name;
  final String? label;
  final String message;

  @override
  bool operator ==(Object other) =>
      other is ThFormError && other.name == name && other.label == label && other.message == message;

  @override
  int get hashCode => Object.hash(name, label, message);

  @override
  String toString() => 'ThFormError($name: $message)';
}

/// What [thCheckRules] found: an [error], or — when a validator is async —
/// the [pending] answers.
@immutable
class ThRuleCheck {
  const ThRuleCheck({this.error, this.pending = const []});

  final String? error;
  final List<Future<String?>> pending;
}

/// Whether [value] counts as empty for [ThRule.required].
bool thIsEmpty(Object? value, {bool whitespace = false}) => switch (value) {
  null || false => true,
  final String s => (whitespace ? s.trim() : s).isEmpty,
  final Iterable<Object?> l => l.isEmpty,
  final Map<Object?, Object?> m => m.isEmpty,
  _ => false,
};

final _email = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

bool _isUrl(String text) {
  final uri = Uri.tryParse(text);
  return uri != null && (uri.scheme == 'http' || uri.scheme == 'https') && uri.host.isNotEmpty;
}

/// Runs [rules] on [value] — the same table as React's `checkRules`.
ThRuleCheck thCheckRules(Object? value, List<ThRule> rules, String? label, ThFormValues values, ThStrings s) {
  String msg(ThRule rule, String template, [Map<String, Object> extra = const {}]) =>
      thFormat(rule.message ?? template, {'label': label ?? s.formThisField, ...extra});
  final pending = <Future<String?>>[];
  for (final rule in rules) {
    final empty = thIsEmpty(value, whitespace: rule.whitespace);
    if (rule.required && empty) return ThRuleCheck(error: msg(rule, s.formRequired));
    if (!empty) {
      if (rule.type case final type?) {
        final n = value is num ? value : (value is String ? num.tryParse(value.trim()) : null);
        final bad = switch (type) {
          ThRuleType.email => !(value is String && _email.hasMatch(value.trim())),
          ThRuleType.url => !(value is String && _isUrl(value.trim())),
          ThRuleType.number => n == null || !n.isFinite,
          ThRuleType.integer => n == null || n != n.truncate(),
        };
        if (bad) {
          final t = switch (type) {
            ThRuleType.email => s.formEmail,
            ThRuleType.url => s.formUrl,
            ThRuleType.number => s.formNumber,
            ThRuleType.integer => s.formInteger,
          };
          return ThRuleCheck(error: msg(rule, t));
        }
      }
      if (rule.min != null || rule.max != null) {
        final (num size, String few, String many) = switch (value) {
          final num v => (v, s.formMinValue, s.formMaxValue),
          final Iterable<Object?> l => (l.length, s.formMinItems, s.formMaxItems),
          _ => ('$value'.runes.length, s.formTooShort, s.formTooLong),
        };
        if (rule.min case final min? when size < min) return ThRuleCheck(error: msg(rule, few, {'min': min}));
        if (rule.max case final max? when size > max) return ThRuleCheck(error: msg(rule, many, {'max': max}));
      }
      if (rule.pattern case final p? when !p.hasMatch('$value')) return ThRuleCheck(error: msg(rule, s.formPattern));
    }
    if (rule.validator case final v?) {
      final out = v(value, values);
      if (out is Future<String?>) {
        pending.add(out.then((m) => m == null ? null : thFormat(m, {'label': label ?? s.formThisField})));
      } else if (out != null) {
        return ThRuleCheck(error: msg(ThRule(message: out), out));
      }
    }
  }
  return ThRuleCheck(pending: pending);
}

List<String> _keys(String name) => name.split('.');

Object? _at(List<Object?> list, int? i) => i != null && i >= 0 && i < list.length ? list[i] : null;

/// The value at [name] in [values] (`'students.0.name'`).
Object? thGetPath(Object? values, String name) {
  Object? cur = values;
  for (final key in _keys(name)) {
    cur = switch (cur) {
      final Map<Object?, Object?> m => m[key],
      final List<Object?> l => _at(l, int.tryParse(key)),
      _ => null,
    };
    if (cur == null) return null;
  }
  return cur;
}

/// A copy of [values] with [name] set, copying only the maps and lists along
/// the path. A number key makes a list.
ThFormValues thSetPath(ThFormValues values, String name, Object? value) {
  final keys = _keys(name);
  Object? set(Object? cur, int i) {
    final key = keys[i];
    final index = int.tryParse(key);
    if (cur is List<Object?> || (cur == null && index != null)) {
      final list = [...?(cur as List<Object?>?)];
      final at = index ?? 0;
      while (list.length <= at) {
        list.add(null);
      }
      list[at] = i == keys.length - 1 ? value : set(list[at], i + 1);
      return list;
    }
    final map = <String, Object?>{...?(cur as Map<String, Object?>?)};
    map[key] = i == keys.length - 1 ? value : set(map[key], i + 1);
    return map;
  }

  return set(values, 0)! as ThFormValues;
}

bool _within(String a, String b) => a == b || a.startsWith('$b.');

/// What a field registers with its controller.
class ThFieldRegistration {
  ThFieldRegistration({required this.context, required this.focus});

  String? label;
  List<ThRule> rules = const [];
  ThValidateOn? validateOn;
  List<String>? dependencies;

  /// The field's element: for page order and scrolling to it.
  final BuildContext? Function() context;

  /// Focuses the field's control.
  final VoidCallback focus;
}

/// The state behind one [ThForm]: values, errors, touched fields, submits.
/// Make one to read or set values from outside and pass it to
/// [ThForm.controller]; a ThForm without one keeps its own. React `useForm()`.
class ThFormController extends ChangeNotifier {
  ThFormController({ThFormValues? initialValues})
    : _initial = initialValues ?? const {},
      _values = initialValues ?? const {};

  ThFormValues _initial;
  ThFormValues _values;
  final Map<String, String> _errors = {};
  final Set<String> _validating = {};
  final Set<String> _touched = {};
  final Map<String, int> _seq = {};
  final Map<String, List<ThFieldRegistration>> _fields = {};
  bool _submitting = false;
  int _submitCount = 0;
  int _resetCount = 0;
  bool _disposed = false;

  /// Set by [ThForm] on every build.
  ThStrings strings = ThStrings.vi;
  ThValidateOn validateOn = ThValidateOn.blur;
  FutureOr<void> Function(ThFormValues values)? onSubmit;
  ValueChanged<List<ThFormError>>? onSubmitFailed;
  void Function(String name, Object? value, ThFormValues values)? onValuesChanged;
  bool scrollToFirstError = true;

  /// While [onSubmit] runs.
  bool get submitting => _submitting;
  int get submitCount => _submitCount;

  /// Bumped by [reset]; fields rebuild their controls from the values.
  int get resetCount => _resetCount;

  void _changed() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }

  /// Takes [ThForm.initialValues] once, when the form has none yet.
  void init(ThFormValues? values) {
    if (values == null || _values.isNotEmpty || _initial.isNotEmpty) return;
    _initial = _values = values;
  }

  /// Gives [name] a starting value when the form has none for it.
  void seed(String name, Object? value) {
    if (value == null || thGetPath(_values, name) != null) return;
    _values = thSetPath(_values, name, value);
    _initial = thSetPath(_initial, name, value);
  }

  // ---- registration ---------------------------------------------------------------

  /// Registers a field; the returned callback unregisters it.
  VoidCallback register(String name, ThFieldRegistration reg) {
    (_fields[name] ??= []).add(reg);
    return () {
      final list = _fields[name];
      list?.remove(reg);
      if (list != null && list.isEmpty) {
        _fields.remove(name);
        // A field that left the screen no longer blocks the submit. A beat
        // later: a ThFormList row that moved re-registers under its new name.
        scheduleMicrotask(() {
          if (_fields.containsKey(name)) return;
          final had = _errors.remove(name) != null;
          if (_validating.remove(name) || had) _changed();
        });
      }
    };
  }

  ThFieldRegistration? _reg(String name) => _fields[name]?.lastOrNull;

  /// Field names in page order (top to bottom, then start to end).
  List<String> _ordered(Iterable<String> names) {
    Offset? at(String n) {
      final box = _reg(n)?.context()?.findRenderObject();
      return box is RenderBox && box.attached ? box.localToGlobal(Offset.zero) : null;
    }

    final list = names.map((n) => (n, at(n))).toList();
    mergeSort(
      list,
      compare: (a, b) {
        final (pa, pb) = (a.$2, b.$2);
        if (pa == null || pb == null) return 0;
        final dy = pa.dy.compareTo(pb.dy);
        return dy != 0 ? dy : pa.dx.compareTo(pb.dx);
      },
    );
    return [for (final (n, _) in list) n];
  }

  // ---- values -------------------------------------------------------------------------

  Object? getValue(String name) => thGetPath(_values, name);

  /// Every value; with [registeredOnly], only those of fields on screen (what
  /// [ThForm.onSubmit] receives).
  ThFormValues getValues({bool registeredOnly = false}) {
    if (!registeredOnly) return _values;
    final names = _fields.keys.toList()..sort();
    ThFormValues out = {};
    for (final n in names) {
      if (names.any((o) => o != n && _within(n, o))) continue;
      out = thSetPath(out, n, getValue(n));
    }
    return out;
  }

  /// Sets a value as if the user changed it (re-checks it once it shows an
  /// error, and the fields that depend on it).
  void setValue(String name, Object? value) {
    _values = thSetPath(_values, name, value);
    _errors.remove(name);
    _changed();
    onValuesChanged?.call(name, value, _values);
    final mode = _reg(name)?.validateOn ?? validateOn;
    if (mode == ThValidateOn.change || _shown(name)) {
      unawaited(validateField(name, withAsync: mode == ThValidateOn.change));
    }
    for (final MapEntry(key: other, value: regs) in _fields.entries.toList()) {
      if (other != name &&
          regs.any((r) => r.dependencies?.any((d) => _within(name, d) || _within(d, name)) ?? false) &&
          _shown(other)) {
        unawaited(validateField(other, withAsync: false));
      }
    }
  }

  /// Merges values in (from a server, say) without checking them.
  void setValues(ThFormValues values) {
    for (final MapEntry(:key, :value) in values.entries) {
      _values = thSetPath(_values, key, value);
    }
    _changed();
  }

  bool _shown(String name) => _errors.containsKey(name) || _touched.contains(name) || _submitCount > 0;

  /// Focus left the field.
  void blur(String name) {
    _touched.add(name);
    final mode = _reg(name)?.validateOn ?? validateOn;
    if (mode != ThValidateOn.submit || _submitCount > 0) unawaited(validateField(name));
  }

  // ---- errors -------------------------------------------------------------------------

  /// Shows an error from elsewhere (the server said the e-mail is taken);
  /// cleared when the value changes.
  void setError(String name, String? message) {
    if (message == null) {
      _errors.remove(name);
    } else {
      _errors[name] = message;
    }
    _changed();
  }

  String? errorOf(String name) => _errors[name];

  /// An async rule of [name] is running.
  bool isValidating(String name) => _validating.contains(name);

  /// Errors in page order.
  List<ThFormError> get errors => [
    for (final n in _ordered(_errors.keys)) ThFormError(name: n, label: _reg(n)?.label, message: _errors[n]!),
  ];

  /// Runs [name]'s rules. [withAsync] false skips async rules (typing) and
  /// leaves the field free of their errors.
  Future<String?> validateField(String name, {bool withAsync = true}) async {
    final reg = _reg(name);
    if (reg == null) return null;
    final n = (_seq[name] ?? 0) + 1;
    _seq[name] = n;
    final check = thCheckRules(getValue(name), reg.rules, reg.label, _values, strings);
    var error = check.error;
    if (error == null && check.pending.isNotEmpty && withAsync) {
      _validating.add(name);
      _changed();
      try {
        error = (await Future.wait(check.pending)).nonNulls.firstOrNull;
      } on Object catch (e) {
        error = '$e';
      }
      if (_seq[name] != n || _disposed) return _errors[name]; // a newer check took over
    }
    final was = _validating.remove(name);
    final before = _errors[name];
    if (error == null) {
      _errors.remove(name);
    } else {
      _errors[name] = error;
    }
    if (before != error || was) _changed();
    return error;
  }

  /// Checks the named fields, or every field on screen.
  Future<List<ThFormError>> validate([List<String>? names]) async {
    final targets = names ?? _fields.keys.toList();
    await Future.wait(targets.map(validateField));
    return errors.where((e) => targets.contains(e.name)).toList();
  }

  // ---- submit and reset ---------------------------------------------------------------

  /// What a submit button calls: check everything, then run [onSubmit] or
  /// [onSubmitFailed] (and scroll to the first error).
  Future<void> submit() async {
    if (_submitting) return;
    _submitCount++;
    _touched.addAll(_fields.keys);
    _changed();
    final errs = await validate();
    if (errs.isNotEmpty) {
      onSubmitFailed?.call(errs);
      if (scrollToFirstError) focusField(errs.first.name);
      return;
    }
    _submitting = true;
    _changed();
    try {
      await onSubmit?.call(getValues(registeredOnly: true));
    } finally {
      _submitting = false;
      _changed();
    }
  }

  /// Back to the initial values (or [values], which become the new initial
  /// ones); errors and touched fields cleared.
  void reset([ThFormValues? values]) {
    if (values != null) _initial = values;
    _values = _initial;
    _errors.clear();
    _touched.clear();
    _validating.clear();
    _seq.clear();
    _submitCount = 0;
    _resetCount++;
    _changed();
  }

  /// Scrolls to [name] — the first failing field when null — and focuses
  /// its control.
  void focusField([String? name]) {
    final target = name ?? errors.firstOrNull?.name;
    final reg = target == null ? null : _reg(target);
    if (reg == null) return;
    final ctx = reg.context();
    if (ctx != null && ctx.mounted) {
      final reduce = MediaQuery.maybeDisableAnimationsOf(ctx) ?? false;
      unawaited(
        Scrollable.ensureVisible(
          ctx,
          alignment: .5,
          duration: reduce ? Duration.zero : ThMotion.durationSlow,
          curve: ThMotion.easeStandard,
        ),
      );
    }
    reg.focus();
  }

  // ---- lists --------------------------------------------------------------------------

  /// Applies a row operation to the list at [name] and moves the rows'
  /// errors and touched marks with them. [map] gives a row's new index, or -1
  /// for a removed row.
  void listChange(String name, List<Object?> next, int Function(int old) map) {
    final prefix = '$name.';
    String? remap(String key) {
      if (!key.startsWith(prefix)) return key;
      final rest = key.substring(prefix.length).split('.');
      final to = map(int.parse(rest.first));
      return to < 0 ? null : [name, '$to', ...rest.skip(1)].join('.');
    }

    final errs = Map.of(_errors);
    _errors
      ..clear()
      ..addEntries(
        errs.entries.map((e) => (remap(e.key), e.value)).where((e) => e.$1 != null).map((e) => MapEntry(e.$1!, e.$2)),
      );
    final touched = _touched.map(remap).nonNulls.toSet();
    _touched
      ..clear()
      ..addAll(touched);
    _values = thSetPath(_values, name, next);
    _changed();
    onValuesChanged?.call(name, next, _values);
    if (_shown(name)) unawaited(validateField(name, withAsync: false));
  }
}
