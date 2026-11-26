import 'dart:math' as math;

import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../text_match.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'metrics.dart';
import 'pressable.dart';

// The suggestion popup under a text field, shared by ThAutocomplete and
// ThMentions: anchored like ThSelect's menu (below the field, above when
// there is no room), while the focus stays in the field. Not exported.

/// One row of a [FieldMenu].
@immutable
class FieldMenuItem {
  const FieldMenuItem({required this.label, this.description, this.leading});

  final String label;
  final String? description;
  final Widget? leading;
}

/// Tallest the popup grows before it scrolls: six and a half rows.
const double fieldMenuMaxHeight = ThSize.hit * 6.5;

/// Anchors a popup to a field: the overlay, the link, the shared tap group,
/// and where the popup goes.
mixin FieldMenuHost<T extends StatefulWidget> on State<T> {
  final menuOverlay = OverlayPortalController();
  final menuLink = LayerLink();
  final menuGroup = Object();
  final menuFieldKey = GlobalKey();
  bool menuUp = false;
  double menuWidth = 0;

  bool get menuOpen => menuOverlay.isShowing;

  /// Measures the field for [rows] rows, then shows the popup.
  void openMenu(int rows) {
    final box = menuFieldKey.currentContext?.findRenderObject() as RenderBox?;
    if (box != null && box.hasSize) {
      final top = box.localToGlobal(Offset.zero).dy;
      final bottom = top + box.size.height;
      final screen = MediaQuery.sizeOf(context).height;
      final need = math.min(fieldMenuMaxHeight, math.max(rows, 1) * ThSize.hit + Sp.x2) + Sp.x2;
      menuUp = bottom + need > screen && top - need > 0;
      menuWidth = box.size.width;
    }
    if (!menuOpen) menuOverlay.show();
  }

  void closeMenu() {
    if (menuOpen) menuOverlay.hide();
  }

  /// The field's frame wrapped as the popup's anchor.
  Widget menuAnchor(Widget frame, WidgetBuilder popup) => TapRegion(
    groupId: menuGroup,
    child: CompositedTransformTarget(
      key: menuFieldKey,
      link: menuLink,
      child: OverlayPortal(
        controller: menuOverlay,
        overlayChildBuilder: (context) => CompositedTransformFollower(
          link: menuLink,
          showWhenUnlinked: false,
          targetAnchor: menuUp ? Alignment.topLeft : Alignment.bottomLeft,
          followerAnchor: menuUp ? Alignment.bottomLeft : Alignment.topLeft,
          offset: Offset(0, menuUp ? -Sp.x1 : Sp.x1),
          child: Align(
            alignment: menuUp ? Alignment.bottomLeft : Alignment.topLeft,
            child: TapRegion(
              groupId: menuGroup,
              onTapOutside: (_) => setState(closeMenu),
              child: SizedBox(width: menuWidth, child: popup(context)),
            ),
          ),
        ),
        child: frame,
      ),
    ),
  );
}

/// The popup's content: [items] with the [query] marked, [highlighted]
/// shaded, or [message] when there are none. [announce] is read politely
/// (the result count).
class FieldMenu extends StatelessWidget {
  const FieldMenu({
    required this.label,
    required this.items,
    required this.highlighted,
    required this.onPick,
    required this.onHighlight,
    this.query = '',
    this.mark = true,
    this.message,
    this.announce,
    super.key,
  });

  /// Names the list for screen readers.
  final String label;
  final List<FieldMenuItem> items;
  final int highlighted;
  final ValueChanged<int> onPick;
  final ValueChanged<int> onHighlight;
  final String query;
  final bool mark;
  final String? message;
  final String? announce;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final message = this.message;
    return Container(
      constraints: const BoxConstraints(maxHeight: fieldMenuMaxHeight),
      padding: const EdgeInsets.all(Sp.x1),
      decoration: BoxDecoration(
        color: c.paperCard,
        borderRadius: BorderRadius.circular(ThRadius.md),
        border: Border.all(color: c.rule, width: Th.border),
        boxShadow: thShadow(2, dark: th.isDark),
      ),
      child: Semantics(
        explicitChildNodes: true,
        label: label,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (announce case final a?) Semantics(liveRegion: true, label: a, child: const SizedBox.shrink()),
              if (items.isEmpty && message != null)
                Container(
                  constraints: const BoxConstraints(minHeight: ThSize.hit),
                  alignment: AlignmentDirectional.centerStart,
                  padding: const EdgeInsets.symmetric(horizontal: Sp.x3),
                  child: Text(message, style: th.text.body.copyWith(color: c.inkFaint)),
                ),
              for (final (i, item) in items.indexed)
                _Row(
                  item: item,
                  query: mark ? query : '',
                  highlighted: i == highlighted,
                  onTap: () => onPick(i),
                  onHover: () => onHighlight(i),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({
    required this.item,
    required this.query,
    required this.highlighted,
    required this.onTap,
    required this.onHover,
  });

  final FieldMenuItem item;
  final String query;
  final bool highlighted;
  final VoidCallback onTap;
  final VoidCallback onHover;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final base = th.text.body.copyWith(color: c.ink);
    return MouseRegion(
      onEnter: (_) => onHover(),
      child: ExcludeFocus(
        child: Pressable(
          onPressed: onTap,
          semantics: SemanticsProperties(
            button: true,
            selected: highlighted,
            label: item.label,
            hint: item.description,
          ),
          builder: (context, s) => Container(
            constraints: const BoxConstraints(minHeight: ThSize.hit),
            padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x2),
            decoration: BoxDecoration(
              color: highlighted || s.pressed ? c.paperShade : null,
              borderRadius: BorderRadius.circular(ThRadius.sm),
            ),
            child: Row(
              spacing: Sp.x2,
              children: [
                ?item.leading,
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text.rich(
                        markedSpan(context, item.label, query, base),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                      if (item.description case final d?)
                        Text(
                          d,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: th.text.small.copyWith(color: c.inkFaint),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// [text] with the parts that match [query] (accent-insensitive) bold, ink
/// on `accentSoft`.
TextSpan markedSpan(BuildContext context, String text, String query, TextStyle style) {
  final ranges = query.trim().isEmpty ? const <(int, int)>[] : ThTextMatch.ranges(text, query);
  if (ranges.isEmpty) return TextSpan(text: text, style: style);
  final c = context.th.colors;
  final mark = style.copyWith(fontWeight: FontWeight.w600, color: c.ink, backgroundColor: c.accentSoft);
  final spans = <TextSpan>[];
  var at = 0;
  for (final (start, end) in ranges) {
    if (start > at) spans.add(TextSpan(text: text.substring(at, start)));
    spans.add(TextSpan(text: text.substring(start, end), style: mark));
    at = end;
  }
  if (at < text.length) spans.add(TextSpan(text: text.substring(at)));
  return TextSpan(style: style, children: spans);
}
