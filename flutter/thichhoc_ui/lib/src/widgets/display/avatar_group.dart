import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../strings.dart';
import '../../theme.dart';
import '../avatar.dart';

/// One person in a [ThAvatarGroup].
@immutable
class ThAvatarGroupItem {
  const ThAvatarGroupItem({required this.name, this.src});

  final String name;

  /// Photo URL; null or failing → initials.
  final String? src;
}

/// A row of overlapping avatars with "+N" for the rest — React's
/// `AvatarGroup`. Spec: docs/components/avatar-group.md.
///
/// Shows the first [max] of [items], each overlapping the previous one by a
/// quarter of its diameter and ringed in `paper`; earlier avatars sit on top.
class ThAvatarGroup extends StatelessWidget {
  const ThAvatarGroup({required this.items, this.max = 5, this.size = ThAvatarSize.md, this.label, super.key});

  /// In order of importance.
  final List<ThAvatarGroupItem> items;

  /// Avatars shown before "+N".
  final int max;
  final ThAvatarSize size;

  /// The group's name ("Thành viên lớp 6A").
  final String? label;

  /// How far each avatar slides under the previous one: a quarter of the
  /// diameter (sm 8, md 10, lg 14).
  static double overlapOf(ThAvatarSize size) => switch (size) {
    ThAvatarSize.sm => Sp.x2,
    ThAvatarSize.md => Sp.x2 + Sp.x1 / 2,
    ThAvatarSize.lg => Sp.x3 + Sp.x1 / 2,
  };

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final shown = items.take(max).toList();
    final rest = items.length - shown.length;
    final d = size.dimension;
    const ring = Th.borderStrong;
    final cell = d + ring * 2;
    final step = cell - overlapOf(size);
    final count = shown.length + (rest > 0 ? 1 : 0);
    if (count == 0) return const SizedBox.shrink();

    Widget ringed(Widget child) => Container(
      padding: const EdgeInsets.all(ring),
      decoration: BoxDecoration(color: c.paper, shape: BoxShape.circle),
      child: child,
    );

    final type = switch (size) {
      ThAvatarSize.sm => th.text.caption,
      ThAvatarSize.md => th.text.label,
      ThAvatarSize.lg => th.text.title,
    };
    final more = rest > 0
        ? Semantics(
            label: thFormat(th.strings.morePeople, {'count': rest}),
            image: true,
            excludeSemantics: true,
            child: ringed(
              Container(
                width: d,
                height: d,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: c.paperShade, shape: BoxShape.circle),
                child: Text(
                  '+$rest',
                  maxLines: 1,
                  textScaler: TextScaler.noScaling,
                  style: type.copyWith(fontWeight: FontWeight.w600, height: 1, color: c.inkSoft),
                ),
              ),
            ),
          )
        : null;

    // Painted last-to-first so earlier avatars sit on top; read first-to-last.
    final cells = <Widget>[
      for (final (i, p) in shown.indexed)
        PositionedDirectional(
          start: step * i,
          top: 0,
          child: Semantics(
            sortKey: OrdinalSortKey(i.toDouble()),
            child: ringed(ThAvatar(name: p.name, src: p.src, size: size)),
          ),
        ),
      if (more != null)
        PositionedDirectional(
          start: step * shown.length,
          top: 0,
          child: Semantics(sortKey: OrdinalSortKey(shown.length.toDouble()), child: more),
        ),
    ];
    return Semantics(
      container: true,
      label: label,
      explicitChildNodes: true,
      child: SizedBox(
        width: cell + step * (count - 1),
        height: cell,
        child: Stack(clipBehavior: Clip.none, children: cells.reversed.toList()),
      ),
    );
  }
}
