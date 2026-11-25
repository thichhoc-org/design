import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// A screen with one button that runs [open] with its context.
Widget _opener(void Function(BuildContext context) open) => Center(
  child: Builder(
    builder: (context) => ThButton(label: 'Mở', onPressed: () => open(context)),
  ),
);

void main() {
  group('ThDialog', () {
    testWidgets('returns the popped value; scrim tap and Esc close when dismissible', (tester) async {
      Future<bool?>? result;
      await tester.pumpWidget(
        harness(
          _opener(
            (context) => result = ThDialog.show<bool>(
              context,
              title: 'Xoá lớp?',
              body: 'Học sinh sẽ không còn thấy lớp này.',
              actions: (context) => [
                ThButton(label: 'Huỷ', variant: ThButtonVariant.ghost, onPressed: () => Navigator.pop(context, false)),
                ThButton(label: 'Xoá', variant: ThButtonVariant.danger, onPressed: () => Navigator.pop(context, true)),
              ],
            ),
          ),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      expect(find.text('Xoá lớp?'), findsOneWidget);
      await tester.tap(find.text('Xoá'));
      await tester.pumpAndSettle();
      expect(await result, isTrue);

      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Xoá lớp?'), findsNothing);
      expect(await result, isNull);

      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      await tester.tapAt(const Offset(4, 4));
      await tester.pumpAndSettle();
      expect(find.text('Xoá lớp?'), findsNothing);
    });

    testWidgets('not dismissible: Esc and scrim do nothing', (tester) async {
      await tester.pumpWidget(
        harness(_opener((context) => ThDialog.show<void>(context, title: 'Đang lưu', dismissible: false))),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.tapAt(const Offset(4, 4));
      await tester.pumpAndSettle();
      expect(find.text('Đang lưu'), findsOneWidget);
    });

    testWidgets('opens instantly under reduced motion', (tester) async {
      await tester.pumpWidget(
        harness(
          _opener((context) => ThDialog.show<void>(context, title: 'Nhanh')),
          media: const MediaQueryData(disableAnimations: true),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pump();
      await tester.pump();
      expect(tester.hasRunningAnimations, isFalse);
      expect(find.text('Nhanh'), findsOneWidget);
    });

    goldenTest(
      'dialog',
      () {
        return _opener(
          (context) => ThDialog.show<void>(
            context,
            title: 'Đổi tên lớp',
            body: 'Tên mới hiện với mọi học sinh trong lớp.',
            content: const ThTextField(label: 'Tên lớp', initialValue: 'Toán 9A — Thầy Minh'),
            actions: (context) => [
              ThButton(label: 'Huỷ', variant: ThButtonVariant.ghost, onPressed: () {}),
              ThButton(label: 'Lưu', onPressed: () {}),
            ],
          ),
        );
      },
      wholeScreen: true,
      width: 390,
      height: 640,
      setup: (tester) async {
        await tester.tap(find.text('Mở'));
        await tester.pumpAndSettle();
      },
    );
  });

  group('ThToast', () {
    testWidgets('shows, auto-dismisses after 4 s, one at a time', (tester) async {
      await tester.pumpWidget(harness(_opener((context) => ThToast.show(context, message: 'Đã lưu'))));
      await tester.tap(find.text('Mở'));
      await tester.pump();
      ThToast.show(tester.element(find.text('Mở')), message: 'Đã lưu lần hai');
      await tester.pumpAndSettle();
      expect(find.text('Đã lưu'), findsNothing);
      expect(find.text('Đã lưu lần hai'), findsOneWidget);
      await tester.pump(ThToast.defaultDuration);
      await tester.pumpAndSettle();
      expect(find.text('Đã lưu lần hai'), findsNothing);
    });

    testWidgets('the action runs and closes the toast; live region', (tester) async {
      final handle = tester.ensureSemantics();
      var undone = false;
      await tester.pumpWidget(
        harness(
          _opener(
            (context) => ThToast.show(
              context,
              message: 'Đã xoá bài',
              action: ThToastAction(label: 'Hoàn tác', onPressed: () => undone = true),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      final data = tester.getSemantics(find.byType(ThToast)).getSemanticsData();
      expect(data.flagsCollection.isLiveRegion, isTrue);
      await tester.tap(find.text('Hoàn tác'));
      await tester.pumpAndSettle();
      expect(undone, isTrue);
      expect(find.text('Đã xoá bài'), findsNothing);
      handle.dispose();
    });

    testWidgets('with a screen reader, a toast with an action stays', (tester) async {
      await tester.pumpWidget(
        harness(
          _opener(
            (context) => ThToast.show(
              context,
              message: 'Mất kết nối',
              action: ThToastAction(label: 'Thử lại', onPressed: () {}),
            ),
          ),
          media: const MediaQueryData(accessibleNavigation: true),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      await tester.pump(ThToast.defaultDuration * 2);
      expect(find.text('Mất kết nối'), findsOneWidget);
      ThToast.hide();
      await tester.pumpAndSettle();
      expect(find.text('Mất kết nối'), findsNothing);
    });

    goldenTest('toast', () {
      return Samples([
        const ThToast(message: 'Đã lưu bài làm'),
        ThToast(
          message: 'Đã xoá 3 thẻ',
          action: ThToastAction(label: 'Hoàn tác', onPressed: () {}),
        ),
        const ThToast(message: 'Nộp bài thành công', tone: ThToastTone.success),
        ThToast(
          message: 'Không gửi được, kiểm tra mạng',
          tone: ThToastTone.danger,
          action: ThToastAction(label: 'Thử lại', onPressed: () {}),
        ),
      ]);
    });
  });

  group('ThSheet', () {
    testWidgets('opens from the bottom, closes on scrim tap and on a downward swipe', (tester) async {
      await tester.pumpWidget(
        harness(
          _opener(
            (context) => ThSheet.show<void>(context, title: 'Sắp xếp', builder: (context) => const Text('Nội dung')),
          ),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      expect(find.text('Sắp xếp'), findsOneWidget);
      await tester.tapAt(const Offset(4, 4));
      await tester.pumpAndSettle();
      expect(find.text('Sắp xếp'), findsNothing);

      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      await tester.fling(find.text('Sắp xếp'), const Offset(0, 300), 1500);
      await tester.pumpAndSettle();
      expect(find.text('Sắp xếp'), findsNothing);
    });

    goldenTest(
      'sheet',
      () {
        return _opener(
          (context) => ThSheet.show<void>(
            context,
            title: 'Sắp xếp danh sách',
            builder: (context) => ThRadioGroup<int>(
              options: const [
                ThRadioOption(value: 0, label: 'Mới nhất'),
                ThRadioOption(value: 1, label: 'Tên A–Z'),
                ThRadioOption(value: 2, label: 'Điểm cao nhất'),
              ],
              value: 0,
              onChanged: (_) {},
            ),
            actions: (context) => [
              ThButton(label: 'Đặt lại', variant: ThButtonVariant.secondary, onPressed: () {}),
              ThButton(label: 'Áp dụng', onPressed: () {}),
            ],
          ),
        );
      },
      wholeScreen: true,
      width: 390,
      height: 640,
      setup: (tester) async {
        await tester.tap(find.text('Mở'));
        await tester.pumpAndSettle();
      },
    );

    goldenTest(
      'sheet_end',
      () {
        return _opener(
          (context) => ThSheet.show<void>(
            context,
            side: ThSheetSide.end,
            title: 'Bộ lọc',
            builder: (context) => Column(
              children: [
                ThCheckbox(label: 'Chưa nộp', value: true, onChanged: (_) {}),
                ThCheckbox(label: 'Quá hạn', value: false, onChanged: (_) {}),
              ],
            ),
          ),
        );
      },
      wholeScreen: true,
      width: 640,
      height: 420,
      setup: (tester) async {
        await tester.tap(find.text('Mở'));
        await tester.pumpAndSettle();
      },
    );
  });
}
