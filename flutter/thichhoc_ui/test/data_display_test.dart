
import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// Sizes the test surface (logical pixels).
void _screen(WidgetTester tester, double width, [double height = 800]) {
  tester.view
    ..physicalSize = Size(width, height)
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
}

/// Lets flutter_svg finish decoding the illustrations (real async work).
Future<void> _settleSvgs(WidgetTester tester) async {
  for (var i = 0; i < 3; i++) {
    await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
    await tester.pump();
  }
}

const _people = [
  ThAvatarGroupItem(name: 'Nguyễn Lan Anh'),
  ThAvatarGroupItem(name: 'Trần Thu Hà'),
  ThAvatarGroupItem(name: 'Lê Minh Đức'),
  ThAvatarGroupItem(name: 'Phạm Quốc Bảo'),
  ThAvatarGroupItem(name: 'Võ Hoài Nam'),
  ThAvatarGroupItem(name: 'Đỗ Mai'),
  ThAvatarGroupItem(name: 'Hồ Thanh Tâm'),
];

const _profile = [
  ThDescriptionItem(label: 'Họ tên', value: 'Nguyễn Lan Anh'),
  ThDescriptionItem(label: 'Lớp', value: '6A'),
  ThDescriptionItem(label: 'Ngày sinh', value: '12/03/2014'),
  ThDescriptionItem(label: 'Địa chỉ', value: '12 Lê Lợi, Huế', span: 2),
];

void main() {
  group('ThCountBadge', () {
    testWidgets('caps at max with "+", hidden at 0 unless showZero, dot without a count', (tester) async {
      await tester.pumpWidget(
        harness(
          const Column(
            children: [
              ThCountBadge(count: 120, child: Icon(LucideIcons.bell)),
              ThCountBadge(count: 7, max: 5),
              ThCountBadge(count: 0, child: Text('A')),
              ThCountBadge(count: 0, showZero: true),
              ThCountBadge(dot: true, child: Text('B')),
            ],
          ),
        ),
      );
      expect(find.text('99+'), findsOneWidget);
      expect(find.text('5+'), findsOneWidget);
      expect(find.text('0'), findsOneWidget);
      expect(ThCountBadge.text(42), '42');
      expect(find.bySemanticsLabel(RegExp('99\\+ mới')), findsOneWidget);
      expect(find.bySemanticsLabel(RegExp('Có mục mới')), findsOneWidget);
      // count 0 without showZero draws only the anchor
      expect(find.descendant(of: find.byType(ThCountBadge).at(2), matching: find.byType(Stack)), findsNothing);
    });

    testWidgets('the label merges into the anchor button', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          Center(
            child: ThCountBadge(
              count: 3,
              label: '3 thông báo mới',
              child: ThIconButton(icon: LucideIcons.bell, label: 'Thông báo', onPressed: () {}),
            ),
          ),
        ),
      );
      final data = tester.getSemantics(find.byType(ThIconButton)).getSemanticsData();
      expect(data.label, contains('Thông báo'));
      expect(data.label, contains('3 thông báo mới'));
      expect(data.hasAction(SemanticsAction.tap), isTrue);
      handle.dispose();
    });

    goldenTest('count_badge', () {
      return const Samples([
        Row(
          spacing: 24,
          children: [
            ThCountBadge(count: 3, child: Icon(LucideIcons.bell, size: 24)),
            ThCountBadge(count: 120, child: Icon(LucideIcons.mail, size: 24)),
            ThCountBadge(dot: true, child: Icon(LucideIcons.messageCircle, size: 24)),
            ThCountBadge(
              count: 8,
              tone: ThCountBadgeTone.accent,
              overlap: ThCountBadgeOverlap.circle,
              child: ThAvatar(name: 'Nguyễn Lan Anh'),
            ),
            ThCountBadge(
              dot: true,
              tone: ThCountBadgeTone.accent,
              overlap: ThCountBadgeOverlap.circle,
              child: ThAvatar(name: 'Trần Thu Hà'),
            ),
          ],
        ),
        Row(
          spacing: 8,
          children: [
            Text('Tin nhắn'),
            ThCountBadge(count: 12),
            ThCountBadge(count: 5, tone: ThCountBadgeTone.neutral),
          ],
        ),
      ]);
    });
  });

  group('ThTag', () {
    testWidgets('closable: the ✕ is its own button named "Bỏ {label}"', (tester) async {
      var closed = 0;
      await tester.pumpWidget(harness(Center(child: ThTag('Hình học', onClose: () => closed++))));
      await tester.tap(find.bySemanticsLabel('Bỏ Hình học'));
      expect(closed, 1);
      expect(tester.getSize(find.byType(ThTag)).height, ThSize.hit);
    });

    testWidgets('checkable: a toggle; tapping flips it, disabled ignores taps', (tester) async {
      final handle = tester.ensureSemantics();
      bool? got;
      await tester.pumpWidget(
        harness(
          Column(
            children: [
              ThTag('Miễn phí', checked: false, onChanged: (v) => got = v),
              ThTag('Có phí', checked: true, onChanged: (v) => got = v, enabled: false),
            ],
          ),
        ),
      );
      expect(
        tester.getSemantics(find.text('Miễn phí')),
        isSemantics(label: 'Miễn phí', isButton: true, hasToggledState: true, isToggled: false, hasTapAction: true),
      );
      await tester.tap(find.text('Miễn phí'));
      expect(got, isTrue);
      got = null;
      await tester.tap(find.text('Có phí'));
      expect(got, isNull);
      expect(find.byIcon(ThIcons.check), findsOneWidget);
      handle.dispose();
    });

    goldenTest('tag', () {
      return Samples([
        const Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            ThTag('Toán'),
            ThTag('Lớp 6', tone: ThBadgeTone.accent),
            ThTag('Đã duyệt', tone: ThBadgeTone.success, icon: LucideIcons.check),
            ThTag('Sắp hết hạn', tone: ThBadgeTone.warning),
            ThTag('Lỗi', tone: ThBadgeTone.danger),
          ],
        ),
        Wrap(
          spacing: 8,
          children: [
            ThTag('Hình học', onClose: () {}),
            ThTag('Đại số', tone: ThBadgeTone.accent, onClose: () {}),
          ],
        ),
        Wrap(
          spacing: 8,
          children: [
            ThTag('Miễn phí', checked: true, onChanged: (_) {}),
            ThTag('Có phí', checked: false, onChanged: (_) {}),
            const ThTag('Tắt', checked: false, enabled: false),
          ],
        ),
      ]);
    });
  });

  group('ThCard sections', () {
    testWidgets('without sections it renders as before; with them, title is a heading', (tester) async {
      await tester.pumpWidget(harness(const ThCard(child: Text('Nội dung'))));
      final plain = tester.widget<AnimatedContainer>(find.byType(AnimatedContainer));
      expect(plain.padding, const EdgeInsets.all(16));

      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          ThCard(
            title: 'Toán lớp 6',
            actions: [ThButton(label: 'Mở', onPressed: () {})],
            child: const Text('Nội dung'),
          ),
        ),
      );
      expect(tester.getSemantics(find.text('Toán lớp 6')), isSemantics(label: 'Toán lớp 6', isHeader: true));
      expect(find.text('Mở'), findsOneWidget);
      handle.dispose();
    });

    testWidgets('loading replaces the body with skeletons', (tester) async {
      await tester.pumpWidget(harness(const ThCard(title: 'Lớp', loading: true, child: Text('Nội dung'))));
      expect(find.text('Nội dung'), findsNothing);
      expect(find.byType(ThSkeleton), findsNWidgets(3));
    });

    goldenTest('card_sections', () {
      return Samples([
        ThCard(
          cover: Builder(builder: (context) => Container(height: 96, color: context.th.colors.accentSoft)),
          title: 'Toán lớp 6',
          extra: const ThBadge('Mới', tone: ThBadgeTone.accent),
          actions: [
            ThButton(label: 'Xem', variant: ThButtonVariant.ghost, size: ThButtonSize.sm, onPressed: () {}),
            ThButton(label: 'Học tiếp', size: ThButtonSize.sm, onPressed: () {}),
          ],
          child: const Text('12 bài · 3 giờ học'),
        ),
        ThCard(
          title: 'Tuần này',
          tabs: ThTabs<String>(
            items: const [
              ThTabItem(value: 'a', label: 'Bài tập'),
              ThTabItem(value: 'b', label: 'Điểm'),
            ],
            value: 'a',
            onChanged: (_) {},
          ),
          child: const Text('3 bài cần nộp'),
        ),
        const ThCard(title: 'Đang tải', loading: true, child: SizedBox()),
      ], stretch: true);
    });
  });

  group('ThAvatarGroup', () {
    testWidgets('shows max avatars and "+N" read as "N người khác"', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          const Center(
            child: ThAvatarGroup(items: _people, max: 4, label: 'Lớp 6A'),
          ),
        ),
      );
      expect(find.byType(ThAvatar), findsNWidgets(4));
      expect(find.text('+3'), findsOneWidget);
      expect(find.bySemanticsLabel('3 người khác'), findsOneWidget);
      expect(find.bySemanticsLabel('Nguyễn Lan Anh'), findsOneWidget);
      handle.dispose();
    });

    goldenTest('avatar_group', () {
      return const Samples([
        ThAvatarGroup(items: _people, size: ThAvatarSize.sm),
        ThAvatarGroup(items: _people, max: 3),
        ThAvatarGroup(items: _people, max: 4, size: ThAvatarSize.lg),
      ]);
    });
  });

  group('ThAccordion', () {
    const items = [
      ThAccordionItem(value: 'fee', title: 'Học phí gồm những gì?', child: Text('Toàn bộ bài học và bài tập.')),
      ThAccordionItem(value: 'refund', title: 'Hoàn tiền thế nào?', child: Text('Trong 7 ngày đầu.')),
      ThAccordionItem(value: 'off', title: 'Mục bị khoá', child: Text('Ẩn'), enabled: false),
    ];

    bool expanded(WidgetTester tester, String title) {
      final node = tester.getSemantics(find.text(title));
      if (isSemantics(isExpanded: true).matches(node, {})) return true;
      expect(node, isSemantics(hasExpandedState: true, isExpanded: false));
      return false;
    }

    testWidgets('single: opening one closes the other; multiple keeps both', (tester) async {
      final handle = tester.ensureSemantics();
      Set<String>? last;
      await tester.pumpWidget(
        harness(ThAccordion(items: items, initialValue: const {'fee'}, onChanged: (v) => last = v)),
      );
      expect(expanded(tester, 'Học phí gồm những gì?'), isTrue);
      await tester.tap(find.text('Hoàn tiền thế nào?'));
      await tester.pumpAndSettle();
      expect(last, {'refund'});
      expect(expanded(tester, 'Học phí gồm những gì?'), isFalse);
      expect(expanded(tester, 'Hoàn tiền thế nào?'), isTrue);
      // a closed panel is out of the semantics tree
      expect(find.semantics.byLabel('Toàn bộ bài học và bài tập.'), findsNothing);
      await tester.tap(find.text('Mục bị khoá'));
      expect(last, {'refund'});

      await tester.pumpWidget(
        harness(ThAccordion(key: const ValueKey('m'), items: items, multiple: true, onChanged: (v) => last = v)),
      );
      await tester.tap(find.text('Học phí gồm những gì?'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Hoàn tiền thế nào?'));
      await tester.pumpAndSettle();
      expect(last, {'fee', 'refund'});
      handle.dispose();
    });

    testWidgets('controlled: value wins until the parent changes it', (tester) async {
      Set<String>? asked;
      await tester.pumpWidget(harness(ThAccordion(items: items, value: const {}, onChanged: (v) => asked = v)));
      await tester.tap(find.text('Học phí gồm những gì?'));
      await tester.pumpAndSettle();
      expect(asked, {'fee'});
      expect(tester.getSize(find.text('Toàn bộ bài học và bài tập.')).height, greaterThan(0));
      final panel = find.ancestor(of: find.text('Toàn bộ bài học và bài tập.'), matching: find.byType(ClipRect)).first;
      expect(tester.getSize(panel).height, 0);
    });

    goldenTest('accordion', () {
      return const Samples([
        ThAccordion(
          items: [
            ThAccordionItem(
              value: 'fee',
              title: 'Học phí gồm những gì?',
              child: Text('Toàn bộ bài học, bài tập và bài kiểm tra của khoá.'),
            ),
            ThAccordionItem(value: 'refund', title: 'Hoàn tiền thế nào?', child: Text('Trong 7 ngày đầu.')),
            ThAccordionItem(value: 'off', title: 'Mục bị khoá', child: Text('Ẩn'), enabled: false),
          ],
          initialValue: {'fee'},
        ),
        ThAccordion(
          variant: ThAccordionVariant.borderless,
          items: [
            ThAccordionItem(
              value: 'ch1',
              title: 'Chương 1: Số tự nhiên',
              child: ThAccordion(
                variant: ThAccordionVariant.borderless,
                items: [
                  ThAccordionItem(value: 'l1', title: 'Bài 1: Tập hợp', child: Text('12 phút')),
                  ThAccordionItem(value: 'l2', title: 'Bài 2: Phép cộng', child: Text('15 phút')),
                ],
                initialValue: {'l1'},
              ),
            ),
            ThAccordionItem(value: 'ch2', title: 'Chương 2: Phân số', child: Text('…')),
          ],
          initialValue: {'ch1'},
        ),
      ], stretch: true);
    });
  });

  group('ThDescriptionList', () {
    double width(WidgetTester tester, String text) =>
        tester.getSize(find.ancestor(of: find.text(text), matching: find.byType(MergeSemantics)).first).width;

    testWidgets('one column on phones, two from sm, three from lg; span takes more', (tester) async {
      _screen(tester, 360);
      await tester.pumpWidget(harness(const ThDescriptionList(items: _profile)));
      final phone = width(tester, 'Họ tên');
      _screen(tester, 700);
      await tester.pumpWidget(harness(const ThDescriptionList(items: _profile)));
      final sm = width(tester, 'Họ tên');
      _screen(tester, 1024);
      await tester.pumpWidget(harness(const ThDescriptionList(items: _profile)));
      final lg = width(tester, 'Họ tên');
      expect(phone, greaterThan(sm));
      expect(sm, greaterThan(lg));
      expect(width(tester, 'Địa chỉ'), greaterThan(lg * 2));
    });

    testWidgets('each pair is one node', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(harness(const ThDescriptionList(items: _profile)));
      expect(tester.getSemantics(find.text('Lớp')).label, 'Lớp\n6A');
      handle.dispose();
    });

    goldenTest('description_list', () {
      return const Samples([
        ThDescriptionList(title: 'Thông tin học sinh', items: _profile),
        ThDescriptionList(items: _profile, bordered: true),
        ThDescriptionList(
          items: _profile,
          bordered: true,
          layout: ThDescriptionLayout.horizontal,
          columns: ThGridSpan(base: 1),
        ),
        ThDescriptionList(items: _profile, layout: ThDescriptionLayout.horizontal, columns: ThGridSpan(base: 1)),
      ], stretch: true);
    }, width: 700);
  });

  group('ThList', () {
    Widget row(BuildContext context, String item, int i) => ThListRow(title: item);

    testWidgets('empty shows the default EmptyState; loading shows skeletons', (tester) async {
      await tester.pumpWidget(harness(ThList<String>(items: const [], itemBuilder: row)));
      expect(find.text('Chưa có dữ liệu'), findsOneWidget);
      await tester.pumpWidget(harness(ThList<String>(items: const ['a'], itemBuilder: row, loading: true)));
      expect(find.text('a'), findsNothing);
      expect(find.byType(ThSkeleton), findsWidgets);
    });

    testWidgets('load more calls back, shows busy, hides when there is no more', (tester) async {
      var asked = 0;
      Widget list({bool busy = false, bool more = true}) => harness(
        ThList<String>(
          items: const ['Bài 1', 'Bài 2'],
          itemBuilder: row,
          onLoadMore: () => asked++,
          loadingMore: busy,
          hasMore: more,
        ),
      );
      await tester.pumpWidget(list());
      await tester.tap(find.text('Tải thêm'));
      expect(asked, 1);
      await tester.pumpWidget(list(busy: true));
      expect(find.byType(ThSpinner), findsOneWidget);
      await tester.pumpWidget(list(more: false));
      expect(find.text('Tải thêm'), findsNothing);
    });

    testWidgets('grid mode puts columns side by side', (tester) async {
      _screen(tester, 1100);
      await tester.pumpWidget(
        harness(
          ThList<String>(
            items: const ['A', 'B', 'C', 'D'],
            grid: const ThListGrid(),
            itemBuilder: (context, s, i) => ThCard(child: Text(s)),
          ),
        ),
      );
      expect(tester.getTopLeft(find.text('A')).dy, tester.getTopLeft(find.text('C')).dy);
      expect(tester.getTopLeft(find.text('D')).dy, greaterThan(tester.getTopLeft(find.text('A')).dy));
    });

    goldenTest('list', () {
      return Samples([
        ThList<String>(
          header: const Text('Bài học'),
          footer: const Text('3 bài · 45 phút'),
          items: const ['Tập hợp', 'Phép cộng', 'Phép nhân'],
          itemBuilder: (context, s, i) => ThListRow(
            title: s,
            subtitle: '${12 + i * 3} phút',
            description: i == 0 ? 'Làm quen với tập hợp và cách viết một tập hợp.' : null,
            meta: i == 0 ? const [ThTag('Lý thuyết'), ThBadge('Mới', tone: ThBadgeTone.accent)] : const [],
            leading: const Icon(LucideIcons.bookOpen),
            chevron: true,
            onPressed: () {},
          ),
          onLoadMore: () {},
        ),
        ThList<String>(items: const [], itemBuilder: row, bordered: false),
        ThList<String>(items: const [], itemBuilder: row, loading: true),
      ], stretch: true);
    }, height: 1600);
  });

  group('ThStatistic and ThCountdown', () {
    testWidgets('formats for the locale; the delta has a word, not only a colour', (tester) async {
      await tester.pumpWidget(
        harness(
          const Column(
            children: [
              ThStatistic(
                label: 'Học sinh',
                value: 1248,
                delta: 12.5,
                deltaSuffix: '%',
                deltaLabel: 'so với tháng trước',
              ),
              ThStatistic(label: 'Điểm', value: 7.25, decimals: 1, delta: -3, positive: ThStatisticPositive.down),
              ThStatistic(label: 'Bài nộp', value: 40, delta: 0),
            ],
          ),
        ),
      );
      expect(find.textContaining('1.248'), findsOneWidget);
      expect(find.textContaining('7,3'), findsOneWidget);
      expect(find.textContaining('Tăng 12,5% so với tháng trước'), findsOneWidget);
      expect(find.textContaining('Giảm 3'), findsOneWidget);
      expect(find.textContaining('Không đổi'), findsOneWidget);
    });

    testWidgets('countdown ticks every second and finishes once', (tester) async {
      var now = DateTime(2026, 11, 26, 8);
      ThCountdown.now = () => now;
      addTearDown(() => ThCountdown.now = DateTime.now);
      var finished = 0;
      await tester.pumpWidget(
        harness(ThCountdown(label: 'Còn lại', target: now.add(const Duration(seconds: 2)), onFinish: () => finished++)),
      );
      expect(find.textContaining('00:00:02'), findsOneWidget);
      now = now.add(const Duration(seconds: 1));
      await tester.pump(const Duration(seconds: 1));
      expect(find.textContaining('00:00:01'), findsOneWidget);
      now = now.add(const Duration(seconds: 1));
      await tester.pump(const Duration(seconds: 1));
      expect(find.textContaining('00:00:00'), findsOneWidget);
      now = now.add(const Duration(seconds: 5));
      await tester.pump(const Duration(seconds: 5));
      expect(finished, 1);
      expect(
        ThCountdown.format(const Duration(days: 2, hours: 3, minutes: 4, seconds: 5), ThStrings.vi),
        '2 ngày 03:04:05',
      );
    });

    goldenTest('statistic', () {
      final now = DateTime(2026, 11, 26, 8);
      ThCountdown.now = () => now;
      return Samples([
        const ThStatistic(
          label: 'Học sinh đang học',
          value: 1248,
          suffix: 'người',
          delta: 12,
          deltaSuffix: '%',
          deltaLabel: 'so với tháng trước',
        ),
        const ThStatistic(
          label: 'Bài nộp trễ',
          value: 18,
          delta: -4,
          positive: ThStatisticPositive.down,
          deltaLabel: 'so với tuần trước',
        ),
        const ThStatistic(label: 'Doanh thu', value: 12500000, suffix: 'đ', delta: 0, size: ThStatisticSize.lg),
        const ThStatistic(label: 'Đang tải', loading: true),
        ThCountdown(label: 'Còn lại', target: now.add(const Duration(days: 1, hours: 2, minutes: 3, seconds: 4))),
      ]);
    });
  });

  group('ThTimeline', () {
    const events = [
      ThTimelineItem(
        time: '08:30 · Hôm nay',
        title: 'Nộp bài tập 3',
        body: 'Trễ 10 phút.',
        tone: ThTimelineTone.warning,
      ),
      ThTimelineItem(time: '09:10', title: 'Đã chấm điểm', body: '8,5 điểm', tone: ThTimelineTone.success),
      ThTimelineItem(time: '10:00', title: 'Thầy cô nhận xét', dot: LucideIcons.messageCircle),
    ];

    testWidgets('alternate falls back to start below sm; pending adds a status item', (tester) async {
      _screen(tester, 360);
      await tester.pumpWidget(harness(const ThTimeline(items: events, mode: ThTimelineMode.alternate, pending: true)));
      final a = tester.getTopLeft(find.text('Nộp bài tập 3')).dx;
      final b = tester.getTopLeft(find.text('Đã chấm điểm')).dx;
      expect(a, b);
      expect(find.text('Đang tiếp diễn'), findsOneWidget);

      _screen(tester, 800);
      await tester.pumpWidget(harness(const ThTimeline(items: events, mode: ThTimelineMode.alternate)));
      // odd items move to the start side, their text towards the rail
      expect(tester.getTopRight(find.text('Đã chấm điểm')).dx, lessThan(400));
      expect(tester.getTopLeft(find.text('Nộp bài tập 3')).dx, greaterThan(400));
    });

    goldenTest('timeline', () {
      return const Samples([
        ThTimeline(items: events, pending: true),
        ThTimeline(items: events, mode: ThTimelineMode.alternate),
      ], stretch: true);
    }, width: 640);
  });

  group('ThEmptyState illustration', () {
    testWidgets('draws the brand drawing instead of the icon tile, decorative', (tester) async {
      await tester.pumpWidget(
        harness(const ThEmptyState(title: 'Không có kết quả', illustration: ThEmptyStateIllustration.search)),
      );
      expect(find.byType(SvgPicture), findsOneWidget);
      expect(find.byIcon(ThIcons.empty), findsNothing);
      expect(tester.getSize(find.byType(SvgPicture)), ThEmptyState.illustrationSize);
      expect(ThEmptyStateIllustration.offline.asset, 'assets/illustrations/empty_offline.svg');
    });

    goldenTest(
      'empty_state_illustrations',
      () => const Samples([
        ThEmptyState(
          title: 'Chưa có lớp nào',
          body: 'Tạo lớp đầu tiên để mời học sinh.',
          illustration: ThEmptyStateIllustration.empty,
        ),
        ThEmptyState(title: 'Không có kết quả', illustration: ThEmptyStateIllustration.search),
        ThEmptyState(title: 'Chưa có tin nhắn', illustration: ThEmptyStateIllustration.inbox),
        ThEmptyState(title: 'Mất kết nối', illustration: ThEmptyStateIllustration.offline),
      ]),
      setup: _settleSvgs,
      height: 1600,
    );
  });
}
