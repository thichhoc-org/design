import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../foundation/join.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'spinner.dart';

/// [ThButton] variants (docs/components/README.md).
enum ThButtonVariant {
  /// Filled accent. One per screen.
  primary,

  /// Card surface with a hairline border.
  secondary,

  /// Text only, accent; tinted on hover / press.
  ghost,

  /// Filled danger: the destructive confirmation.
  danger,
}

/// [ThButton] heights: sm [ThSize.controlSm] (hit area still 44),
/// md [ThSize.controlMd], lg [ThSize.controlLg].
enum ThButtonSize {
  /// Compact, 36 tall, 44 hit area.
  sm,

  /// Default, 44 tall.
  md,

  /// Prominent call to action, 52 tall.
  lg,
}

/// A button. `onPressed == null` → disabled. `loading` keeps the width and
/// keyboard focus, shows a spinner and ignores presses.
class ThButton extends StatelessWidget {
  const ThButton({
    required this.label,
    required this.onPressed,
    this.variant = ThButtonVariant.primary,
    this.size = ThButtonSize.md,
    this.leading,
    this.trailing,
    this.expand = false,
    this.loading = false,
    this.loadingLabel,
    this.focusNode,
    this.autofocus = false,
    super.key,
  });

  final String label;
  final VoidCallback? onPressed;
  final ThButtonVariant variant;
  final ThButtonSize size;

  /// Icon before the label (an [Icon] without a colour takes the label's).
  final Widget? leading;

  /// Icon after the label.
  final Widget? trailing;

  /// Full width.
  final bool expand;
  final bool loading;

  /// Read by screen readers after [label] while [loading]; null = the
  /// theme's `strings.busy`.
  final String? loadingLabel;
  final FocusNode? focusNode;
  final bool autofocus;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final (height, padX, iconSize, textSize, radius) = switch (size) {
      ThButtonSize.sm => (th.sizes.controlSm, Sp.x3, ThSize.iconSm, ThText.label.size, ThRadius.md),
      ThButtonSize.md => (th.sizes.controlMd, th.sizes.inset, ThSize.icon, ThText.label.size, ThRadius.md),
      ThButtonSize.lg => (th.sizes.controlLg, Sp.x6, ThSize.icon, ThText.body.size, ThRadius.lg),
    };

    return Pressable(
      onPressed: loading ? (onPressed == null ? null : () {}) : onPressed,
      focusNode: focusNode,
      autofocus: autofocus,
      semantics: SemanticsProperties(
        button: true,
        label: label,
        value: loading ? (loadingLabel ?? th.strings.busy) : null,
      ),
      builder: (context, s) {
        final active = s.pressed || s.hovered;
        final (Color bg, Color fg, Color? border) = switch (variant) {
          ThButtonVariant.primary => (active ? c.accentStrong : c.accent, c.onAccent, null),
          ThButtonVariant.secondary => (active ? c.paperShade : c.paperCard, c.ink, c.ruleStrong),
          ThButtonVariant.ghost => (active ? c.accentSoft : Th.transparent, c.accent, null),
          ThButtonVariant.danger => (
            c.danger.withValues(alpha: s.pressed ? Th.dangerPressedOpacity : (s.hovered ? Th.dangerHoverOpacity : 1)),
            c.onAccent,
            null,
          ),
        };
        final style = th.text.label.copyWith(color: fg, fontSize: textSize);
        final content = IconTheme(
          data: IconThemeData(color: fg, size: iconSize),
          child: DefaultTextStyle(
            style: style,
            child: Row(
              mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.center,
              spacing: Sp.x2,
              children: [
                ?leading,
                Flexible(
                  child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: style),
                ),
                ?trailing,
              ],
            ),
          ),
        );
        final box = AnimatedContainer(
          duration: th.duration(ThMotion.durationFast),
          curve: ThMotion.easeStandard,
          constraints: BoxConstraints(minHeight: height, minWidth: height),
          padding: EdgeInsets.symmetric(horizontal: padX),
          decoration: BoxDecoration(
            color: bg,
            // inner corners square inside a compact ThSpaceGroup
            borderRadius: ThJoin.radius(context, radius),
            border: border == null ? null : Border.all(color: border, width: Th.border),
          ),
          child: Center(
            widthFactor: 1,
            heightFactor: 1,
            child: loading
                ? Stack(
                    alignment: Alignment.center,
                    children: [
                      // Invisible label keeps the button's width while loading.
                      Opacity(opacity: 0, child: content),
                      ThSpinner(
                        size: size == ThButtonSize.sm ? ThSpinnerSize.sm : ThSpinnerSize.md,
                        color: fg,
                        label: null,
                      ),
                    ],
                  )
                : content,
          ),
        );
        return HitPad(
          height: height,
          child: Opacity(
            opacity: s.enabled ? 1 : Th.disabledOpacity,
            child: FocusRing(visible: s.focused, radius: radius, child: box),
          ),
        );
      },
    );
  }
}
