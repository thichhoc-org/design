import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'text_field.dart';

/// One swatch of a [ThColorPicker]: the colour and its name, read by screen
/// readers ("Xanh lá").
@immutable
class ThColorPreset {
  const ThColorPreset(this.color, this.label);

  final Color color;
  final String label;
}

/// Pick a colour for a class, a tag or a label: [presets] from the palette
/// first, a free hex colour second ([allowCustom]). The presets are a radio
/// group (arrows move and pick); the picked swatch shows a check and a ring,
/// not colour alone. `onChanged` null → disabled.
/// Spec: docs/components/color-picker.md.
class ThColorPicker extends StatefulWidget {
  const ThColorPicker({
    required this.label,
    required this.value,
    required this.onChanged,
    this.presets,
    this.allowCustom = true,
    this.customLabel,
    this.hideLabel = false,
    this.hint,
    this.error,
    super.key,
  });

  /// Names the group; shown above the swatches unless [hideLabel].
  final String label;

  /// The picked colour; null = none.
  final Color? value;

  /// null → disabled.
  final ValueChanged<Color>? onChanged;

  /// Swatches; defaults to [ThColorPicker.palette].
  final List<ThColorPreset>? presets;

  /// Show the free colour row.
  final bool allowCustom;

  /// Heading of the free colour row; defaults to the `customColor` string.
  final String? customLabel;

  /// Keep [label] as the accessible name only.
  final bool hideLabel;

  /// Helper text under the picker.
  final String? hint;

  /// Replaces [hint], shows in danger and is announced.
  final String? error;

  /// The palette's own colours, light-scheme values, so a stored colour
  /// means the same on every surface. Read from tokens.
  static final List<ThColorPreset> palette = [
    ThColorPreset(ThColors.light.accent, 'Xanh ngọc'),
    ThColorPreset(ThColors.light.accentStrong, 'Xanh rêu'),
    ThColorPreset(ThColors.light.leaf, 'Xanh lá'),
    ThColorPreset(ThColors.light.success, 'Xanh lục'),
    ThColorPreset(ThColors.light.pollen, 'Vàng'),
    const ThColorPreset(ThBrand.gold, 'Vàng nghệ'),
    ThColorPreset(ThColors.light.warning, 'Nâu'),
    ThColorPreset(ThColors.light.danger, 'Đỏ'),
    ThColorPreset(ThColors.light.inkSoft, 'Xám'),
  ];

  /// `#rrggbb`, lower case (alpha dropped).
  static String toHex(Color color) => '#${(color.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';

  /// Parses `#rgb` / `#rrggbb` (the `#` optional, any case) into an opaque
  /// colour; null when it is not one.
  static Color? fromHex(String input) {
    var s = input.trim();
    if (s.startsWith('#')) s = s.substring(1);
    if (!RegExp(r'^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$').hasMatch(s)) return null;
    if (s.length == 3) s = s.split('').map((ch) => '$ch$ch').join();
    return Color(0xFF000000 | int.parse(s, radix: 16));
  }

  @override
  State<ThColorPicker> createState() => _ThColorPickerState();
}

class _ThColorPickerState extends State<ThColorPicker> {
  late final TextEditingController _hex = TextEditingController(
    text: widget.value == null ? '' : ThColorPicker.toHex(widget.value!),
  );
  final _hexFocus = FocusNode(debugLabel: 'ThColorPicker hex');
  final List<FocusNode> _nodes = [];
  bool _invalid = false;

  List<ThColorPreset> get _presets => widget.presets ?? ThColorPicker.palette;

  @override
  void initState() {
    super.initState();
    _hexFocus.addListener(_onHexFocus);
    _syncNodes();
  }

  @override
  void didUpdateWidget(ThColorPicker old) {
    super.didUpdateWidget(old);
    _syncNodes();
    final v = widget.value;
    if (v != old.value && !_hexFocus.hasFocus) {
      _hex.text = v == null ? '' : ThColorPicker.toHex(v);
      _invalid = false;
    }
  }

  void _syncNodes() {
    while (_nodes.length < _presets.length) {
      _nodes.add(FocusNode(debugLabel: 'ThColorPicker swatch'));
    }
    while (_nodes.length > _presets.length) {
      _nodes.removeLast().dispose();
    }
  }

  void _onHexFocus() {
    if (_hexFocus.hasFocus) return;
    // Leaving the field: show the error for a half-typed colour.
    setState(() => _invalid = _hex.text.trim().isNotEmpty && ThColorPicker.fromHex(_hex.text) == null);
  }

  @override
  void dispose() {
    _hexFocus.removeListener(_onHexFocus);
    _hexFocus.dispose();
    _hex.dispose();
    for (final n in _nodes) {
      n.dispose();
    }
    super.dispose();
  }

  bool _same(Color? a, Color b) => a != null && (a.toARGB32() & 0xFFFFFF) == (b.toARGB32() & 0xFFFFFF);

  void _pick(Color color) {
    if (!_same(widget.value, color)) widget.onChanged?.call(color);
  }

  void _onHexChanged(String text) {
    final color = ThColorPicker.fromHex(text);
    if (color != null) {
      if (_invalid) setState(() => _invalid = false);
      _pick(color);
    }
  }

  KeyEventResult _onKey(FocusNode _, KeyEvent e) {
    if (widget.onChanged == null || e is KeyUpEvent) return KeyEventResult.ignored;
    final current = _nodes.indexWhere((n) => n.hasFocus);
    if (current < 0) return KeyEventResult.ignored;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final k = e.logicalKey;
    final forward =
        k == LogicalKeyboardKey.arrowDown || k == (rtl ? LogicalKeyboardKey.arrowLeft : LogicalKeyboardKey.arrowRight);
    final back =
        k == LogicalKeyboardKey.arrowUp || k == (rtl ? LogicalKeyboardKey.arrowRight : LogicalKeyboardKey.arrowLeft);
    if (!forward && !back) return KeyEventResult.ignored;
    final n = _presets.length;
    final next = (current + (forward ? 1 : -1) + n) % n;
    _nodes[next].requestFocus();
    _pick(_presets[next].color);
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final enabled = widget.onChanged != null;
    final presets = _presets;
    final error = widget.error;
    final below = error ?? widget.hint;

    final swatches = Semantics(
      label: widget.label,
      hint: below,
      container: true,
      explicitChildNodes: true,
      child: Focus(
        canRequestFocus: false,
        skipTraversal: true,
        onKeyEvent: _onKey,
        child: Wrap(
          children: [
            for (var i = 0; i < presets.length; i++)
              _Swatch(
                preset: presets[i],
                selected: _same(widget.value, presets[i].color),
                focusNode: _nodes[i],
                onTap: enabled
                    ? () {
                        // As a web radio: a click also focuses it, so arrows continue from here.
                        _nodes[i].requestFocus();
                        _pick(presets[i].color);
                      }
                    : null,
              ),
          ],
        ),
      ),
    );

    final custom = widget.allowCustom
        ? Padding(
            padding: const EdgeInsets.only(top: Sp.x2),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: Sp.x3,
              children: [
                // "Màu khác", then a preview of the typed (or picked) colour, then the hex field; each
                // centred on the field's first line (the field's error may add a line below).
                SizedBox(
                  height: th.sizes.controlSm,
                  child: Center(
                    child: Text(
                      widget.customLabel ?? th.strings.customColor,
                      style: th.text.small.copyWith(color: c.inkSoft),
                    ),
                  ),
                ),
                SizedBox(
                  height: th.sizes.controlSm,
                  child: Center(
                    child: _Dot(color: ThColorPicker.fromHex(_hex.text) ?? widget.value, size: Sp.x6),
                  ),
                ),
                Expanded(
                  child: ThTextField(
                    label: th.strings.hexColor,
                    hideLabel: true,
                    size: ThFieldSize.sm,
                    controller: _hex,
                    focusNode: _hexFocus,
                    placeholder: '#2c6b66',
                    enabled: enabled,
                    maxLength: 7,
                    error: _invalid ? th.strings.invalidColor : null,
                    onChanged: (v) => setState(() => _onHexChanged(v)),
                  ),
                ),
              ],
            ),
          )
        : null;

    return Opacity(
      opacity: enabled ? 1 : Th.disabledOpacity,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (!widget.hideLabel)
            ExcludeSemantics(
              child: Padding(
                padding: const EdgeInsets.only(bottom: Sp.x1),
                child: Text(widget.label, style: th.text.label),
              ),
            ),
          swatches,
          ?custom,
          if (below != null)
            Padding(
              padding: const EdgeInsets.only(top: Sp.x1 + Sp.x1 / 2),
              child: ExcludeSemantics(
                excluding: error == null,
                child: Semantics(
                  liveRegion: error != null,
                  child: Text(below, style: th.text.small.copyWith(color: error != null ? c.danger : c.inkFaint)),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// A colour disc with a hairline `ruleStrong` edge, so pale colours stay
/// visible; an empty one (no colour) is drawn as the edge alone.
class _Dot extends StatelessWidget {
  const _Dot({required this.color, required this.size, this.child});

  final Color? color;
  final double size;
  final Widget? child;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(
      shape: BoxShape.circle,
      color: color,
      border: Border.all(color: context.th.colors.ruleStrong, width: Th.border),
    ),
    child: child,
  );
}

class _Swatch extends StatelessWidget {
  const _Swatch({required this.preset, required this.selected, required this.focusNode, required this.onTap});

  final ThColorPreset preset;
  final bool selected;
  final FocusNode focusNode;
  final VoidCallback? onTap;

  /// The ring around the picked swatch: a 2 px gap, then a 2 px ink ring.
  static const double _ring = Sp.x8 + 2 * (Th.borderStrong + Th.borderStrong);

  static double _contrast(Color a, Color b) {
    final la = a.computeLuminance();
    final lb = b.computeLuminance();
    return (la > lb ? la + .05 : lb + .05) / (la > lb ? lb + .05 : la + .05);
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final check = _contrast(c.onAccent, preset.color) >= _contrast(c.ink, preset.color) ? c.onAccent : c.ink;
    // The name on hover / long press; screen readers get it from the radio.
    return m.Tooltip(
      message: preset.label,
      excludeFromSemantics: true,
      child: Pressable(
        onPressed: onTap,
        focusNode: focusNode,
        semantics: SemanticsProperties(checked: selected, inMutuallyExclusiveGroup: true, label: preset.label),
        builder: (context, s) => SizedBox.square(
          dimension: ThSize.hit,
          child: Center(
            child: FocusRing(
              visible: s.focused,
              radius: ThRadius.pill,
              circle: true,
              child: Container(
                width: _ring,
                height: _ring,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: selected ? c.ink : Th.transparent, width: Th.borderStrong),
                ),
                child: AnimatedScale(
                  duration: th.duration(ThMotion.durationFast),
                  scale: s.enabled && (s.hovered || s.pressed) && !selected ? 1.1 : 1,
                  child: _Dot(
                    color: preset.color,
                    size: Sp.x8,
                    child: selected ? Icon(ThIcons.check, size: ThSize.icon, color: check) : null,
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
