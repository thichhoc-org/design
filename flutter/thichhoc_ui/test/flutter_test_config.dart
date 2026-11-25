import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fonts.dart';

/// Every test file runs with the bundled fonts loaded, so goldens show real
/// Bricolage Grotesque / Be Vietnam Pro / lucide glyphs instead of boxes.
///
/// Golden comparison. Text anti-aliasing differs between platforms (CoreText
/// on macOS, FreeType on Linux), so each platform keeps its own goldens and
/// compares them near-exactly:
/// - macOS: `test/goldens/<name>.png` — regenerate with
///   `flutter test --update-goldens`;
/// - Linux (CI, the Apple container runner): `test/goldens/linux/<name>.png`
///   — regenerate inside the runner image, see infra/runner/README.md.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  TestWidgetsFlutterBinding.ensureInitialized();
  await loadBundledFonts();
  if (goldenFileComparator case final LocalFileComparator local) {
    goldenFileComparator = PlatformGoldenComparator(local.basedir.resolve('flutter_test_config.dart'));
  }
  await testMain();
}

/// Allowed share of differing pixels: effectively exact, but tolerant of a
/// handful of anti-aliased edge pixels between machines of the same platform.
const _tolerance = 0.0005;

/// Reads and writes goldens under `goldens/linux/` on Linux, `goldens/`
/// elsewhere, and passes within [_tolerance].
class PlatformGoldenComparator extends LocalFileComparator {
  PlatformGoldenComparator(super.testFile);

  Uri _forPlatform(Uri golden) {
    if (!Platform.isLinux) return golden;
    final segments = [...golden.pathSegments];
    segments.insert(segments.length - 1, 'linux');
    return golden.replace(pathSegments: segments);
  }

  @override
  Future<void> update(Uri golden, Uint8List imageBytes) => super.update(_forPlatform(golden), imageBytes);

  @override
  Future<bool> compare(Uint8List imageBytes, Uri golden) async {
    final target = _forPlatform(golden);
    final result = await GoldenFileComparator.compareLists(imageBytes, await getGoldenBytes(target));
    if (result.passed || result.diffPercent <= _tolerance) {
      result.dispose();
      return true;
    }
    final error = await generateFailureOutput(result, target, basedir);
    result.dispose();
    throw FlutterError(error);
  }
}
