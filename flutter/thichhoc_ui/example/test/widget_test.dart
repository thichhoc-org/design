import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui_gallery/main.dart';

import 'support/fonts.dart';

/// Renders the whole gallery headlessly, light and dark, as tall screenshots
/// for people to look at (`flutter test --update-goldens` in example/).
/// Logical width of the screenshot: a large phone.
const double _width = 420;

void main() {
  setUpAll(loadBundledFonts);

  for (final dark in [false, true]) {
    final name = dark ? 'dark' : 'light';
    testWidgets('gallery renders ($name)', (tester) async {
      // First lay the page out in a viewport taller than any gallery, then shrink the
      // view to the content so the screenshot grows with the gallery by itself.
      tester.view
        ..physicalSize = const Size(_width * 2, 40000 * 2)
        ..devicePixelRatio = 2;
      addTearDown(tester.view.reset);
      debugDisableShadows = false;
      try {
        await tester.pumpWidget(GalleryApp(initialDark: dark));
        await tester.pump(const Duration(milliseconds: 500));
        final list = find.byType(ListView).first;
        final content = tester.renderObject<RenderSliver>(
          find.descendant(of: list, matching: find.byType(SliverPadding)).first,
        );
        final height = content.geometry!.scrollExtent.ceilToDouble();
        tester.view.physicalSize = Size(_width * 2, height * 2);
        await tester.pump(const Duration(milliseconds: 500));
        expect(find.text('thichhoc_ui'), findsOneWidget);
        await expectLater(find.byType(GalleryApp), matchesGoldenFile('goldens/gallery.$name.png'));
      } finally {
        debugDisableShadows = true;
      }
    });
  }

  testWidgets('the dark switch flips the theme', (tester) async {
    await tester.pumpWidget(const GalleryApp());
    await tester.tap(find.text('Giao diện tối'));
    // Spinners and skeletons animate forever: pump past the theme change.
    await tester.pump(const Duration(seconds: 1));
    final app = tester.widget<MaterialApp>(find.byType(MaterialApp));
    expect(app.themeMode, ThemeMode.dark);
  });
}
