import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Loads every font in the test bundle's FontManifest (the three bundled
/// families and lucide). This package's own families are listed under their
/// plain names, but widgets ask for `packages/thichhoc_ui/<family>` (as an
/// app would see them), so they are registered under both.
Future<void> loadBundledFonts() async {
  final manifest = jsonDecode(await rootBundle.loadString('FontManifest.json')) as List<Object?>;
  for (final entry in manifest.cast<Map<String, Object?>>()) {
    final family = entry['family']! as String;
    final assets = [
      for (final f in (entry['fonts']! as List<Object?>).cast<Map<String, Object?>>()) f['asset']! as String,
    ];
    final names = {family, if (!family.startsWith('packages/')) 'packages/${ThFonts.package}/$family'};
    for (final name in names) {
      final loader = FontLoader(name);
      for (final a in assets) {
        loader.addFont(rootBundle.load(a));
      }
      await loader.load();
    }
  }
}
