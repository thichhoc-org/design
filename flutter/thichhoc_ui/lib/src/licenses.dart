import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import 'tokens.g.dart';

/// The bundled fonts' SIL Open Font Licences, added to [LicenseRegistry] so
/// they appear on the app's licence page (`showLicensePage`).
///
/// [ThTheme] calls [register] for you; call it yourself only if the app does
/// not use [ThTheme]. Registering twice is a no-op.
abstract final class ThLicenses {
  /// Family name → OFL asset inside this package.
  static const Map<String, String> fonts = {
    ThFonts.display: 'assets/fonts/bricolage-grotesque/OFL.txt',
    ThFonts.body: 'assets/fonts/be-vietnam-pro/OFL.txt',
    ThFonts.mono: 'assets/fonts/jetbrains-mono/OFL.txt',
  };

  static bool _registered = false;

  /// Adds the three licences (read lazily, only when the licence page opens).
  static void register() {
    if (_registered) return;
    _registered = true;
    LicenseRegistry.addLicense(_collect);
  }

  static Stream<LicenseEntry> _collect() async* {
    for (final MapEntry(key: family, value: path) in fonts.entries) {
      yield LicenseEntryWithLineBreaks([ThFonts.package, family], await _load(path));
    }
  }

  /// Apps see package assets under `packages/thichhoc_ui/`; this package's own
  /// tests and example see them at the plain path.
  static Future<String> _load(String path) async {
    try {
      return await rootBundle.loadString('packages/${ThFonts.package}/$path');
    } on FlutterError {
      return rootBundle.loadString(path);
    }
  }
}
