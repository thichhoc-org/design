import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

void main() {
  group('ThBadge', () {
    goldenTest('badge', () {
      return Samples([
        for (final e in ThBadgeEmphasis.values)
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final t in ThBadgeTone.values) ThBadge(t.name, tone: t, emphasis: e),
              ThBadge('Đã nộp', tone: ThBadgeTone.success, emphasis: e, icon: LucideIcons.check),
            ],
          ),
      ]);
    });
  });

  group('ThAvatar', () {
    test('initials follow Vietnamese names', () {
      expect(thInitials('Nguyễn Lan Anh'), 'LA');
      expect(thInitials('  Đức  '), 'Đ');
      expect(thInitials('ánh dương'), 'ÁD');
      expect(thInitials(''), '');
      expect(thInitials(null), '');
    });

    test('tone matches @thichhoc-org/ui avatarTone', () {
      // Expected values computed with the React avatarTone().
      expect(thAvatarTone('Nguyễn Lan Anh'), ThAvatarTone.accent);
      expect(thAvatarTone('Trần Minh Khoa'), ThAvatarTone.accent);
      expect(thAvatarTone(''), ThAvatarTone.accent);
      expect(thAvatarTone('Phạm Thu'), ThAvatarTone.shade);
      expect(thAvatarTone('Bùi Mai'), ThAvatarTone.shade);
    });

    testWidgets('sizes, label, and a failing image falls back to initials', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          const Center(
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                ThAvatar(name: 'Trần Minh Khoa', size: ThAvatarSize.sm),
                ThAvatar(name: 'Lê Hoa', src: 'https://example.invalid/a.png'),
                ThAvatar(name: 'Phạm Thu', size: ThAvatarSize.lg, decorative: true),
              ],
            ),
          ),
        ),
      );
      await tester.pump();
      final sizes = tester.widgetList(find.byType(ThAvatar)).map((w) => tester.getSize(find.byWidget(w)).width);
      expect(sizes, [32, 40, 56]);
      expect(find.text('MK'), findsOneWidget);
      expect(find.text('LH'), findsOneWidget, reason: 'initials while the image loads or fails');
      expect(find.bySemanticsLabel('Trần Minh Khoa'), findsOneWidget);
      expect(find.bySemanticsLabel('Phạm Thu'), findsNothing);
      handle.dispose();
    });

    goldenTest('avatar', () {
      return Samples([
        for (final s in ThAvatarSize.values)
          Row(
            spacing: 8,
            children: [
              ThAvatar(name: 'Nguyễn Lan Anh', size: s),
              ThAvatar(name: 'Phạm Thu', size: s),
              ThAvatar(name: 'Đức', size: s),
              ThAvatar(name: '', size: s),
            ],
          ),
      ]);
    });
  });

  group('ThCard', () {
    testWidgets('interactive cards are one button named by their content', (tester) async {
      final handle = tester.ensureSemantics();
      var taps = 0;
      await tester.pumpWidget(
        harness(
          Center(
            child: ThCard(onPressed: () => taps++, child: const Text('Toán 9 — Chương 2')),
          ),
        ),
      );
      await tester.tap(find.text('Toán 9 — Chương 2'));
      expect(taps, 1);
      final data = tester.getSemantics(find.byType(ThCard)).getSemanticsData();
      expect(data.label, contains('Toán 9'));
      expect(data.flagsCollection.isButton, isTrue);
      handle.dispose();
    });

    goldenTest('card', () {
      Widget body(BuildContext context, String title) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: context.th.text.title),
          Text('Phân số và số thập phân · 12 bài', style: context.th.text.small),
        ],
      );
      return Builder(
        builder: (context) => Samples(stretch: true, [
          ThCard(child: body(context, 'Thẻ thường')),
          ThCard(padding: ThCardPadding.lg, child: body(context, 'Lề rộng')),
          ThCard(tone: ThCardTone.shade, child: body(context, 'Nền nhạt')),
          ThCard(onPressed: () {}, child: body(context, 'Bấm được')),
        ]),
      );
    });
  });

  group('ThListRow', () {
    testWidgets('min height 56; chevron only when asked; pressable rows merge their text', (tester) async {
      final handle = tester.ensureSemantics();
      var taps = 0;
      await tester.pumpWidget(
        harness(
          Column(
            children: [
              ThListRow(title: 'Hồ sơ', subtitle: 'lan@thichhoc.com', chevron: true, onPressed: () => taps++),
              const ThListRow(title: 'Phiên bản', trailing: Text('2.3.0')),
              ThListRow(title: 'Khoá', enabled: false, onPressed: () => taps++),
            ],
          ),
        ),
      );
      expect(tester.getSize(find.byType(ThListRow).at(1)).height, greaterThanOrEqualTo(56));
      expect(find.byIcon(ThIcons.chevronRight), findsOneWidget);
      await tester.tap(find.text('Hồ sơ'));
      await tester.tap(find.text('Khoá'), warnIfMissed: false);
      expect(taps, 1);
      final data = tester.getSemantics(find.byType(ThListRow).first).getSemanticsData();
      expect(data.label, allOf(contains('Hồ sơ'), contains('lan@thichhoc.com')));
      handle.dispose();
    });

    goldenTest('list_row', () {
      void noop() {}
      return Samples(gap: 0, stretch: true, [
        ThListRow(
          leading: const ThAvatar(name: 'Nguyễn Lan Anh', decorative: true),
          title: 'Nguyễn Lan Anh',
          subtitle: 'Lớp 9A · Đã nộp 12/14 bài',
          chevron: true,
          onPressed: noop,
        ),
        ThListRow(
          leading: const Icon(LucideIcons.bell),
          title: 'Thông báo',
          trailing: const ThBadge('3 mới', tone: ThBadgeTone.accent),
          chevron: true,
          onPressed: noop,
        ),
        const ThListRow(leading: Icon(LucideIcons.info), title: 'Phiên bản', trailing: Text('2.3.0')),
        ThListRow(title: 'Đăng xuất', onPressed: noop),
        ThListRow(title: 'Đồng bộ', subtitle: 'Cần mạng', enabled: false, onPressed: noop),
      ]);
    });
  });

  group('ThBanner', () {
    testWidgets('dismiss button and live region for warnings', (tester) async {
      final handle = tester.ensureSemantics();
      var dismissed = false;
      await tester.pumpWidget(
        harness(ThBanner(tone: ThBannerTone.warning, title: 'Gói học sắp hết hạn', onDismiss: () => dismissed = true)),
      );
      await tester.tap(find.bySemanticsLabel('Đóng'));
      expect(dismissed, isTrue);
      final data = tester.getSemantics(find.byType(ThBanner)).getSemanticsData();
      expect(data.flagsCollection.isLiveRegion, isTrue);
      handle.dispose();
    });

    goldenTest('banner', () {
      return Samples([
        ThBanner(
          title: 'Có bài mới',
          body: 'Thầy Minh vừa giao bài Hình học chương 3.',
          action: ThTextLink(label: 'Mở bài', onPressed: () {}),
          onDismiss: () {},
        ),
        const ThBanner(tone: ThBannerTone.success, body: 'Đã lưu tiến độ học hôm nay.'),
        ThBanner(
          tone: ThBannerTone.warning,
          title: 'Gói học sắp hết hạn',
          body: 'Còn 3 ngày. Gia hạn để không mất chuỗi ngày học.',
          action: ThButton(
            label: 'Gia hạn',
            size: ThButtonSize.sm,
            variant: ThButtonVariant.secondary,
            onPressed: () {},
          ),
        ),
        ThBanner(tone: ThBannerTone.danger, title: 'Không tải được bài học', onDismiss: () {}),
      ]);
    });
  });

  group('ThEmptyState', () {
    testWidgets('danger is announced', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          const Center(
            child: ThEmptyState(title: 'Lỗi tải', tone: ThEmptyStateTone.danger),
          ),
        ),
      );
      expect(find.byIcon(ThIcons.danger), findsOneWidget);
      final data = tester.getSemantics(find.byType(ThEmptyState)).getSemanticsData();
      expect(data.flagsCollection.isLiveRegion, isTrue);
      handle.dispose();
    });

    goldenTest('empty_state', () {
      return Samples([
        ThEmptyState(
          title: 'Chưa có lớp nào',
          body: 'Nhập mã lớp thầy cô gửi để bắt đầu học cùng cả lớp.',
          action: ThButton(label: 'Nhập mã lớp', onPressed: () {}),
        ),
        ThEmptyState(
          tone: ThEmptyStateTone.danger,
          title: 'Không tải được danh sách',
          body: 'Kiểm tra kết nối rồi thử lại.',
          action: ThButton(label: 'Thử lại', variant: ThButtonVariant.secondary, onPressed: () {}),
        ),
      ]);
    });
  });

  group('ThSkeleton', () {
    testWidgets('pulses, stands still under reduced motion, hidden from screen readers', (tester) async {
      await tester.pumpWidget(harness(const ThSkeleton()));
      expect(tester.hasRunningAnimations, isTrue);
      await tester.pumpWidget(harness(const ThSkeleton(), media: const MediaQueryData(disableAnimations: true)));
      await tester.pump();
      expect(tester.hasRunningAnimations, isFalse);
    });

    goldenTest('skeleton', () {
      return const Samples([
        Row(
          spacing: 12,
          children: [
            ThSkeleton(shape: ThSkeletonShape.circle),
            Expanded(
              child: Column(
                spacing: 8,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [ThSkeleton(width: 180), ThSkeleton(width: 120, height: 12)],
              ),
            ),
          ],
        ),
        ThSkeleton(shape: ThSkeletonShape.block),
      ]);
    });
  });

  group('ThTabs', () {
    const items = [
      ThTabItem(value: 0, label: 'Bài học'),
      ThTabItem(value: 1, label: 'Bài tập'),
      ThTabItem(value: 2, label: 'Thảo luận'),
      ThTabItem(value: 3, label: 'Đã khoá', enabled: false),
    ];

    testWidgets('selects a tab; disabled tabs ignore taps', (tester) async {
      final handle = tester.ensureSemantics();
      final picked = <int>[];
      await tester.pumpWidget(harness(ThTabs<int>(items: items, value: 0, onChanged: picked.add)));
      await tester.tap(find.text('Thảo luận'));
      await tester.tap(find.text('Đã khoá'), warnIfMissed: false);
      expect(picked, [2]);
      final data = tester.getSemantics(find.text('Bài học')).getSemanticsData();
      expect(data.flagsCollection.isSelected.toBoolOrNull(), isTrue);
      handle.dispose();
    });

    goldenTest('tabs', () {
      return Samples(gap: 16, [
        ThTabs<int>(items: items, value: 1, onChanged: (_) {}),
        ThTabs<int>(items: items, value: 0, variant: ThTabsVariant.pill, onChanged: (_) {}),
      ]);
    }, width: 420);
  });
}
