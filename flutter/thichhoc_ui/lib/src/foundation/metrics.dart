import 'package:flutter/widgets.dart';

import '../theme.dart';
import '../tokens.g.dart';

// Component-level values shared by the widgets. Every size here is a token or
// a multiple of the 4 px space unit; the few ratios that tokens.json does not
// carry (opacities, stroke widths) live here, named, in one place. Not
// exported: apps use tokens, not these.

/// Multiples of [ThSpace.unit] (4).
abstract final class Sp {
  static const x1 = ThSpace.unit; // 4
  static const x2 = ThSpace.unit * 2; // 8
  static const x3 = ThSpace.unit * 3; // 12
  static const x4 = ThSpace.unit * 4; // 16
  static const x5 = ThSpace.unit * 5; // 20
  static const x6 = ThSpace.unit * 6; // 24
  static const x8 = ThSpace.unit * 8; // 32
  static const x10 = ThSpace.unit * 10; // 40
  static const x14 = ThSpace.unit * 14; // 56
}

/// Stroke widths and opacities.
abstract final class Th {
  /// Hairline borders (cards, fields, dividers).
  static const border = 1.0;

  /// Selected / focused borders.
  static const borderStrong = 2.0;

  /// Danger has no "strong" token: a filled danger control is drawn at
  /// these opacities on hover and press (the same as @thichhoc-org/ui).
  static const dangerHoverOpacity = 0.9;
  static const dangerPressedOpacity = 0.85;

  /// A disabled control is drawn at this opacity (the same value as
  /// @thichhoc-org/css and @thichhoc-org/ui).
  static const disabledOpacity = 0.45;

  /// The scrim behind dialogs and sheets ("about 45%", tokens.json `scrim`).
  static const scrimOpacity = 0.45;

  /// Nothing painted.
  static const transparent = Color(0x00000000);

  // Feedback (#35)

  /// The paper veil over content that `ThSpinner.overlay` covers while it
  /// loads (the same 70 % as @thichhoc-org/ui).
  static const veilOpacity = 0.7;

  // Overlays and media (#34)

  /// The near-opaque scrim behind the image viewer, so the picture reads
  /// without the page showing through (the same 90 % as @thichhoc-org/ui).
  static const viewerScrimOpacity = 0.9;
}

/// The shadow for elevation [level] (1–3) in the current scheme: the
/// [ThShadow] token in light, none in dark (borders carry the edge there).
List<BoxShadow>? thShadow(int level, {required bool dark}) {
  if (dark) return null;
  return switch (level) {
    1 => ThShadow.e1,
    2 => ThShadow.e2,
    _ => ThShadow.e3,
  };
}

/// Vertical padding of a single-line field (text field, select): 8 at the
/// comfortable height, shrunk by as much as the density shrinks the control,
/// so a compact field is control-md tall like the web's.
double thFieldPadY(ThThemeData th) => Sp.x2 - (ThSize.controlMd - th.sizes.controlMd) / 2;
