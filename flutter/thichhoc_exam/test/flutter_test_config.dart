import 'dart:async';

import 'package:flutter_test/flutter_test.dart';

import '../../thichhoc_ui/test/flutter_test_config.dart' show PlatformGoldenComparator;
import '../../thichhoc_ui/test/support/fonts.dart';

/// The same setup as thichhoc_ui's tests: bundled fonts (thichhoc_ui's
/// families, KaTeX's and lucide) and goldens per platform — `goldens/` on
/// macOS, `goldens/linux/` on Linux (CI). See
/// ../../thichhoc_ui/test/flutter_test_config.dart.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  TestWidgetsFlutterBinding.ensureInitialized();
  await loadBundledFonts();
  if (goldenFileComparator case final LocalFileComparator local) {
    goldenFileComparator = PlatformGoldenComparator(local.basedir.resolve('flutter_test_config.dart'));
  }
  await testMain();
}
