import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fonts.dart';

/// Every test file runs with the bundled fonts loaded, so goldens show real
/// Bricolage Grotesque / Be Vietnam Pro / lucide glyphs instead of boxes.
///
/// Golden comparison. The committed goldens are rendered on macOS. Text
/// anti-aliasing differs a little between platforms (CoreText vs FreeType
/// rasterising the same glyphs), so:
/// - on macOS a golden must match within [_macTolerance] — effectively exact;
/// - elsewhere (CI runs on Linux) it must match within [_otherTolerance]: a
///   wrong colour, a missing widget or a layout shift still fails, glyph-edge
///   noise does not.
/// Regenerate on macOS: `flutter test --update-goldens`.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  TestWidgetsFlutterBinding.ensureInitialized();
  await loadBundledFonts();
  if (goldenFileComparator case final LocalFileComparator local) {
    goldenFileComparator = _TolerantComparator(
      local.basedir.resolve('flutter_test_config.dart'),
      tolerance: Platform.isMacOS ? _macTolerance : _otherTolerance,
    );
  }
  await testMain();
}

const _macTolerance = 0.0005;
const _otherTolerance = 0.06;

class _TolerantComparator extends LocalFileComparator {
  _TolerantComparator(super.testFile, {required this.tolerance});

  final double tolerance;

  @override
  Future<bool> compare(Uint8List imageBytes, Uri golden) async {
    final result = await GoldenFileComparator.compareLists(imageBytes, await getGoldenBytes(golden));
    if (!result.passed) {
      debugPrint('golden ${golden.pathSegments.last}: ${(result.diffPercent * 100).toStringAsFixed(3)}% differs');
    }
    if (result.passed || result.diffPercent <= tolerance) {
      result.dispose();
      return true;
    }
    final error = await generateFailureOutput(result, golden, basedir);
    result.dispose();
    throw FlutterError(error);
  }
}
