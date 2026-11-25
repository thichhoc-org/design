import 'package:flutter/semantics.dart';

import 'dart:math' as math;

import 'package:flutter/foundation.dart' show listEquals;
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// One choice of a [ThSelect].
@immutable
class ThSelectOption<T> {
  const ThSelectOption({required this.value, required this.label, this.enabled = true});

  final T value;
  final String label;

  /// false → shown dimmed, cannot be picked.
  final bool enabled;

  @override
  bool operator ==(Object other) =>
      other is ThSelectOption<T> && other.value == value && other.label == label && other.enabled == enabled;

  @override
  int get hashCode => Object.hash(value, label, enabled);
}

/// A labelled field that opens a menu of [options] anchored under it (above
/// when there is no room below). Looks like [ThTextField]: [label] above,
/// [hint] or [error] below.
///
/// Keyboard: Enter / Space / arrows open it, the picked (or first) option
/// takes focus, Esc or a tap outside closes it and returns focus to the field.
/// The menu closes by itself when the field is disabled or the options change.
class ThSelect<T> extends StatefulWidget {
  const ThSelect({
    required this.label,
    required this.options,
    required this.value,
    required this.onChanged,
    this.placeholder,
    this.hint,
    this.error,
    this.hideLabel = false,
    super.key,
  });

  final String label;

  /// Keep [label] for screen readers only (a [ThFormField] draws it).
  final bool hideLabel;

  final List<ThSelectOption<T>> options;

  /// The picked value; null shows [placeholder].
  final T? value;

  /// null → disabled.
  final ValueChanged<T>? onChanged;
  final String? placeholder;
  final String? hint;

  /// Replaces [hint], turns the border danger and is announced.
  final String? error;

  @override
  State<ThSelect<T>> createState() => _ThSelectState<T>();
}

/// Tallest the menu grows before it scrolls: six and a half rows, so a cut-off
/// row says "there is more".
const double _menuMaxHeight = ThSize.hit * 6.5;

class _ThSelectState<T> extends State<ThSelect<T>> {
  final _overlay = OverlayPortalController();
  final _link = LayerLink();
  final _fieldFocus = FocusNode(debugLabel: 'ThSelect');
  final _tapGroup = Object();
  final _fieldKey = GlobalKey();
  bool _closing = false;
  bool _up = false;
  double _width = 0;

  bool get _open => _overlay.isShowing;
  bool get _enabled => widget.onChanged != null;

  @override
  void dispose() {
    _fieldFocus.dispose();
    super.dispose();
  }

  ThSelectOption<T>? get _current {
    for (final o in widget.options) {
      if (o.value == widget.value) return o;
    }
    return null;
  }

  @override
  void didUpdateWidget(ThSelect<T> old) {
    super.didUpdateWidget(old);
    // Disabled or new options while open: close so a stale option cannot be
    // picked. The overlay cannot be hidden during build — blank it now, close
    // after the frame.
    if (_open && !_closing && (!_enabled || !listEquals(old.options, widget.options))) {
      _closing = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _closing = false;
        _close(refocus: _enabled);
      });
    }
  }

  void _measure() {
    final box = _fieldKey.currentContext?.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return;
    final top = box.localToGlobal(Offset.zero).dy;
    final bottom = top + box.size.height;
    final screen = MediaQuery.sizeOf(context).height;
    final need = math.min(_menuMaxHeight, widget.options.length * ThSize.hit + Sp.x2) + Sp.x2;
    _up = bottom + need > screen && top - need > 0;
    _width = box.size.width;
  }

  void _show() {
    if (!_enabled || _open) return;
    _measure();
    setState(_overlay.show);
  }

  void _close({bool refocus = true}) {
    if (!_open) return;
    setState(_overlay.hide);
    if (refocus) _fieldFocus.requestFocus();
  }

  void _toggle() => _open ? _close() : _show();

  void _pick(ThSelectOption<T> o) {
    _close();
    if (o.value != widget.value) widget.onChanged?.call(o.value);
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final text = th.text;
    final current = _current;
    final hasError = widget.error != null;

    final trigger = Pressable(
      onPressed: _enabled ? _toggle : null,
      focusNode: _fieldFocus,
      semantics: SemanticsProperties(
        button: true,
        label: widget.label,
        value: current?.label ?? widget.placeholder,
        hint: widget.error,
      ),
      builder: (context, s) {
        final edge = !s.enabled
            ? c.rule
            : hasError
            ? c.danger
            : (_open || s.focused ? c.accent : c.ruleStrong);
        return FocusRing(
          visible: s.focused,
          radius: ThRadius.md,
          child: AnimatedContainer(
            duration: th.duration(ThMotion.durationFast),
            constraints: BoxConstraints(minHeight: th.sizes.controlMd),
            padding: EdgeInsets.symmetric(horizontal: Sp.x3, vertical: thFieldPadY(th)),
            decoration: BoxDecoration(
              color: s.enabled ? c.paperCard : c.paperShade,
              borderRadius: BorderRadius.circular(ThRadius.md),
              border: Border.all(color: edge, width: Th.border),
            ),
            child: Row(
              spacing: Sp.x2,
              children: [
                Expanded(
                  child: Text(
                    current?.label ?? widget.placeholder ?? '',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: text.body.copyWith(color: current == null || !s.enabled ? c.inkFaint : c.ink),
                  ),
                ),
                AnimatedRotation(
                  turns: _open ? .5 : 0,
                  duration: th.duration(ThMotion.durationFast),
                  child: Icon(ThIcons.chevronDown, size: ThSize.icon, color: _open ? c.accent : c.inkFaint),
                ),
              ],
            ),
          ),
        );
      },
    );

    final field = Shortcuts(
      shortcuts: const {
        SingleActivator(LogicalKeyboardKey.arrowDown): ActivateIntent(),
        SingleActivator(LogicalKeyboardKey.arrowUp): ActivateIntent(),
      },
      child: CallbackShortcuts(
        bindings: {const SingleActivator(LogicalKeyboardKey.escape): _close},
        child: TapRegion(
          groupId: _tapGroup,
          child: CompositedTransformTarget(
            key: _fieldKey,
            link: _link,
            child: OverlayPortal(controller: _overlay, overlayChildBuilder: _menu, child: trigger),
          ),
        ),
      ),
    );

    final below = widget.error ?? widget.hint;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        // The field already carries the label for screen readers.
        // A tap on the label opens the menu, like a web <label>.
        if (!widget.hideLabel)
          ExcludeSemantics(
            child: GestureDetector(
              onTap: _enabled ? _show : null,
              child: Padding(
                padding: const EdgeInsets.only(bottom: Sp.x2),
                child: Text(widget.label, style: text.label),
              ),
            ),
          ),
        field,
        if (below != null)
          Padding(
            padding: const EdgeInsets.only(top: Sp.x1 + Sp.x1 / 2),
            child: Semantics(
              liveRegion: hasError,
              child: Text(below, style: text.small.copyWith(color: hasError ? c.danger : c.inkFaint)),
            ),
          ),
      ],
    );
  }

  Widget _menu(BuildContext context) {
    if (_closing) return const SizedBox.shrink();
    final th = context.th;
    final c = th.colors;
    final enabled = widget.options.where((o) => o.enabled);
    final focusFirst = enabled.where((o) => o.value == widget.value).followedBy(enabled).firstOrNull;
    return CompositedTransformFollower(
      link: _link,
      showWhenUnlinked: false,
      targetAnchor: _up ? Alignment.topLeft : Alignment.bottomLeft,
      followerAnchor: _up ? Alignment.bottomLeft : Alignment.topLeft,
      offset: Offset(0, _up ? -Sp.x1 : Sp.x1),
      child: Align(
        alignment: _up ? Alignment.bottomLeft : Alignment.topLeft,
        child: TapRegion(
          groupId: _tapGroup,
          onTapOutside: (_) => _close(refocus: false),
          child: CallbackShortcuts(
            bindings: {const SingleActivator(LogicalKeyboardKey.escape): _close},
            child: FocusScope(
              child: Container(
                width: _width,
                constraints: const BoxConstraints(maxHeight: _menuMaxHeight),
                padding: const EdgeInsets.all(Sp.x1),
                decoration: BoxDecoration(
                  color: c.paperCard,
                  borderRadius: BorderRadius.circular(ThRadius.md),
                  border: Border.all(color: c.rule, width: Th.border),
                  boxShadow: thShadow(2, dark: th.isDark),
                ),
                child: Semantics(
                  explicitChildNodes: true,
                  label: widget.label,
                  child: SingleChildScrollView(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        for (final o in widget.options)
                          _Option(
                            label: o.label,
                            selected: o.value == widget.value,
                            autofocus: identical(o, focusFirst),
                            onTap: o.enabled ? () => _pick(o) : null,
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Option extends StatelessWidget {
  const _Option({required this.label, required this.selected, required this.autofocus, required this.onTap});

  final String label;
  final bool selected;
  final bool autofocus;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Pressable(
      onPressed: onTap,
      autofocus: autofocus && onTap != null,
      semantics: SemanticsProperties(button: true, selected: selected, label: label),
      builder: (context, s) => Opacity(
        opacity: s.enabled ? 1 : Th.disabledOpacity,
        child: Container(
          constraints: const BoxConstraints(minHeight: ThSize.hit),
          padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x2),
          decoration: BoxDecoration(
            color: s.enabled && (s.hovered || s.focused || s.pressed) ? c.paperShade : null,
            borderRadius: BorderRadius.circular(ThRadius.sm),
          ),
          child: Row(
            spacing: Sp.x2,
            children: [
              Expanded(
                child: Text(
                  label,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: th.text.body.copyWith(
                    fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
                    color: selected ? c.accent : c.ink,
                  ),
                ),
              ),
              Opacity(
                opacity: selected ? 1 : 0,
                child: Icon(ThIcons.check, size: ThSize.icon, color: c.accent),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
