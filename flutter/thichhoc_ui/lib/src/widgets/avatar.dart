import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../icons.dart';
import '../theme.dart';

/// [ThAvatar] diameters: sm 32, md 40, lg 56 (8, 10 and 14 space units).
enum ThAvatarSize {
  /// 32 — dense lists, chips.
  sm(Sp.x8),

  /// 40 — list rows. The default.
  md(Sp.x10),

  /// 56 — profile headers.
  lg(Sp.x14);

  const ThAvatarSize(this.dimension);

  /// Diameter in logical pixels.
  final double dimension;
}

/// Initials for a Vietnamese name: the first letters of the last two words,
/// since the given name comes last ("Nguyễn Lan Anh" → "LA"). One word → one
/// letter; empty → "".
String thInitials(String? name) {
  final words = (name ?? '').trim().split(RegExp(r'\s+'))..removeWhere((w) => w.isEmpty);
  final picked = words.length <= 2 ? words : words.sublist(words.length - 2);
  return picked.map((w) => w.characters.first).join().toUpperCase();
}

/// A person's picture, always round. Without [src] — or while it loads, or
/// when it fails — shows the initials of [name] on a background picked from
/// the name (accent-soft or paper-shade), so the same person always gets the
/// same colour.
class ThAvatar extends StatelessWidget {
  const ThAvatar({
    required this.name,
    this.src,
    this.size = ThAvatarSize.md,
    this.excludeFromSemantics = false,
    super.key,
  });

  /// The person's name: the initials and the accessible label.
  final String name;

  /// Image URL; null or failing → initials.
  final String? src;
  final ThAvatarSize size;

  /// The name is already shown next to the avatar: keep it out of the
  /// accessibility tree.
  final bool excludeFromSemantics;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final d = size.dimension;
    final letters = thInitials(name);
    // A stable pick from a small rolling hash of the code units — not
    // String.hashCode, which may differ between platforms and runs.
    // (Bit 4, not bit 0: the low bit of this hash is just the parity of the
    // code-unit sum.)
    final hash = name.codeUnits.fold(0, (a, b) => (a * 31 + b) & 0x7fffffff);
    final accent = (hash >> 4).isOdd;
    final (bg, fg) = accent ? (c.accentSoft, c.accent) : (c.paperShade, c.inkSoft);
    final fallback = Container(
      width: d,
      height: d,
      alignment: Alignment.center,
      color: bg,
      child: letters.isEmpty
          ? Icon(ThIcons.user, size: d / 2, color: fg)
          : Text(
              letters,
              maxLines: 1,
              // The circle has a fixed size: scaled initials would overflow it.
              textScaler: TextScaler.noScaling,
              style: th.text.label.copyWith(fontSize: d * .375, height: 1, color: fg),
            ),
    );
    final url = src;
    final child = url == null || url.isEmpty
        ? fallback
        : Image.network(
            url,
            width: d,
            height: d,
            fit: BoxFit.cover,
            cacheWidth: (d * MediaQuery.devicePixelRatioOf(context)).ceil(),
            frameBuilder: (context, child, frame, sync) => frame == null && !sync ? fallback : child,
            errorBuilder: (context, error, stack) => fallback,
          );
    final avatar = ClipOval(
      child: SizedBox.square(dimension: d, child: child),
    );
    if (excludeFromSemantics) return ExcludeSemantics(child: avatar);
    return Semantics(label: name, image: true, excludeSemantics: true, child: avatar);
  }
}
