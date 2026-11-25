import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

void main() {
  group('ThIconButton', () {
    testWidgets('has a 44 hit area at both sizes and is named by its label', (tester) async {
      final handle = tester.ensureSemantics();
      var taps = 0;
      await tester.pumpWidget(
        harness(
          Center(
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                ThIconButton(icon: LucideIcons.bell, label: 'Thông báo', onPressed: () => taps++),
                ThIconButton(icon: LucideIcons.x, label: 'Đóng', size: ThIconButtonSize.sm, onPressed: () => taps++),
              ],
            ),
          ),
        ),
      );
      for (final b in tester.widgetList(find.byType(ThIconButton))) {
        expect(tester.getSize(find.byWidget(b)), const Size.square(ThSize.hit));
      }
      expect(find.bySemanticsLabel('Thông báo'), findsOneWidget);
      await tester.tap(find.byType(ThIconButton).first);
      await tester.tap(find.byType(ThIconButton).last);
      expect(taps, 2);
      handle.dispose();
    });

    goldenTest('icon_button', () {
      void noop() {}
      return Samples([
        for (final v in ThIconButtonVariant.values)
          Row(
            children: [
              for (final s in ThIconButtonSize.values)
                ThIconButton(icon: LucideIcons.heart, label: v.name, variant: v, size: s, onPressed: noop),
              ThIconButton(icon: LucideIcons.heart, label: 'Tắt', variant: v, onPressed: null),
            ],
          ),
      ]);
    });
  });

  group('ThTextLink', () {
    testWidgets('is a link, 44 tall, external adds a hint', (tester) async {
      final handle = tester.ensureSemantics();
      var taps = 0;
      await tester.pumpWidget(
        harness(
          Center(
            child: ThTextLink(label: 'Điều khoản', external: true, onPressed: () => taps++),
          ),
        ),
      );
      expect(tester.getSize(find.byType(ThTextLink)).height, ThSize.hit);
      expect(
        tester.getSemantics(find.byType(ThTextLink)),
        matchesSemantics(
          label: 'Điều khoản',
          hint: 'Mở ngoài ứng dụng',
          isLink: true,
          hasEnabledState: true,
          isEnabled: true,
          isFocusable: true,
          hasTapAction: true,
          hasFocusAction: true,
        ),
      );
      await tester.tap(find.byType(ThTextLink));
      expect(taps, 1);
      handle.dispose();
    });

    goldenTest('text_link', () {
      void noop() {}
      return Samples([
        ThTextLink(label: 'Xem tất cả', onPressed: noop),
        ThTextLink(label: 'Đổi mật khẩu', tone: ThTextLinkTone.ink, onPressed: noop),
        ThTextLink(label: 'Chính sách bảo mật', external: true, onPressed: noop),
        const ThTextLink(label: 'Không khả dụng', onPressed: null),
        Builder(
          builder: (context) => DefaultTextStyle(
            style: context.th.text.small,
            child: ThTextLink(label: 'Liên kết cỡ nhỏ', onPressed: noop),
          ),
        ),
        ThTextLink(label: 'Đang focus', onPressed: noop),
      ]);
    }, setup: focusLast<ThTextLink>);
  });

  group('ThSpinner', () {
    testWidgets('stands still under reduced motion', (tester) async {
      await tester.pumpWidget(
        harness(const Center(child: ThSpinner()), media: const MediaQueryData(disableAnimations: true)),
      );
      expect(tester.hasRunningAnimations, isFalse);
    });

    testWidgets('turns otherwise, says "Đang tải" by default, and is silent with label null', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(harness(const Center(child: ThSpinner())));
      expect(tester.hasRunningAnimations, isTrue);
      expect(find.bySemanticsLabel('Đang tải'), findsOneWidget);
      await tester.pumpWidget(harness(const Center(child: ThSpinner(label: null))));
      expect(find.bySemanticsLabel('Đang tải'), findsNothing);
      handle.dispose();
    });

    goldenTest('spinner', () {
      return Builder(
        builder: (context) => Row(
          spacing: 16,
          children: [
            const ThSpinner(size: ThSpinnerSize.sm),
            const ThSpinner(),
            ThSpinner(color: context.th.colors.danger),
          ],
        ),
      );
    });
  });
}
