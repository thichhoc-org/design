import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'spinner.dart';

/// [ThIconButton] variants.
enum ThIconButtonVariant {
  /// Icon only; tinted on hover / press. The default.
  ghost,

  /// Card surface with a hairline border.
  secondary,

  /// Filled accent.
  primary,
}

/// [ThIconButton] sizes: sm draws 36 ([ThSize.controlSm]), md 44
/// ([ThSize.controlMd]). Both keep a 44 hit area.
enum ThIconButtonSize {
  /// 36 drawn, 44 hit area.
  sm,

  /// 44.
  md,
}

/// A round button with only an icon. [label] is required: it is the
/// accessible name and the tooltip.
class ThIconButton extends StatelessWidget {
  const ThIconButton({
    required this.icon,
    required this.label,
    required this.onPressed,
    this.variant = ThIconButtonVariant.ghost,
    this.size = ThIconButtonSize.md,
    this.tooltip = true,
    this.loading = false,
    this.loadingLabel,
    this.focusNode,
    super.key,
  });

  final IconData icon;

  /// Accessible name, e.g. "Đóng".
  final String label;

  /// null → disabled.
  final VoidCallback? onPressed;
  final ThIconButtonVariant variant;
  final ThIconButtonSize size;

  /// Show [label] as a tooltip on long press / hover.
  final bool tooltip;

  /// Shows a spinner in place of the glyph and ignores presses, keeping
  /// keyboard focus.
  final bool loading;

  /// Read by screen readers after [label] while [loading]; null = the
  /// theme's `strings.busy`.
  final String? loadingLabel;
  final FocusNode? focusNode;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final (dimension, glyph) = size == ThIconButtonSize.sm
        ? (th.sizes.controlSm, ThSize.iconSm)
        : (th.sizes.controlMd, ThSize.icon);
    final button = Pressable(
      onPressed: loading ? (onPressed == null ? null : () {}) : onPressed,
      semantics: SemanticsProperties(
        button: true,
        label: label,
        value: loading ? (loadingLabel ?? th.strings.busy) : null,
      ),
      focusNode: focusNode,
      builder: (context, s) {
        final active = !loading && (s.pressed || s.hovered);
        final (Color bg, Color fg, Color? border) = switch (variant) {
          ThIconButtonVariant.ghost => (active ? c.paperShade : Th.transparent, active ? c.ink : c.inkSoft, null),
          ThIconButtonVariant.secondary => (active ? c.paperShade : c.paperCard, c.ink, c.ruleStrong),
          ThIconButtonVariant.primary => (active ? c.accentStrong : c.accent, c.onAccent, null),
        };
        return SizedBox.square(
          dimension: ThSize.hit,
          child: Center(
            child: Opacity(
              opacity: s.enabled ? 1 : Th.disabledOpacity,
              child: FocusRing(
                visible: s.focused,
                radius: ThRadius.pill,
                circle: true,
                child: AnimatedContainer(
                  duration: th.duration(ThMotion.durationFast),
                  width: dimension,
                  height: dimension,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: bg,
                    shape: BoxShape.circle,
                    border: border == null ? null : Border.all(color: border, width: Th.border),
                  ),
                  child: loading
                      ? ThSpinner(size: ThSpinnerSize.sm, color: fg, label: null)
                      : Icon(icon, size: glyph, color: fg),
                ),
              ),
            ),
          ),
        );
      },
    );
    if (!tooltip) return button;
    return m.Tooltip(message: label, excludeFromSemantics: true, child: button);
  }
}
