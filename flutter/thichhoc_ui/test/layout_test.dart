import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// A labelled grey box, for layout goldens.
class _Box extends StatelessWidget {
  const _Box(this.label, {this.height = 44});

  final String label;
  final double height;

  @override
  Widget build(BuildContext context) => Container(
    height: height,
    alignment: Alignment.center,
    decoration: BoxDecoration(color: context.th.colors.paperShade, borderRadius: BorderRadius.circular(ThRadius.sm)),
    child: Text(label, style: context.th.text.small),
  );
}

Future<void> _pumpAt(WidgetTester tester, double width, Widget child, {double height = 800}) async {
  tester.view
    ..physicalSize = Size(width, height)
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(harness(child));
}

const _nav = [
  ThAppShellNavItem(label: 'Trang chủ', icon: LucideIcons.house, onPressed: _noop, current: true),
  ThAppShellNavItem(label: 'Lớp học', icon: LucideIcons.users, onPressed: _noop),
  ThAppShellNavItem(label: 'Bài giảng', icon: LucideIcons.bookOpen, onPressed: _noop),
  ThAppShellNavItem(label: 'Cài đặt', icon: LucideIcons.settings, onPressed: _noop),
];

void _noop() {}

void main() {
  group('frame', () {
    test('the page gutter widens at sm; screens follow the breakpoint tokens', () {
      expect(thPageGutter(320), ThSpace.gutter);
      expect(thPageGutter(ThBreakpoint.sm), ThSpace.gutterWide);
      expect(ThScreen.of(320), ThScreen.base);
      expect(ThScreen.of(ThBreakpoint.md), ThScreen.md);
      expect(ThScreen.of(ThBreakpoint.xl + 1), ThScreen.xl);
      expect([for (final g in ThGap.values) g.value], [0, 8, 12, 16, 24, 40]);
    });
  });

  group('ThStack / ThCluster', () {
    testWidgets('gap and wrapping', (tester) async {
      await _pumpAt(
        tester,
        320,
        const Align(
          alignment: Alignment.topLeft,
          child: SizedBox(
            width: 200,
            child: ThCluster(
              gap: ThGap.xs,
              children: [
                SizedBox(key: ValueKey('a'), width: 120, height: 10),
                SizedBox(key: ValueKey('b'), width: 120, height: 10),
              ],
            ),
          ),
        ),
      );
      final a = tester.getTopLeft(find.byKey(const ValueKey('a')));
      final b = tester.getTopLeft(find.byKey(const ValueKey('b')));
      expect(b.dy - a.dy, 10 + ThGap.xs.value, reason: 'the second child wraps, a gap below the first');
    });

    goldenTest('stack_cluster', () {
      return Samples([
        const ThStack(gap: ThGap.sm, children: [_Box('Bài 1'), _Box('Bài 2'), _Box('Bài 3')]),
        const ThCluster(
          justify: ThClusterJustify.between,
          children: [
            ThBadge('Lớp 9A'),
            ThBadge('32 học sinh', tone: ThBadgeTone.accent),
          ],
        ),
        ThCluster(
          gap: ThGap.xs,
          children: [
            for (final t in ['Đại số', 'Hình học', 'Xác suất', 'Thống kê', 'Hàm số', 'Phương trình']) ThBadge(t),
          ],
        ),
      ], stretch: true);
    });
  });

  group('ThSpaceGroup', () {
    testWidgets('compact joins the controls: square inner corners, one shared border', (tester) async {
      await _pumpAt(
        tester,
        360,
        Center(
          child: ThSpaceGroup(
            compact: true,
            label: 'Chế độ xem',
            children: [
              ThButton(label: 'Ngày', onPressed: () {}, variant: ThButtonVariant.secondary),
              ThButton(label: 'Tuần', onPressed: () {}, variant: ThButtonVariant.secondary),
              ThButton(label: 'Tháng', onPressed: () {}, variant: ThButtonVariant.secondary),
            ],
          ),
        ),
      );
      final buttons = find.byType(ThButton);
      final r0 = tester.getRect(buttons.at(0));
      final r1 = tester.getRect(buttons.at(1));
      expect(r1.left, r0.right - 1, reason: 'the second control covers the first one\'s trailing border');
      BorderRadiusGeometry radiusOf(int i) {
        final box = tester.widget<AnimatedContainer>(
          find.descendant(of: buttons.at(i), matching: find.byType(AnimatedContainer)).first,
        );
        return (box.decoration! as BoxDecoration).borderRadius!;
      }

      const r = Radius.circular(ThRadius.md);
      expect(radiusOf(0), const BorderRadiusDirectional.horizontal(start: r));
      expect(radiusOf(1), BorderRadiusDirectional.zero);
      expect(radiusOf(2), const BorderRadiusDirectional.horizontal(end: r));
      expect(find.bySemanticsLabel('Chế độ xem'), findsOneWidget);
    });

    goldenTest('space', () {
      return Samples([
        ThSpaceGroup(
          children: [
            ThButton(label: 'Huỷ', onPressed: () {}, variant: ThButtonVariant.secondary),
            ThButton(label: 'Lưu', onPressed: () {}),
          ],
        ),
        ThSpaceGroup(
          compact: true,
          children: [
            for (final l in ['Ngày', 'Tuần', 'Tháng'])
              ThButton(label: l, onPressed: () {}, variant: ThButtonVariant.secondary),
          ],
        ),
        ThSpaceGroup(
          compact: true,
          label: 'Tìm bài học',
          children: [
            const Expanded(
              child: ThTextField(label: 'Tìm bài học', placeholder: 'Ví dụ: phân số'),
            ),
            ThButton(label: 'Tìm', onPressed: () {}, leading: const Icon(LucideIcons.search)),
          ],
        ),
        ThSpaceGroup(
          compact: true,
          direction: ThSpaceDirection.vertical,
          children: [
            for (final l in ['Mới nhất', 'Nhiều lượt học', 'Tên A–Z'])
              ThButton(label: l, onPressed: () {}, variant: ThButtonVariant.secondary),
          ],
        ),
      ], gap: 20);
    });
  });

  group('ThGrid', () {
    test('spans inherit mobile first and clamp to 1–12', () {
      const span = ThGridSpan(md: 6, xl: 3);
      expect([for (final s in ThScreen.values) span.at(s)], [12, 12, 6, 6, 3]);
      expect(const ThGridSpan.all(20).at(ThScreen.lg), 12);
      expect(const ThGridSpan(base: 0).at(ThScreen.base), 1);
    });

    testWidgets('columns follow the window width; gaps are the page gutter', (tester) async {
      Widget grid() => const ThGrid(
        children: [
          ThGridItem(
            span: ThGridSpan(base: 12, md: 6),
            child: SizedBox(key: ValueKey('a'), height: 10),
          ),
          ThGridItem(
            span: ThGridSpan(base: 12, md: 6),
            child: SizedBox(key: ValueKey('b'), height: 30),
          ),
        ],
      );
      await _pumpAt(tester, 400, grid());
      expect(tester.getSize(find.byKey(const ValueKey('a'))).width, 400);
      expect(tester.getTopLeft(find.byKey(const ValueKey('b'))).dy, 10 + ThSpace.gutter);

      await _pumpAt(tester, 900, grid());
      final a = tester.getRect(find.byKey(const ValueKey('a')));
      final b = tester.getRect(find.byKey(const ValueKey('b')));
      expect(a.width, (900 - ThSpace.gutterWide) / 2);
      expect(b.left - a.right, ThSpace.gutterWide);
      expect(a.height, 30, reason: 'a row stretches its items to the tallest');
    });

    goldenTest('grid', () {
      return ThGrid(
        children: [
          for (var i = 1; i <= 12; i++) ThGridItem(span: const ThGridSpan(base: 3), child: _Box('$i')),
          const ThGridItem(span: ThGridSpan(base: 8), child: _Box('8')),
          const ThGridItem(span: ThGridSpan(base: 4), child: _Box('4', height: 64)),
          const ThGridItem(child: _Box('12')),
        ],
      );
    });
  });

  group('ThMasonry', () {
    test('column count follows CSS column-width', () {
      expect(ThMasonry.columnsFor(288, minColumnWidth: 240, gap: 16), 1);
      expect(ThMasonry.columnsFor(496, minColumnWidth: 240, gap: 16), 2);
      expect(ThMasonry.columnsFor(1160, minColumnWidth: 240, gap: 16), 4);
      expect(ThMasonry.columnsFor(1160, minColumnWidth: 240, gap: 16, maxColumns: 3), 3);
    });

    testWidgets('balances cards down the columns, in order', (tester) async {
      await _pumpAt(
        tester,
        520,
        Align(
          alignment: Alignment.topLeft,
          child: SizedBox(
            width: 496,
            child: ThMasonry(
              children: [
                for (final (i, h) in [100.0, 40.0, 60.0, 100.0].indexed) SizedBox(key: ValueKey(i), height: h),
              ],
            ),
          ),
        ),
      );
      Offset at(int i) => tester.getTopLeft(find.byKey(ValueKey(i)));
      // 100 + 16 + 40 = 156 | 60 + 16 + 100 = 176: the shortest split that keeps the order
      expect(at(0), Offset.zero);
      expect(at(1), const Offset(0, 116));
      expect(at(2), const Offset(256, 0));
      expect(at(3), const Offset(256, 76));
      expect(tester.getSize(find.byType(ThMasonry)).height, 176);
    });

    goldenTest('masonry', width: 560, () {
      const cards = [
        ('Toán lớp 6', '36 bài học, từ số tự nhiên đến hình học phẳng.'),
        ('Tiếng Anh', 'Mỗi ngày 15 phút.'),
        ('Ngữ văn lớp 9', 'Ôn thi vào lớp 10: nghị luận, đọc hiểu và 20 đề luyện có lời giải.'),
        ('Vật lý', 'Chuyển động, lực, năng lượng.'),
        ('Lập trình Python', 'Biến, vòng lặp, hàm, rồi một trò chơi nhỏ.'),
      ];
      return Builder(
        builder: (context) => ThMasonry(
          minColumnWidth: 200,
          children: [
            for (final (t, b) in cards)
              ThCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t, style: context.th.text.title),
                    Text(b, style: context.th.text.small),
                  ],
                ),
              ),
          ],
        ),
      );
    });
  });

  group('ThSplitter', () {
    Widget splitter({ValueChanged<double>? onChanged}) => SizedBox(
      width: 412,
      height: 200,
      child: ThSplitter(
        start: const _Box('Soạn'),
        end: const _Box('Xem trước'),
        min: 20,
        max: 80,
        step: 10,
        onSizeChanged: onChanged,
      ),
    );

    testWidgets('keyboard: arrows step, Home / End jump; an adjustable for screen readers', (tester) async {
      final handle = tester.ensureSemantics();
      final values = <double>[];
      await _pumpAt(
        tester,
        420,
        Align(
          alignment: Alignment.topLeft,
          child: splitter(onChanged: values.add),
        ),
      );
      final node = find.bySemanticsLabel('Đổi kích thước khung');
      expect(tester.getSemantics(node).value, '50%');
      expect(tester.getSize(find.text('Soạn')).width, lessThanOrEqualTo(200));

      FocusManager.instance.highlightStrategy = FocusHighlightStrategy.alwaysTraditional;
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.pump();
      expect(values, [60, 70, 60, 80, 80, 20]);
      expect(tester.getSemantics(node).value, '20%');
      handle.dispose();
    });

    testWidgets('dragging the bar resizes the start pane', (tester) async {
      final values = <double>[];
      await _pumpAt(
        tester,
        420,
        Align(
          alignment: Alignment.topLeft,
          child: splitter(onChanged: values.add),
        ),
      );
      // the bar is centred at 200 + 6 (12 wide, after a 200 start pane)
      await tester.timedDragFrom(const Offset(206, 100), const Offset(-100, 0), const Duration(milliseconds: 200));
      await tester.pump();
      expect(values.last, 25);
      expect(tester.getSize(find.byType(ThSplitter)).width, 412);
    });

    goldenTest('splitter', () {
      return Samples(
        [
          const SizedBox(
            height: 120,
            child: ThSplitter(start: _Box('Soạn', height: 120), end: _Box('Xem trước', height: 120)),
          ),
          const SizedBox(
            height: 160,
            child: ThSplitter(
              orientation: ThSplitterOrientation.vertical,
              initialSize: 40,
              start: _Box('Trên', height: 160),
              end: _Box('Dưới', height: 160),
            ),
          ),
        ],
        stretch: true,
        gap: 24,
      );
    });
  });

  group('ThPageHeader', () {
    testWidgets('title is a heading; back calls back; actions wrap under the title on a phone', (tester) async {
      final handle = tester.ensureSemantics();
      var backs = 0;
      await _pumpAt(
        tester,
        320,
        ThPageHeader(
          title: 'Lớp 9A',
          description: '32 học sinh',
          onBack: () => backs++,
          actions: [ThButton(label: 'Thêm học sinh', onPressed: () {})],
        ),
      );
      expect(tester.getSemantics(find.text('Lớp 9A')).flagsCollection.isHeader, isTrue);
      await tester.tap(find.text('Quay lại'));
      expect(backs, 1);
      expect(
        tester.getTopLeft(find.text('Thêm học sinh')).dy,
        greaterThan(tester.getBottomLeft(find.text('32 học sinh')).dy),
      );
      expect(tester.getTopLeft(find.text('Lớp 9A')).dx, 0, reason: 'no side padding of its own');
      handle.dispose();
    });

    goldenTest('page_header', width: 720, () {
      return Samples(
        [
          ThPageHeader(
            title: 'Lớp 9A · Toán',
            description: '32 học sinh · năm học 2026–2027',
            onBack: () {},
            backLabel: 'Lớp học',
            actions: [
              ThButton(label: 'Xuất bảng điểm', onPressed: () {}, variant: ThButtonVariant.secondary),
              ThButton(label: 'Thêm học sinh', onPressed: () {}),
            ],
          ),
          Builder(
            builder: (context) => ThPageHeader(
              title: 'Chính sách bảo mật',
              breadcrumb: Text('Trang chủ / Pháp lý', style: context.th.text.small),
            ),
          ),
        ],
        stretch: true,
        gap: 32,
      );
    });
  });

  group('ThAppShell', () {
    Widget shell({List<ThAppShellNavItem> nav = _nav, Widget? footer}) => ThAppShell(
      brand: const Text('thichhoc', key: ValueKey('brand')),
      nav: nav,
      footer: footer,
      body: const ThPageHeader(title: 'Lớp học của tôi'),
    );

    for (final width in [320.0, 1280.0]) {
      testWidgets('without nav the logo edge is the content edge (${width.toInt()})', (tester) async {
        await _pumpAt(tester, width, shell(nav: const [], footer: const Text('© thichhoc')));
        final logo = tester.getTopLeft(find.byKey(const ValueKey('brand'))).dx;
        final title = tester.getTopLeft(find.text('Lớp học của tôi')).dx;
        final footer = tester.getTopLeft(find.text('© thichhoc')).dx;
        expect(title, logo);
        expect(footer, logo);
        final gutter = thPageGutter(width);
        expect(logo, width <= ThSize.pageWidth ? gutter : (width - ThSize.pageWidth) / 2 + gutter);
        expect(tester.takeException(), isNull);
      });
    }

    testWidgets('phones get the bottom bar; lg gets the side nav, collapsible', (tester) async {
      final handle = tester.ensureSemantics();
      await _pumpAt(tester, 360, shell());
      expect(find.text('Cài đặt'), findsOneWidget);
      expect(tester.getBottomLeft(find.text('Cài đặt')).dy, greaterThan(800 - ThSize.bottomNavHeight));
      expect(find.bySemanticsLabel('Thu gọn thanh bên'), findsNothing);
      final home = tester.getSemantics(find.bySemanticsLabel('Trang chủ'));
      expect(home.flagsCollection.isSelected.toBoolOrNull(), isTrue);

      await _pumpAt(tester, 1280, shell());
      expect(
        tester.getTopLeft(find.byIcon(LucideIcons.house)).dx,
        ThSpace.gutterWide,
        reason: 'icons on the logo edge',
      );
      expect(tester.getTopLeft(find.byKey(const ValueKey('brand'))).dx, ThSpace.gutterWide);
      await tester.tap(find.bySemanticsLabel('Thu gọn thanh bên'));
      await tester.pumpAndSettle();
      expect(find.text('Lớp học'), findsNothing, reason: 'icons only');
      expect(find.bySemanticsLabel('Lớp học'), findsOneWidget, reason: 'the name stays for screen readers');
      await tester.tap(find.bySemanticsLabel('Mở rộng thanh bên'));
      await tester.pumpAndSettle();
      expect(find.text('Lớp học'), findsOneWidget);
      expect(tester.takeException(), isNull);
      handle.dispose();
    });

    goldenTest(
      'app_shell_phone',
      width: 360,
      height: 640,
      () => SizedBox(height: 600, child: shell(footer: const Text('© 2026 thichhoc'))),
    );
    goldenTest('app_shell_wide', width: 1100, height: 560, () => SizedBox(height: 520, child: shell()));
  });
}
