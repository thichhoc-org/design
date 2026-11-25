import 'dart:async';

import 'package:flutter_test/flutter_test.dart';

import '../../test/flutter_test_config.dart' show PlatformGoldenComparator;

/// Goldens per platform, like the package's tests: `goldens/` on macOS,
/// `goldens/linux/` on Linux (CI). See ../../test/flutter_test_config.dart.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  if (goldenFileComparator case final LocalFileComparator local) {
    goldenFileComparator = PlatformGoldenComparator(local.basedir.resolve('flutter_test_config.dart'));
  }
  await testMain();
}
