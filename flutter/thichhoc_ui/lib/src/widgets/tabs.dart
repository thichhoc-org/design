import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../theme.dart';
import '../tokens.g.dart';

/// One tab of [ThTabs].
@immutable
class ThTabItem<T> {
  const ThTabItem({required this.value, required this.label, this.enabled = true});

  final T value;
  final String label;
  final bool enabled;
}

/// [ThTabs] looks.
enum ThTabsVariant {
  /// Labels over a hairline; the selected one underlined in accent.
  underline,

  /// Labels as pills; the selected one filled accent-soft.
  pill,
}

/// A row of tabs that switches between sibling sections of one screen. Only
/// the bar: the caller shows the section for [value]. Scrolls sideways when
/// the labels do not fit.
class ThTabs<T> extends StatelessWidget {
  const ThTabs({
    required this.items,
    required this.value,
    required this.onChanged,
    this.variant = ThTabsVariant.underline,
    this.label,
    super.key,
  });

  final List<ThTabItem<T>> items;
  final T value;
  final ValueChanged<T>? onChanged;
  final ThTabsVariant variant;

  /// The bar's name for screen readers.
  final String? label;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final underline = variant == ThTabsVariant.underline;
    final change = onChanged;
    final row = Row(
      spacing: underline ? 0 : Sp.x1,
      children: [
        for (final item in items)
          _Tab(
            label: item.label,
            selected: item.value == value,
            underline: underline,
            onTap: change == null || !item.enabled ? null : () => change(item.value),
          ),
      ],
    );
    return Semantics(
      label: label,
      container: true,
      explicitChildNodes: true,
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: underline
              ? Border(
                  bottom: BorderSide(color: c.rule, width: Th.border),
                )
              : null,
        ),
        // The bar (and its hairline) spans the available width; the tabs
        // scroll sideways when they need more.
        child: LayoutBuilder(
          builder: (context, box) => SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: ConstrainedBox(
              constraints: BoxConstraints(minWidth: box.maxWidth.isFinite ? box.maxWidth : 0),
              child: row,
            ),
          ),
        ),
      ),
    );
  }
}

class _Tab extends StatelessWidget {
  const _Tab({required this.label, required this.selected, required this.underline, required this.onTap});

  final String label;
  final bool selected;
  final bool underline;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final duration = th.duration(ThMotion.durationFast);
    return Pressable(
      onPressed: onTap,
      semantics: SemanticsProperties(button: true, selected: selected, label: label),
      builder: (context, s) {
        final active = s.enabled && (s.hovered || s.pressed);
        final text = Text(
          label,
          maxLines: 1,
          style: th.text.label.copyWith(color: selected ? c.accent : (active ? c.ink : c.inkSoft)),
        );
        Widget ring(Widget w, double radius) => FocusRing(visible: s.focused, radius: radius, child: w);
        final Widget tab;
        if (underline) {
          final height = context.th.sizes.controlMd;
          tab = HitPad(
            height: height,
            child: ring(
              ConstrainedBox(
                constraints: BoxConstraints(minHeight: height),
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
                      child: text,
                    ),
                    // The selected bar: 2 px, as wide as the label.
                    Positioned(
                      left: Sp.x3,
                      right: Sp.x3,
                      bottom: 0,
                      height: Th.borderStrong,
                      child: AnimatedOpacity(
                        duration: duration,
                        opacity: selected ? 1 : 0,
                        child: ColoredBox(color: c.accent),
                      ),
                    ),
                  ],
                ),
              ),
              ThRadius.sm,
            ),
          );
        } else {
          final height = context.th.sizes.controlSm;
          tab = HitPad(
            height: height,
            child: ring(
              AnimatedContainer(
                duration: duration,
                constraints: BoxConstraints(minHeight: height),
                padding: const EdgeInsets.symmetric(horizontal: Sp.x4),
                decoration: BoxDecoration(
                  color: selected ? c.accentSoft : Th.transparent,
                  borderRadius: BorderRadius.circular(ThRadius.pill),
                ),
                child: Center(widthFactor: 1, heightFactor: 1, child: text),
              ),
              ThRadius.pill,
            ),
          );
        }
        return Opacity(opacity: s.enabled ? 1 : Th.disabledOpacity, child: tab);
      },
    );
  }
}
