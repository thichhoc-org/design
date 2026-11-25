import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart' show Material;
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// A screen with one button that runs [open] with its context.
Widget _opener(void Function(BuildContext context) open) => Center(
  child: Builder(
    builder: (context) => ThButton(label: 'Mở', onPressed: () => open(context)),
  ),
);

/// Sizes the test surface (logical pixels).
void _screen(WidgetTester tester, double width, double height) {
  tester.view
    ..physicalSize = Size(width, height)
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
}

/// The drawn panel of an open dialog or sheet (its Material).
Finder _panel<T>() => find.descendant(of: find.byType(T), matching: find.byType(Material)).first;

/// Lets flutter_svg finish decoding the illustrations (real async work).
Future<void> _settleSvgs(WidgetTester tester) async {
  for (var i = 0; i < 3; i++) {
    await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
    await tester.pump();
  }
}

void main() {
  group('ThBanner (#35)', () {
    tearDown(() => ThBanner.dismissals = ThMemoryDismissals());

    testWidgets('dismissKey: closing remembers it, a new banner with the key does not build', (tester) async {
      var dismissed = 0;
      Widget banner() => harness(
        ThBanner(title: 'Bảo trì tối nay', dismissKey: 'maintenance', onDismiss: () => dismissed++),
      );
      await tester.pumpWidget(banner());
      expect(find.text('Bảo trì tối nay'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Đóng'));
      await tester.pump();
      expect(find.text('Bảo trì tối nay'), findsNothing);
      expect(dismissed, 1);
      expect(ThBanner.dismissals.contains('maintenance'), isTrue);

      await tester.pumpWidget(const SizedBox());
      await tester.pumpWidget(banner());
      expect(find.text('Bảo trì tối nay'), findsNothing);
      ThBanner.dismissals.remove('maintenance');
      await tester.pump();
      expect(find.text('Bảo trì tối nay'), findsOneWidget);
    });

    testWidgets('fullWidth spans its parent with square corners', (tester) async {
      await tester.pumpWidget(harness(const Align(alignment: Alignment.topCenter, child: ThBanner(body: 'Tin', fullWidth: true))));
      expect(tester.getSize(find.byType(ThBanner)).width, tester.view.physicalSize.width / tester.view.devicePixelRatio);
    });

    goldenTest('banner_page', () {
      return Samples(stretch: true, [
        ThBanner(
          fullWidth: true,
          title: 'Lớp học sẽ bảo trì 22:00–23:00 tối nay',
          action: ThTextLink(label: 'Chi tiết', onPressed: () {}),
          dismissKey: 'golden-maintenance',
        ),
        const ThBanner(fullWidth: true, tone: ThBannerTone.warning, body: 'Gói học sắp hết hạn: còn 3 ngày.'),
      ]);
    }, width: 640);
  });

  group('ThToast (#35)', () {
    testWidgets('loading stays, then update turns it into success and restarts the timer', (tester) async {
      late ThToastController t;
      await tester.pumpWidget(
        harness(_opener((context) => t = ThToast.show(context, message: 'Đang lưu…', tone: ThToastTone.loading))),
      );
      await tester.tap(find.text('Mở'));
      await tester.pump(ThToast.actionDuration * 2);
      expect(find.text('Đang lưu…'), findsOneWidget);
      expect(find.byType(ThSpinner), findsOneWidget);
      t.update(message: 'Đã lưu', tone: ThToastTone.success);
      await tester.pump();
      expect(find.text('Đã lưu'), findsOneWidget);
      expect(find.byType(ThSpinner), findsNothing);
      expect(t.isOpen, isTrue);
      await tester.pump(ThToast.defaultDuration);
      await tester.pumpAndSettle();
      expect(find.text('Đã lưu'), findsNothing);
      expect(t.isOpen, isFalse);
    });

    testWidgets('promise: success and error messages on the same toast', (tester) async {
      await tester.pumpWidget(harness(_opener((_) {})));
      final context = tester.element(find.text('Mở'));

      final ok = Completer<int>();
      final value = ThToast.promise(
        context,
        ok.future,
        loading: 'Đang tải lên',
        success: (n) => 'Đã tải lên $n tệp',
        error: (_) => 'Không tải lên được',
      );
      await tester.pump();
      expect(find.text('Đang tải lên'), findsOneWidget);
      ok.complete(3);
      expect(await value, 3);
      await tester.pump();
      expect(find.text('Đã tải lên 3 tệp'), findsOneWidget);
      expect(find.byType(ThToast), findsOneWidget);

      final failing = Completer<int>();
      final failed = ThToast.promise(
        context,
        failing.future,
        loading: 'Đang gửi',
        success: (_) => 'Đã gửi',
        error: (_) => 'Không gửi được',
      );
      await tester.pump();
      failing.completeError(StateError('offline'));
      await expectLater(failed, throwsStateError);
      await tester.pump();
      expect(find.text('Không gửi được'), findsOneWidget);
      ThToast.hide();
      await tester.pumpAndSettle();
    });

    testWidgets('clears the bottom safe area and a bottom bar', (tester) async {
      _screen(tester, 390, 800);
      await tester.pumpWidget(
        harness(
          ThBottomBarInset(height: ThSize.bottomNavHeight, child: _opener((c) => ThToast.show(c, message: 'Đã lưu'))),
          media: const MediaQueryData(size: Size(390, 800), padding: EdgeInsets.only(bottom: 34)),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      final bottom = tester.getBottomLeft(find.byType(ThToast)).dy;
      expect(bottom, closeTo(800 - 34 - ThSize.bottomNavHeight - ThSpace.gutter, 1));
      ThToast.hide();
      await tester.pumpAndSettle();
    });

    testWidgets('inside a ThAppShell with nav on a phone, the toast clears its bottom bar', (tester) async {
      _screen(tester, 390, 800);
      await tester.pumpWidget(
        harness(
          ThAppShell(
            nav: [
              ThAppShellNavItem(label: 'Trang chủ', icon: LucideIcons.house, onPressed: () {}, current: true),
              ThAppShellNavItem(label: 'Lớp', icon: LucideIcons.users, onPressed: () {}),
            ],
            body: Builder(builder: (c) => ThButton(label: 'Mở', onPressed: () => ThToast.show(c, message: 'Đã lưu'))),
          ),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      expect(
        tester.getBottomLeft(find.byType(ThToast)).dy,
        closeTo(800 - ThSize.bottomNavHeight - ThSpace.gutter, 1),
      );
      ThToast.hide();
      await tester.pumpAndSettle();
    });

    goldenTest('toast_loading', () {
      return Samples([
        ThToast(message: 'Đang lưu bài làm…', tone: ThToastTone.loading, onClose: () {}),
        ThToast(message: 'Đã lưu bài làm', tone: ThToastTone.success, onClose: () {}),
      ]);
    });
  });

  group('ThNotification', () {
    testWidgets('top-end corner from sm, newest on top, at most three, 8 s', (tester) async {
      _screen(tester, 1024, 700);
      await tester.pumpWidget(harness(_opener((_) {})));
      final context = tester.element(find.text('Mở'));
      for (final t in ['Một', 'Hai', 'Ba', 'Bốn']) {
        ThNotification.show(context, title: t, body: 'Nội dung $t');
      }
      await tester.pumpAndSettle();
      expect(find.text('Một'), findsNothing);
      expect(find.byType(ThNotification), findsNWidgets(3));
      expect(tester.getTopLeft(find.text('Bốn')).dy, lessThan(tester.getTopLeft(find.text('Hai')).dy));
      final card = tester.getRect(find.byType(ThNotification).first);
      expect(card.width, ThNotification.width);
      expect(card.right, closeTo(1024 - ThSpace.gutter, 1));
      expect(card.top, closeTo(ThSpace.gutter, 1));
      await tester.pump(ThNotification.defaultDuration);
      await tester.pumpAndSettle();
      expect(find.byType(ThNotification), findsNothing);
    });

    testWidgets('on a phone: top, full width, below the safe area; with actions it stays', (tester) async {
      _screen(tester, 390, 800);
      var opened = false;
      await tester.pumpWidget(
        harness(
          _opener(
            (c) => ThNotification.show(
              c,
              title: 'Bài nộp mới',
              tone: ThNotificationTone.info,
              actions: [ThNotificationAction(label: 'Xem bài', onPressed: () => opened = true)],
            ),
          ),
          media: const MediaQueryData(size: Size(390, 800), padding: EdgeInsets.only(top: 47)),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      final card = tester.getRect(find.byType(ThNotification));
      expect(card.left, closeTo(ThSpace.gutter, 1));
      expect(card.right, closeTo(390 - ThSpace.gutter, 1));
      expect(card.top, closeTo(47 + ThSpace.gutter, 1));
      await tester.pump(ThNotification.defaultDuration * 2);
      expect(find.text('Bài nộp mới'), findsOneWidget);
      await tester.tap(find.text('Xem bài'));
      await tester.pumpAndSettle();
      expect(opened, isTrue);
      expect(find.text('Bài nộp mới'), findsNothing);
    });

    testWidgets('the controller and the × close it; region and live region', (tester) async {
      final handle = tester.ensureSemantics();
      late ThNotificationController n;
      await tester.pumpWidget(harness(_opener((c) => n = ThNotification.show(c, title: 'Xuất xong'))));
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      expect(find.bySemanticsLabel('Bảng thông báo'), findsOneWidget);
      expect(tester.getSemantics(find.byType(ThNotification)).getSemanticsData().flagsCollection.isLiveRegion, isTrue);
      n.close();
      await tester.pumpAndSettle();
      expect(find.text('Xuất xong'), findsNothing);

      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      await tester.tap(find.bySemanticsLabel('Đóng'));
      await tester.pumpAndSettle();
      expect(find.text('Xuất xong'), findsNothing);
      handle.dispose();
    });

    goldenTest('notification', () {
      return Samples([
        ThNotification(
          title: 'Bài nộp mới',
          body: 'Lan Anh vừa nộp bài Hình học chương 3.',
          tone: ThNotificationTone.info,
          actions: [
            ThNotificationAction(label: 'Để sau', onPressed: () {}),
            ThNotificationAction(label: 'Xem bài', onPressed: () {}),
          ],
          onClose: () {},
        ),
        ThNotification(title: 'Đã xuất bảng điểm', tone: ThNotificationTone.success, onClose: () {}),
        ThNotification(
          title: 'Dung lượng sắp đầy',
          body: 'Còn 200 MB. Xoá bớt tệp cũ để tải lên tiếp.',
          tone: ThNotificationTone.warning,
          onClose: () {},
        ),
        ThNotification(title: 'Không đồng bộ được', body: 'Kiểm tra kết nối mạng.', tone: ThNotificationTone.danger, onClose: () {}),
        ThNotification(title: 'Thầy Minh đã nhắn tin', onClose: () {}),
      ], stretch: true);
    }, width: 392);
  });

  group('ThDialog (#35)', () {
    testWidgets('helpers: confirm with async onConfirm loads, blocks Esc, closes true', (tester) async {
      final work = Completer<void>();
      Future<bool>? result;
      await tester.pumpWidget(
        harness(_opener((c) => result = ThDialog.confirm(c, title: 'Xoá lớp?', danger: true, onConfirm: () => work.future))),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Đồng ý'));
      await tester.pump();
      expect(tester.widget<ThButton>(find.widgetWithText(ThButton, 'Đồng ý')).loading, isTrue);
      expect(tester.widget<ThButton>(find.widgetWithText(ThButton, 'Huỷ')).onPressed, isNull);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.tapAt(const Offset(4, 4));
      await tester.pump(const Duration(seconds: 1));
      expect(find.text('Xoá lớp?'), findsOneWidget);
      work.complete();
      await tester.pumpAndSettle();
      expect(find.text('Xoá lớp?'), findsNothing);
      expect(await result, isTrue);
    });

    testWidgets('a failing onConfirm keeps the dialog open with the buttons enabled', (tester) async {
      await tester.pumpWidget(
        harness(_opener((c) => ThDialog.confirm(c, title: 'Lưu?', onConfirm: () async => throw StateError('x')))),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Đồng ý'));
      await tester.pumpAndSettle();
      expect(find.text('Lưu?'), findsOneWidget);
      expect(tester.widget<ThButton>(find.widgetWithText(ThButton, 'Đồng ý')).loading, isFalse);
      await tester.tap(find.text('Huỷ'));
      await tester.pumpAndSettle();
      expect(find.text('Lưu?'), findsNothing);
    });

    testWidgets('info / success / warning / error show their tone icon and resolve on close', (tester) async {
      for (final (open, icon) in [
        (ThDialog.info, ThIcons.info),
        (ThDialog.success, ThIcons.success),
        (ThDialog.warning, ThIcons.warning),
        (ThDialog.error, ThIcons.danger),
      ]) {
        var done = false;
        await tester.pumpWidget(harness(_opener((c) => open(c, title: 'Thông tin').then((_) => done = true))));
        await tester.tap(find.text('Mở'));
        await tester.pumpAndSettle();
        expect(find.byIcon(icon), findsOneWidget);
        await tester.tap(find.text('Đồng ý'));
        await tester.pumpAndSettle();
        expect(done, isTrue);
      }
    });

    testWidgets('sizes cap the width; fullScreenOnPhone fills a phone', (tester) async {
      _screen(tester, 1200, 800);
      await tester.pumpWidget(harness(_opener((c) => ThDialog.show<void>(c, title: 'Rộng', size: ThDialogSize.md))));
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      expect(tester.getSize(_panel<ThDialog>()).width, ThSize.readerWidth);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();

      _screen(tester, 390, 700);
      await tester.pumpWidget(harness(_opener((c) => ThDialog.show<void>(c, title: 'Biểu mẫu', fullScreenOnPhone: true))));
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      expect(tester.getSize(_panel<ThDialog>()), const Size(390, 700));
    });

    goldenTest(
      'dialog_status',
      () => _opener(
        (c) => ThDialog.show<void>(
          c,
          title: 'Đã nộp bài',
          body: 'Thầy cô sẽ chấm trong 2 ngày.',
          tone: ThDialogTone.success,
          actions: (c) => [ThButton(label: 'Đồng ý', onPressed: () {})],
        ),
      ),
      wholeScreen: true,
      width: 390,
      height: 420,
      setup: (tester) async {
        await tester.tap(find.text('Mở'));
        await tester.pumpAndSettle();
      },
    );

    goldenTest(
      'dialog_full',
      () => _opener(
        (c) => ThDialog.show<void>(
          c,
          title: 'Thêm học sinh',
          fullScreenOnPhone: true,
          content: const Column(
            spacing: ThSpace.unit * 4,
            children: [
              ThTextField(label: 'Họ và tên'),
              ThTextField(label: 'Email', type: ThTextFieldType.email),
            ],
          ),
          actions: (c) => [
            ThButton(label: 'Huỷ', variant: ThButtonVariant.secondary, onPressed: () {}),
            ThButton(label: 'Thêm', onPressed: () {}),
          ],
        ),
      ),
      wholeScreen: true,
      width: 390,
      height: 640,
      setup: (tester) async {
        await tester.tap(find.text('Mở'));
        await tester.pumpAndSettle();
      },
    );
  });

  group('ThSheet (#35)', () {
    testWidgets('top, start: slide in from their edge and close on the scrim', (tester) async {
      _screen(tester, 800, 600);
      for (final side in [ThSheetSide.top, ThSheetSide.start]) {
        await tester.pumpWidget(
          harness(_opener((c) => ThSheet.show<void>(c, title: 'Lọc', side: side, builder: (_) => const Text('…')))),
        );
        await tester.tap(find.text('Mở'));
        await tester.pumpAndSettle();
        final rect = tester.getRect(_panel<ThSheet>());
        if (side == ThSheetSide.top) {
          expect(rect.top, 0);
          expect(rect.width, 800);
        } else {
          expect(rect.left, 0);
          expect(rect.width, ThSize.appWidth);
        }
        await tester.tapAt(const Offset(790, 590));
        await tester.pumpAndSettle();
        expect(find.byType(ThSheet), findsNothing);
      }
    });

    testWidgets('sizes: md side sheet is reader-wide, lg bottom sheet is 90 % tall', (tester) async {
      _screen(tester, 1200, 800);
      await tester.pumpWidget(
        harness(
          _opener(
            (c) => ThSheet.show<void>(
              c,
              title: 'Chi tiết',
              side: ThSheetSide.end,
              size: ThSheetSize.md,
              builder: (_) => const Text('…'),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      expect(tester.getSize(_panel<ThSheet>()).width, ThSize.readerWidth);
      Navigator.of(tester.element(find.byType(ThSheet))).pop();
      await tester.pumpAndSettle();

      await tester.pumpWidget(
        harness(_opener((c) => ThSheet.show<void>(c, title: 'Cao', size: ThSheetSize.lg, builder: (_) => const Text('…')))),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      expect(tester.getSize(_panel<ThSheet>()).height, closeTo(800 * .9, 1));
    });

    testWidgets('nested: the parent steps back while the child is open', (tester) async {
      _screen(tester, 1000, 700);
      await tester.pumpWidget(
        harness(
          _opener(
            (c) => ThSheet.show<void>(
              c,
              title: 'Cha',
              side: ThSheetSide.end,
              builder: (c) => ThButton(
                label: 'Mở con',
                onPressed: () =>
                    ThSheet.show<void>(c, title: 'Con', side: ThSheetSide.end, builder: (_) => const Text('…')),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      final before = tester.getTopLeft(find.text('Cha')).dx;
      await tester.tap(find.text('Mở con'));
      await tester.pumpAndSettle();
      expect(tester.getTopLeft(find.text('Cha')).dx, closeTo(before - ThSpace.unit * 6, 1));
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Con'), findsNothing);
      expect(tester.getTopLeft(find.text('Cha')).dx, closeTo(before, 1));
    });

    goldenTest(
      'sheet_top',
      () => _opener(
        (c) => ThSheet.show<void>(
          c,
          side: ThSheetSide.top,
          title: 'Tìm kiếm',
          builder: (_) => const ThTextField(label: 'Tìm bài học', placeholder: 'Ví dụ: phân số'),
        ),
      ),
      wholeScreen: true,
      width: 640,
      height: 360,
      setup: (tester) async {
        await tester.tap(find.text('Mở'));
        await tester.pumpAndSettle();
      },
    );

    goldenTest(
      'sheet_start',
      () => _opener(
        (c) => ThSheet.show<void>(
          c,
          side: ThSheetSide.start,
          title: 'Mục lục',
          builder: (_) => const Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [Text('Chương 1'), Text('Chương 2')],
          ),
          actions: (c) => [ThButton(label: 'Đóng', variant: ThButtonVariant.secondary, onPressed: () {})],
        ),
      ),
      wholeScreen: true,
      width: 640,
      height: 420,
      setup: (tester) async {
        await tester.tap(find.text('Mở'));
        await tester.pumpAndSettle();
      },
    );
  });

  group('ThPopconfirm', () {
    Widget trigger({ThDialogAction? onConfirm, VoidCallback? onCancel, bool danger = true}) => Center(
      child: ThPopconfirm(
        title: 'Xoá thẻ này?',
        body: 'Thẻ sẽ vào thùng rác.',
        confirmLabel: 'Xoá',
        danger: danger,
        onConfirm: onConfirm,
        onCancel: onCancel,
        builder: (context, open) => ThButton(label: 'Xoá thẻ', onPressed: open),
      ),
    );

    testWidgets('opens above its trigger; confirm runs and closes; Esc cancels', (tester) async {
      var confirmed = 0;
      var cancelled = 0;
      await tester.pumpWidget(harness(trigger(onConfirm: () => confirmed++, onCancel: () => cancelled++)));
      await tester.tap(find.text('Xoá thẻ'));
      await tester.pumpAndSettle();
      final popup = tester.getRect(find.text('Xoá thẻ này?'));
      expect(popup.bottom, lessThan(tester.getTopLeft(find.text('Xoá thẻ')).dy));
      await tester.tap(find.text('Xoá'));
      await tester.pumpAndSettle();
      expect(confirmed, 1);
      expect(find.text('Xoá thẻ này?'), findsNothing);

      await tester.tap(find.text('Xoá thẻ'));
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(cancelled, 1);
      expect(find.text('Xoá thẻ này?'), findsNothing);
    });

    testWidgets('flips below when there is no room above; danger focuses cancel', (tester) async {
      await tester.pumpWidget(
        harness(
          Align(
            alignment: Alignment.topCenter,
            child: ThPopconfirm(
              title: 'Rời lớp?',
              danger: true,
              builder: (context, open) => ThButton(label: 'Rời lớp', onPressed: open),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Rời lớp'));
      await tester.pumpAndSettle();
      expect(tester.getTopLeft(find.text('Rời lớp?')).dy, greaterThan(tester.getBottomLeft(find.text('Rời lớp')).dy));
      final cancel = find.descendant(of: find.widgetWithText(ThButton, 'Huỷ'), matching: find.byType(Focus)).first;
      expect(Focus.of(tester.element(find.descendant(of: cancel, matching: find.byType(Semantics)).first)).hasFocus, isTrue);
    });

    testWidgets('an async onConfirm keeps it open, loading, until done', (tester) async {
      final work = Completer<void>();
      await tester.pumpWidget(harness(trigger(onConfirm: () => work.future)));
      await tester.tap(find.text('Xoá thẻ'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Xoá'));
      await tester.pump();
      expect(tester.widget<ThButton>(find.widgetWithText(ThButton, 'Xoá')).loading, isTrue);
      work.complete();
      await tester.pumpAndSettle();
      expect(find.text('Xoá thẻ này?'), findsNothing);
    });

    goldenTest(
      'popconfirm',
      () => Padding(padding: const EdgeInsets.only(top: 200), child: trigger()),
      wholeScreen: true,
      width: 390,
      height: 320,
      setup: (tester) async {
        await tester.tap(find.text('Xoá thẻ'));
        await tester.pumpAndSettle();
      },
    );
  });

  group('ThProgress', () {
    testWidgets('semantics: label and value; indeterminate has no value', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          const Column(
            children: [
              ThProgress(value: 3, max: 5, label: 'Bài đã làm', valueText: '3/5 bài'),
              ThProgress(value: 45),
              ThProgress(label: 'Đang tải lên'),
            ],
          ),
        ),
      );
      final a = tester.getSemantics(find.byType(ThProgress).at(0)).getSemanticsData();
      expect(a.label, 'Bài đã làm');
      expect(a.value, '3/5 bài');
      expect(find.text('3/5 bài'), findsOneWidget);
      final b = tester.getSemantics(find.byType(ThProgress).at(1)).getSemanticsData();
      expect(b.label, 'Tiến độ');
      expect(b.value, '45%');
      final c = tester.getSemantics(find.byType(ThProgress).at(2)).getSemanticsData();
      expect(c.value, isEmpty);
      expect(tester.hasRunningAnimations, isTrue);
      handle.dispose();
    });

    testWidgets('indeterminate rests under reduced motion', (tester) async {
      await tester.pumpWidget(
        harness(const ThProgress(type: ThProgressType.circle), media: const MediaQueryData(disableAnimations: true)),
      );
      await tester.pump();
      expect(tester.hasRunningAnimations, isFalse);
    });

    goldenTest('progress', width: 420, () {
      return const Samples(stretch: true, [
        ThProgress(value: 45, size: ThProgressSize.sm),
        ThProgress(value: 45),
        ThProgress(value: 100, size: ThProgressSize.lg, status: ThProgressStatus.success),
        ThProgress(value: 80, status: ThProgressStatus.warning),
        ThProgress(value: 30, status: ThProgressStatus.danger),
        ThProgress(value: 3, max: 5, steps: 5, valueText: '3/5 bài'),
        ThProgress(value: 60, showValue: false),
        Row(
          spacing: ThSpace.unit * 4,
          children: [
            ThProgress(value: 45, type: ThProgressType.circle, size: ThProgressSize.sm),
            ThProgress(value: 72, type: ThProgressType.circle),
            ThProgress(value: 100, type: ThProgressType.circle, status: ThProgressStatus.success),
            ThProgress(value: 64, type: ThProgressType.dashboard, size: ThProgressSize.lg),
          ],
        ),
        Row(
          spacing: ThSpace.unit * 4,
          children: [
            ThProgress(value: 30, type: ThProgressType.dashboard, status: ThProgressStatus.danger),
            ThProgress(value: 90, type: ThProgressType.circle, size: ThProgressSize.lg, status: ThProgressStatus.warning),
          ],
        ),
      ]);
    });
  });

  group('ThResult', () {
    testWidgets('403 / 404 / 500 default their copy; the title is a heading', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(harness(const SingleChildScrollView(child: ThResult(status: ThResultStatus.notFound))));
      await _settleSvgs(tester);
      expect(find.text('Không tìm thấy trang'), findsOneWidget);
      expect(find.text('Trang này không tồn tại hoặc đã được chuyển đi.'), findsOneWidget);
      expect(
        tester.getSemantics(find.text('Không tìm thấy trang')).getSemanticsData().flagsCollection.isHeader,
        isTrue,
      );
      handle.dispose();
    });

    testWidgets('showIllustration false hides the drawing', (tester) async {
      await tester.pumpWidget(
        harness(const ThResult(status: ThResultStatus.success, title: 'Xong', showIllustration: false)),
      );
      expect(find.byType(ThResultIllustration), findsNothing);
    });

    goldenTest(
      'result',
      () => Samples([
        for (final s in ThResultStatus.values)
          SizedBox(
            width: 328,
            child: ThResult(
              status: s,
              title: switch (s) {
                ThResultStatus.success => 'Đã nộp bài',
                ThResultStatus.info => 'Bài kiểm tra chưa mở',
                ThResultStatus.warning => 'Nộp bài trễ hạn',
                ThResultStatus.error => 'Không nộp được bài',
                _ => null,
              },
              body: s == ThResultStatus.success ? 'Thầy cô sẽ chấm trong 2 ngày.' : null,
              actions: s == ThResultStatus.notFound
                  ? [ThButton(label: 'Về trang chủ', onPressed: () {})]
                  : const [],
            ),
          ),
      ]),
      height: 3200,
      setup: _settleSvgs,
    );
  });

  group('ThSkeleton presets', () {
    testWidgets('a preset is a labelled live region', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(harness(const ThSkeleton.preset(ThSkeletonPreset.table, label: 'Đang tải bảng điểm')));
      final data = tester.getSemantics(find.byType(ThSkeleton).first).getSemanticsData();
      expect(data.label, 'Đang tải bảng điểm');
      expect(data.flagsCollection.isLiveRegion, isTrue);
      expect(find.byType(ThSkeleton), findsNWidgets(1 + 6 * 4));
      handle.dispose();
    });

    goldenTest('skeleton_presets', () {
      return const Samples(stretch: true, gap: 24, [
        ThSkeleton.preset(ThSkeletonPreset.avatar),
        ThSkeleton.preset(ThSkeletonPreset.card),
        ThSkeleton.preset(ThSkeletonPreset.table, rows: 3),
      ]);
    });
  });

  group('ThSpinner overlay', () {
    testWidgets('delay: nothing before it, the veil after; content ignores taps while spinning', (tester) async {
      var taps = 0;
      Widget build(bool spinning) => harness(
        Center(
          child: ThSpinner.overlay(
            spinning: spinning,
            delay: ThMotion.durationSlow,
            child: ThButton(label: 'Nội dung', onPressed: () => taps++),
          ),
        ),
      );
      await tester.pumpWidget(build(true));
      expect(find.bySemanticsLabel('Đang tải'), findsNothing);
      await tester.tap(find.text('Nội dung'), warnIfMissed: false);
      expect(taps, 0);
      await tester.pump(ThMotion.durationSlow);
      expect(find.bySemanticsLabel('Đang tải'), findsOneWidget);
      await tester.pumpWidget(build(false));
      expect(find.bySemanticsLabel('Đang tải'), findsNothing);
      await tester.tap(find.text('Nội dung'));
      expect(taps, 1);
    });

    testWidgets('a fast load never shows the spinner', (tester) async {
      Widget build(bool spinning) => harness(
        ThSpinner.overlay(spinning: spinning, delay: ThMotion.durationSlow, child: const Text('Danh sách')),
      );
      await tester.pumpWidget(build(true));
      await tester.pump(ThMotion.durationFast);
      await tester.pumpWidget(build(false));
      await tester.pump(ThMotion.durationSlow * 2);
      expect(find.bySemanticsLabel('Đang tải'), findsNothing);
    });

    goldenTest('spinner_overlay', () {
      return const ThSpinner.overlay(
        child: ThCard(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Toán 9 — Chương 2'),
              Text('Phương trình bậc hai · 8 bài'),
              Text('Cập nhật hôm qua'),
            ],
          ),
        ),
      );
    });
  });
}
