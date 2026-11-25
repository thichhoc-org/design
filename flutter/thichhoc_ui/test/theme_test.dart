import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart' show Theme, ThemeData;
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

void main() {
  test('light and dark register their token scheme', () {
    expect(ThTheme.light().extension<ThThemeExtension>()!.colors, ThColors.light);
    expect(ThTheme.dark().extension<ThThemeExtension>()!.colors, ThColors.dark);
    expect(ThTheme.dark().brightness, Brightness.dark);
    expect(ThTheme.light().scaffoldBackgroundColor, ThColors.light.paper);
    expect(ThTheme.light().colorScheme.primary, ThColors.light.accent);
  });

  test('the text theme is the token type scale in the bundled fonts', () {
    final t = ThTheme.light().textTheme;
    expect(t.bodyMedium!.fontFamily, 'packages/thichhoc_ui/${ThFonts.body}');
    expect(t.bodyMedium!.fontSize, ThText.body.size);
    expect(t.displayLarge!.fontFamily, 'packages/thichhoc_ui/${ThFonts.display}');
    expect(t.displayLarge!.fontSize, ThText.display.size);
  });

  test('the extension lerps between schemes', () {
    const a = ThThemeExtension(ThColors.light);
    const b = ThThemeExtension(ThColors.dark);
    expect(a.lerp(b, 1).colors.paper, ThColors.dark.paper);
    expect(a.lerp(null, .5), same(a));
  });

  testWidgets('context.th reads the scheme and reduced motion', (tester) async {
    late ThThemeData th;
    await tester.pumpWidget(
      harness(
        Builder(
          builder: (context) {
            th = context.th;
            return const SizedBox();
          },
        ),
        brightness: Brightness.dark,
        media: const MediaQueryData(disableAnimations: true),
      ),
    );
    expect(th.colors, ThColors.dark);
    expect(th.isDark, isTrue);
    expect(th.reduceMotion, isTrue);
    expect(th.duration(ThMotion.durationBase), Duration.zero);
    expect(th.text.h1.fontSize, ThText.h1.size);
    expect(th.text.body.color, ThColors.dark.inkSoft);
  });

  testWidgets('context.th falls back to the token scheme without ThTheme', (tester) async {
    late ThThemeData th;
    await tester.pumpWidget(
      Theme(
        data: ThemeData(brightness: Brightness.dark),
        child: Builder(
          builder: (context) {
            th = context.th;
            return const SizedBox();
          },
        ),
      ),
    );
    expect(th.colors, ThColors.dark);
    expect(th.reduceMotion, isFalse);
  });

  testWidgets('the font licences reach LicenseRegistry', (tester) async {
    ThLicenses.register();
    final entries = await tester.runAsync(() => LicenseRegistry.licenses.toList());
    final families = {
      for (final e in entries!)
        if (e.packages.contains(ThFonts.package)) ...e.packages,
    };
    expect(families, containsAll([ThFonts.display, ThFonts.body, ThFonts.mono]));
    final text = entries.firstWhere((e) => e.packages.contains(ThFonts.body)).paragraphs.map((p) => p.text).join();
    expect(text, contains('SIL Open Font License'));
  });

  goldenTest('type', () {
    return Builder(
      builder: (context) {
        final t = context.th.text;
        return Samples(gap: 4, [
          Text('Thích học', style: t.display),
          Text('Tiêu đề trang', style: t.h1),
          Text('Mục lớn của bài', style: t.h2),
          Text('Nhóm thẻ, mục con', style: t.h3),
          Text('Tiêu đề thẻ · hộp thoại', style: t.title),
          Text('Đoạn dẫn dưới tiêu đề trang.', style: t.lead),
          Text('Chữ thân: Tiếng Việt có dấu chồng — ệ, ở, ữ, ặ, ỗ, Ứ, Ẫ.', style: t.body),
          Text('Đọc dài: những trang điều khoản, bài blog.', style: t.reading),
          Text('Nhãn nút · tab · ô nhập', style: t.label),
          Text('Chữ phụ, siêu dữ liệu: 12:30 · Thứ Hai', style: t.small),
          Text('Chú thích, huy hiệu, mốc giờ', style: t.caption),
          Text('mono: 0123456789 → ≠ ≤', style: t.mono),
        ]);
      },
    );
  });
}
