import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart' show MaterialApp, Material, Theme, ThemeData;
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// A MaterialApp built from [theme] around [child].
Widget _app(Widget child, {required ThemeData theme}) => MaterialApp(
  debugShowCheckedModeBanner: false,
  theme: theme,
  home: Material(child: child),
);

/// Captures `context.th` where [child] would be.
ThThemeData? _probe;
Widget _capture() => Builder(
  builder: (context) {
    _probe = context.th;
    return const SizedBox();
  },
);

void main() {
  group('Theme settings', () {
    testWidgets('ThTheme carries density, locale and forced reduced motion into context.th', (tester) async {
      await tester.pumpWidget(
        _app(
          _capture(),
          theme: ThTheme.light(density: ThDensity.compact, locale: ThLocale.en, reduceMotion: true),
        ),
      );
      final th = _probe!;
      expect(th.density, ThDensity.compact);
      expect(th.sizes.controlMd, ThDensityValues.compact.controlMd);
      expect(th.strings.close, 'Close');
      expect(th.reduceMotion, isTrue);
      expect(th.duration(ThMotion.durationBase), Duration.zero);
    });

    testWidgets('defaults: comfortable, Vietnamese, platform motion', (tester) async {
      await tester.pumpWidget(harness(_capture()));
      expect(_probe!.sizes.controlMd, ThSize.controlMd);
      expect(_probe!.strings, ThStrings.vi);
      expect(_probe!.reduceMotion, isFalse);
    });

    testWidgets('ThThemeScope changes a subtree and keeps the rest', (tester) async {
      await tester.pumpWidget(
        harness(
          ThThemeScope(
            scheme: ThScheme.dark,
            density: ThDensity.compact,
            strings: ThStrings.vi.copyWith(preview: 'Đề minh hoạ'),
            child: _capture(),
          ),
        ),
      );
      final th = _probe!;
      expect(th.isDark, isTrue);
      expect(th.colors, ThColors.dark);
      expect(th.density, ThDensity.compact);
      expect(th.strings.preview, 'Đề minh hoạ');
      expect(th.strings.close, 'Đóng');
    });

    testWidgets('locale switches the built-in labels; explicit parameters still win', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          ThThemeScope(
            locale: ThLocale.en,
            child: Column(
              children: [
                const ThSpinner(),
                ThBanner(title: 'Có bài mới', onDismiss: () {}),
                ThBanner(title: 'Khác', onDismiss: () {}, dismissLabel: 'Ẩn'),
                ThButton(label: 'Lưu', loading: true, onPressed: () {}),
              ],
            ),
          ),
        ),
      );
      expect(find.bySemanticsLabel('Loading'), findsOneWidget);
      expect(find.bySemanticsLabel('Close'), findsOneWidget);
      expect(find.bySemanticsLabel('Ẩn'), findsOneWidget);
      expect(
        tester.getSemantics(find.byType(ThButton)),
        matchesSemantics(
          label: 'Lưu',
          value: 'Working',
          isButton: true,
          hasEnabledState: true,
          isEnabled: true,
          hasTapAction: true,
          isFocusable: true,
          hasFocusAction: true,
        ),
      );
      handle.dispose();
    });

    testWidgets('compact density shrinks controls and rows but keeps 44 hit areas', (tester) async {
      await tester.pumpWidget(
        _app(
          Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ThButton(label: 'Lưu', onPressed: () {}),
                ThListRow(title: 'Lớp 7A', onPressed: () {}),
              ],
            ),
          ),
          theme: ThTheme.light(density: ThDensity.compact),
        ),
      );
      // The hit area (the Pressable) stays 44; the drawn box is control-md compact.
      expect(tester.getSize(find.byType(ThButton)).height, ThSize.hit);
      final box = find.descendant(of: find.byType(ThButton), matching: find.byType(AnimatedContainer));
      expect(tester.getSize(box).height, ThDensityValues.compact.controlMd);
      expect(tester.getSize(find.byType(ThListRow)).height, ThDensityValues.compact.row);
    });

    test('the extension lerps colours and switches settings halfway', () {
      const a = ThThemeExtension(ThColors.light);
      const b = ThThemeExtension(ThColors.dark, density: ThDensity.compact, locale: ThLocale.en, strings: ThStrings.en);
      expect(a.lerp(b, .2).density, ThDensity.comfortable);
      expect(a.lerp(b, .8).strings, ThStrings.en);
      expect(a.lerp(b, 1).colors.paper, ThColors.dark.paper);
      expect(ThScheme.auto.themeMode.name, 'system');
    });
  });

  group('ThDialog.confirm / alert', () {
    testWidgets('confirm completes true or false; labels follow the locale', (tester) async {
      bool? result;
      await tester.pumpWidget(
        _app(
          Center(
            child: Builder(
              builder: (context) => ThButton(
                label: 'Xoá',
                onPressed: () async => result = await ThDialog.confirm(context, title: 'Xoá lớp 7A?', danger: true),
              ),
            ),
          ),
          theme: ThTheme.light(locale: ThLocale.en),
        ),
      );
      await tester.tap(find.text('Xoá'));
      await tester.pumpAndSettle();
      expect(find.text('Xoá lớp 7A?'), findsOneWidget);
      await tester.tap(find.text('OK'));
      await tester.pumpAndSettle();
      expect(result, isTrue);

      await tester.tap(find.text('Xoá'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      expect(result, isFalse);
    });

    testWidgets('alert completes when acknowledged', (tester) async {
      var done = false;
      await tester.pumpWidget(
        harness(
          Center(
            child: Builder(
              builder: (context) => ThButton(
                label: 'Mở',
                onPressed: () async {
                  await ThDialog.alert(context, title: 'Đã lưu');
                  done = true;
                },
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Đồng ý'));
      await tester.pumpAndSettle();
      expect(done, isTrue);
    });
  });

  group('ThIcon', () {
    testWidgets('decorative unless labelled; sizes from tokens', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          const Row(
            children: [
              ThIcon(LucideIcons.bookOpen, size: ThIconSize.sm),
              ThIcon(LucideIcons.star, size: ThIconSize.lg, tone: ThIconTone.accent, label: 'Yêu thích'),
            ],
          ),
        ),
      );
      final sizes = tester.widgetList<Icon>(find.byType(Icon)).map((i) => i.size);
      expect(sizes, [ThSize.iconSm, ThSize.iconLg]);
      expect(find.bySemanticsLabel('Yêu thích'), findsOneWidget);
      handle.dispose();
    });

    goldenTest('icon', () {
      return Samples([
        for (final s in ThIconSize.values)
          Row(
            spacing: 12,
            children: [for (final t in ThIconTone.values) ThIcon(LucideIcons.bookOpen, size: s, tone: t)],
          ),
      ]);
    });
  });

  group('Typography', () {
    testWidgets('heading levels are headers and pick their size', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(const Column(children: [ThHeading('Khoá học', level: 1), ThHeading('Sâu', level: 5)])),
      );
      final h1 = tester.widget<Text>(find.text('Khoá học'));
      expect(h1.style!.fontSize, ThText.h1.size);
      expect(tester.widget<Text>(find.text('Sâu')).style!.fontSize, ThText.title.size);
      expect(tester.getSemantics(find.text('Khoá học')), matchesSemantics(label: 'Khoá học', isHeader: true));
      handle.dispose();
    });

    testWidgets('copyable copies and says so', (tester) async {
      String? clip;
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
        if (call.method == 'Clipboard.setData') clip = (call.arguments as Map<Object?, Object?>)['text'] as String?;
        return null;
      });
      addTearDown(() => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null));
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(const ThTextRun('Liên kết lớp', copyable: true, copyText: 'https://thichhoc.com/l/7a')),
      );
      await tester.tap(find.bySemanticsLabel('Sao chép'));
      await tester.pump();
      expect(clip, 'https://thichhoc.com/l/7a');
      expect(find.bySemanticsLabel('Đã sao chép'), findsOneWidget);
      await tester.pump(ThToast.defaultDuration);
      expect(find.bySemanticsLabel('Sao chép'), findsOneWidget);
      handle.dispose();
    });

    testWidgets('a clamped paragraph offers expand only when cut', (tester) async {
      const long =
          'Học sinh đọc kỹ đề bài, gạch chân dữ kiện, rồi mới bắt đầu tính. '
          'Bài toán có nhiều bước nên cần trình bày rõ ràng từng bước một để giáo viên dễ chấm.';
      await tester.pumpWidget(
        harness(
          const Center(
            child: SizedBox(
              width: 240,
              child: Column(
                children: [
                  ThParagraph(long, maxLines: 2, expandable: true),
                  ThParagraph('Ngắn', maxLines: 2, expandable: true),
                ],
              ),
            ),
          ),
        ),
      );
      expect(find.text('Xem thêm'), findsOneWidget);
      await tester.tap(find.text('Xem thêm'));
      await tester.pump();
      expect(find.text('Thu gọn'), findsOneWidget);
    });

    goldenTest('typography', () {
      return Builder(
        builder: (context) => Samples([
          const ThHeading('Học mà vui', level: 1, size: ThHeadingSize.display),
          const ThHeading('Tiêu đề trang', level: 1),
          const ThHeading('Mục của bài', level: 2),
          const ThHeading('Nhóm thẻ', level: 3),
          const ThHeading('Tiêu đề thẻ', level: 4),
          ThParagraph.rich([
            const TextSpan(text: 'Nhấn '),
            const ThTextRun('Ctrl', kbd: true).span(context),
            const TextSpan(text: ' + '),
            const ThTextRun('K', kbd: true).span(context),
            const TextSpan(text: ' để chạy '),
            const ThTextRun('npm test', code: true).span(context),
            const TextSpan(text: ', rồi xem '),
            const ThTextRun('kết quả', mark: true).span(context),
            const TextSpan(text: '.'),
          ]),
          const Wrap(
            spacing: 12,
            children: [
              ThTextRun('Đúng', tone: ThTextTone.success, strong: true),
              ThTextRun('Sai', tone: ThTextTone.danger, strong: true),
              ThTextRun('Sắp hết hạn', tone: ThTextTone.warning),
              ThTextRun('Phụ', tone: ThTextTone.muted),
              ThTextRun('Nhấn mạnh', strong: true),
            ],
          ),
          const ThTextRun('Mã lớp: 7A-2026', copyable: true),
          const ThParagraph(
            'Đoạn văn dài bị cắt sau hai dòng: học sinh đọc kỹ đề bài, gạch chân dữ kiện, rồi mới bắt đầu tính '
            'từng bước một cho đến khi ra đáp số cuối cùng.',
            maxLines: 2,
            expandable: true,
          ),
          const ThParagraph('Chữ phụ cỡ nhỏ.', size: ThTextSize.small, tone: ThTextTone.muted),
        ]),
      );
    });
  });

  group('ThDivider', () {
    goldenTest('divider', () {
      return const Samples(stretch: true, [
        ThDivider(),
        ThDivider(dashed: true),
        ThDivider(label: 'hoặc'),
        ThDivider(label: 'Phần tự luận', labelAlign: ThDividerLabelAlign.start, dashed: true),
        SizedBox(
          height: 24,
          child: Row(
            children: [
              Text('Sửa'),
              ThDivider(axis: Axis.vertical),
              Text('Xoá'),
            ],
          ),
        ),
      ]);
    });
  });

  group('ThWatermark', () {
    testWidgets('announces the text once and ignores pointers', (tester) async {
      final handle = tester.ensureSemantics();
      var taps = 0;
      await tester.pumpWidget(
        harness(
          ThWatermark(
            child: ThButton(label: 'Nộp bài', onPressed: () => taps++),
          ),
        ),
      );
      await tester.tap(find.text('Nộp bài'));
      expect(taps, 1);
      expect(find.bySemanticsLabel(RegExp('Bản xem thử')), findsOneWidget);
      handle.dispose();
    });

    goldenTest('watermark', () {
      // A Column hands the card its natural height.
      return Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          ThWatermark(
            child: ThCard(
              child: Builder(
                builder: (context) => Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 8,
                  children: [
                    const ThHeading('Đề kiểm tra 15 phút', level: 2, size: ThHeadingSize.h3),
                    Text('Câu 1. Tính 12 × 8.', style: context.th.text.body),
                    Text('Câu 2. Viết số lớn nhất có ba chữ số.', style: context.th.text.body),
                    Text('Câu 3. So sánh 3/4 và 5/8.', style: context.th.text.body),
                  ],
                ),
              ),
            ),
          ),
        ],
      );
    });
  });

  group('Density', () {
    goldenTest('density_compact', () {
      return Builder(
        builder: (context) => Theme(
          data: Theme.of(context),
          child: ThThemeScope(
            density: ThDensity.compact,
            child: Samples([
              Wrap(
                spacing: 8,
                runSpacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  ThButton(label: 'Nhỏ', size: ThButtonSize.sm, onPressed: () {}),
                  ThButton(label: 'Vừa', onPressed: () {}),
                  ThButton(label: 'Lớn', size: ThButtonSize.lg, onPressed: () {}),
                  ThIconButton(icon: LucideIcons.pencil, label: 'Sửa', onPressed: () {}),
                ],
              ),
              const ThTextField(label: 'Tên lớp', hint: 'Ví dụ: 7A'),
              ThSegmentedControl<String>(
                label: 'Chế độ xem',
                value: 'a',
                options: const [
                  ThSegmentedOption(value: 'a', label: 'Danh sách'),
                  ThSegmentedOption(value: 'b', label: 'Lưới'),
                ],
                onChanged: (_) {},
              ),
              ThListRow(title: 'Nguyễn Lan Anh', subtitle: 'lananh@thichhoc.com', onPressed: () {}),
            ]),
          ),
        ),
      );
    });
  });
}
