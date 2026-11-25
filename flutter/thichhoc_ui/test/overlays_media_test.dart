import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// Lets real async work finish (flutter_svg, image decoding).
Future<void> _settle(WidgetTester tester) async {
  for (var i = 0; i < 3; i++) {
    await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
    await tester.pump();
  }
}

/// A small PNG: two colour bands and a dot, so rotation shows.
Future<Uint8List> _pngBytes({int width = 120, int height = 80}) async {
  final recorder = ui.PictureRecorder();
  final w = width.toDouble();
  final h = height.toDouble();
  Canvas(recorder)
    ..drawRect(Rect.fromLTWH(0, 0, w, h), Paint()..color = ThColors.light.accentSoft)
    ..drawRect(Rect.fromLTWH(0, 0, w / 2, h), Paint()..color = ThColors.light.accent)
    ..drawCircle(Offset(w * .75, h / 2), h / 4, Paint()..color = ThColors.light.pollen);
  final image = await recorder.endRecording().toImage(width, height);
  final data = await image.toByteData(format: ui.ImageByteFormat.png);
  return data!.buffer.asUint8List();
}

/// The same, made inside a widget test.
Future<MemoryImage> _picture(WidgetTester tester, {int width = 120, int height = 80}) async =>
    MemoryImage((await tester.runAsync(() => _pngBytes(width: width, height: height)))!);

/// Decodes [images] for real, so the next frame shows them.
Future<void> _precache(WidgetTester tester, List<ImageProvider> images) async {
  final context = tester.element(find.byType(ThImage).first);
  await tester.runAsync(() async {
    for (final i in images) {
      await precacheImage(i, context, onError: (_, _) {});
    }
  });
  await tester.pump();
}

final _broken = MemoryImage(Uint8List.fromList(const [1, 2, 3, 4]));

void main() {
  group('ThTooltip', () {
    testWidgets('shows at once on keyboard focus, hides on blur', (tester) async {
      addTearDown(() => FocusManager.instance.highlightStrategy = FocusHighlightStrategy.automatic);
      await tester.pumpWidget(
        harness(
          Center(
            child: ThTooltip(
              message: 'Sao chép liên kết',
              child: ThButton(label: 'Chép', onPressed: () {}),
            ),
          ),
        ),
      );
      expect(find.text('Sao chép liên kết'), findsNothing);
      await focusLast<ThButton>(tester);
      await tester.pumpAndSettle();
      expect(find.text('Sao chép liên kết'), findsOneWidget);
      FocusManager.instance.primaryFocus?.unfocus();
      await tester.pumpAndSettle();
      expect(find.text('Sao chép liên kết'), findsNothing);
    });

    testWidgets('shows after the delay on hover; disabled never does', (tester) async {
      await tester.pumpWidget(
        harness(
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              ThTooltip(
                message: 'Gợi ý',
                child: ThButton(label: 'A', onPressed: () {}),
              ),
              ThTooltip(
                message: 'Không hiện',
                disabled: true,
                child: ThButton(label: 'B', onPressed: () {}),
              ),
            ],
          ),
        ),
      );
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      addTearDown(mouse.removePointer);
      await mouse.addPointer(location: Offset.zero);
      await mouse.moveTo(tester.getCenter(find.text('A')));
      await tester.pump(ThTooltip.defaultDelay ~/ 2);
      expect(find.text('Gợi ý'), findsNothing);
      await tester.pump(ThTooltip.defaultDelay);
      await tester.pumpAndSettle();
      expect(find.text('Gợi ý'), findsOneWidget);
      await mouse.moveTo(tester.getCenter(find.text('B')));
      await tester.pump(ThTooltip.defaultDelay * 2);
      await tester.pumpAndSettle();
      expect(find.text('Gợi ý'), findsNothing);
      expect(find.text('Không hiện'), findsNothing);
    });
  });

  group('ThPopover', () {
    Widget popover({ThPopoverTrigger trigger = ThPopoverTrigger.click}) => Center(
      child: ThPopover(
        title: 'Điểm chuyên cần',
        content: const Text('Tính trên số buổi có mặt.'),
        trigger: trigger,
        builder: (context, open) => ThButton(label: 'Cách tính', onPressed: open),
      ),
    );

    testWidgets('opens below on press; the close button and Esc close it', (tester) async {
      await tester.pumpWidget(harness(popover()));
      await tester.tap(find.text('Cách tính'));
      await tester.pumpAndSettle();
      expect(find.text('Tính trên số buổi có mặt.'), findsOneWidget);
      expect(
        tester.getTopLeft(find.text('Điểm chuyên cần')).dy,
        greaterThan(tester.getBottomLeft(find.text('Cách tính')).dy),
      );
      await tester.tap(find.bySemanticsLabel('Đóng').last);
      await tester.pumpAndSettle();
      expect(find.text('Điểm chuyên cần'), findsNothing);

      await tester.tap(find.text('Cách tính'));
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Điểm chuyên cần'), findsNothing);
    });

    testWidgets('hover opens after the delay and closes when the pointer leaves', (tester) async {
      await tester.pumpWidget(harness(popover(trigger: ThPopoverTrigger.hover)));
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      addTearDown(mouse.removePointer);
      await mouse.addPointer(location: Offset.zero);
      await mouse.moveTo(tester.getCenter(find.text('Cách tính')));
      await tester.pump(ThTooltip.defaultDelay);
      await tester.pumpAndSettle();
      expect(find.text('Điểm chuyên cần'), findsOneWidget);
      // Into the popup: it stays.
      await mouse.moveTo(tester.getCenter(find.text('Tính trên số buổi có mặt.')));
      await tester.pump(ThMotion.durationSlow * 2);
      await tester.pumpAndSettle();
      expect(find.text('Điểm chuyên cần'), findsOneWidget);
      // Away from both: it closes.
      await mouse.moveTo(const Offset(1, 1));
      await tester.pump(ThMotion.durationSlow * 2);
      await tester.pumpAndSettle();
      expect(find.text('Điểm chuyên cần'), findsNothing);
    });

    goldenTest(
      'popover',
      () => Padding(padding: const EdgeInsets.only(top: 40), child: popover()),
      wholeScreen: true,
      width: 390,
      height: 400,
      setup: (tester) async {
        await tester.tap(find.text('Cách tính'));
        await tester.pumpAndSettle();
      },
    );

    goldenTest(
      'tooltip',
      () => Padding(
        padding: const EdgeInsets.only(top: 60),
        child: Center(
          child: ThIconButton(
            icon: ThIcons.copy,
            label: 'Sao chép liên kết',
            variant: ThIconButtonVariant.secondary,
            onPressed: () {},
          ),
        ),
      ),
      wholeScreen: true,
      width: 390,
      height: 160,
      setup: (tester) async {
        await focusLast<ThIconButton>(tester);
        await tester.pumpAndSettle();
        FocusManager.instance.highlightStrategy = FocusHighlightStrategy.automatic;
      },
    );
  });

  group('ThTour', () {
    final keys = [GlobalKey(), GlobalKey()];
    List<ThTourStep> steps() => [
      ThTourStep(target: keys[0], title: 'Tạo lớp đầu tiên', body: 'Bấm đây để mời học sinh vào lớp.'),
      ThTourStep(target: keys[1], title: 'Sổ điểm', side: ThPopupSide.top),
      const ThTourStep(title: 'Xong rồi!', body: 'Xem lại hướng dẫn trong phần Trợ giúp.'),
    ];

    Widget screen(void Function(Future<bool> result) onStart, {List<int>? seen}) => Builder(
      builder: (context) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        spacing: 24,
        children: [
          ThButton(key: keys[0], label: 'Tạo lớp', onPressed: () {}),
          SizedBox(
            key: keys[1],
            width: 200,
            height: 80,
            child: const ThCard(child: Text('Sổ điểm lớp 7A')),
          ),
          ThButton(
            label: 'Hướng dẫn',
            variant: ThButtonVariant.secondary,
            onPressed: () => onStart(ThTour.show(context, steps: steps(), onCurrentChanged: seen?.add)),
          ),
        ],
      ),
    );

    testWidgets('next, back, keyboard; Esc skips (false)', (tester) async {
      Future<bool>? result;
      final seen = <int>[];
      await tester.pumpWidget(harness(screen((r) => result = r, seen: seen)));
      await tester.tap(find.text('Hướng dẫn'));
      await tester.pumpAndSettle();
      expect(find.text('Bước 1/3'), findsOneWidget);
      expect(find.text('Quay lại'), findsNothing);
      await tester.tap(find.text('Tiếp'));
      await tester.pumpAndSettle();
      expect(find.text('Bước 2/3'), findsOneWidget);
      await tester.tap(find.text('Quay lại'));
      await tester.pumpAndSettle();
      expect(find.text('Bước 1/3'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      expect(find.text('Bước 2/3'), findsOneWidget);
      expect(seen, [1, 0, 1]);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Sổ điểm'), findsNothing);
      expect(await result, isFalse);
    });

    testWidgets('the last step finishes (true); a tap on the scrim does nothing', (tester) async {
      Future<bool>? result;
      await tester.pumpWidget(harness(screen((r) => result = r)));
      await tester.tap(find.text('Hướng dẫn'));
      await tester.pumpAndSettle();
      await tester.tapAt(const Offset(350, 700));
      await tester.pumpAndSettle();
      expect(find.text('Bước 1/3'), findsOneWidget);
      await tester.tap(find.text('Tiếp'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Tiếp'));
      await tester.pumpAndSettle();
      expect(find.text('Xong rồi!'), findsOneWidget);
      expect(find.text('Bỏ qua'), findsNothing);
      await tester.tap(find.text('Xong'));
      await tester.pumpAndSettle();
      expect(await result, isTrue);
    });

    goldenTest(
      'tour',
      () => screen((_) {}),
      wholeScreen: true,
      width: 390,
      height: 420,
      setup: (tester) async {
        await tester.tap(find.text('Hướng dẫn'));
        await tester.pumpAndSettle();
      },
    );
  });

  group('ThCarousel', () {
    List<Widget> slides() => [
      for (final (i, name) in ['Dã ngoại', 'Hội thi Toán', 'Văn nghệ'].indexed)
        Builder(
          builder: (context) => ColoredBox(
            color: [context.th.colors.accentSoft, context.th.colors.successSoft, context.th.colors.warningSoft][i],
            child: Center(child: Text(name, style: context.th.text.title)),
          ),
        ),
    ];

    testWidgets('autoplay advances, and the pause button stops it', (tester) async {
      final seen = <int>[];
      await tester.pumpWidget(harness(ThCarousel(autoplay: true, onChanged: seen.add, children: slides())));
      await tester.pump(ThCarousel.defaultInterval);
      await tester.pumpAndSettle();
      expect(seen, [1]);
      await tester.tap(find.bySemanticsLabel('Tạm dừng tự chạy'));
      await tester.pump();
      await tester.pump(ThCarousel.defaultInterval * 2);
      await tester.pumpAndSettle();
      expect(seen, [1]);
      expect(find.bySemanticsLabel('Tiếp tục tự chạy'), findsOneWidget);
    });

    testWidgets('autoplay never runs under reduced motion', (tester) async {
      final seen = <int>[];
      await tester.pumpWidget(
        harness(
          ThCarousel(autoplay: true, onChanged: seen.add, children: slides()),
          media: const MediaQueryData(disableAnimations: true, size: Size(800, 600)),
        ),
      );
      await tester.pump(ThCarousel.defaultInterval * 3);
      await tester.pumpAndSettle();
      expect(seen, isEmpty);
    });

    testWidgets('dots, arrows and keys move it; arrows hide at the ends without loop', (tester) async {
      final seen = <int>[];
      await tester.pumpWidget(harness(ThCarousel(onChanged: seen.add, children: slides())));
      expect(find.bySemanticsLabel('Trang trước'), findsNothing);
      await tester.tap(find.bySemanticsLabel('Đến trang 3'));
      await tester.pumpAndSettle();
      expect(seen.last, 2);
      expect(find.bySemanticsLabel('Trang sau'), findsNothing);
      await tester.tap(find.bySemanticsLabel('Trang trước'));
      await tester.pumpAndSettle();
      expect(seen.last, 1);
      FocusManager.instance.highlightStrategy = FocusHighlightStrategy.alwaysTraditional;
      addTearDown(() => FocusManager.instance.highlightStrategy = FocusHighlightStrategy.automatic);
      final previous = find.byWidgetPredicate((w) => w is ThIconButton && w.label == 'Trang trước');
      Focus.of(tester.element(find.descendant(of: previous, matching: find.byType(GestureDetector)).first))
          .requestFocus();
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.pumpAndSettle();
      expect(seen.last, 0);
    });

    goldenTest('carousel', () => ThCarousel(index: 1, children: slides()), width: 390, height: 400);
  });

  group('ThImage', () {
    testWidgets('a failed image shows the error box, or the fallback', (tester) async {
      final ok = await _picture(tester);
      await tester.pumpWidget(
        harness(
          Column(
            children: [
              ThImage(image: _broken, alt: 'Hỏng', width: 160, height: 120),
              ThImage(image: _broken, alt: 'Có dự phòng', width: 160, height: 120, fallback: ok),
            ],
          ),
        ),
      );
      await _precache(tester, [_broken, ok]);
      await _settle(tester);
      expect(find.text('Không tải được ảnh'), findsOneWidget);
    });

    testWidgets('preview opens the viewer: zoom, rotate, reset, close', (tester) async {
      final pic = await _picture(tester);
      await tester.pumpWidget(
        harness(
          Center(
            child: ThImage(image: pic, alt: 'Lớp 7A', width: 160, aspectRatio: 4 / 3, preview: true),
          ),
        ),
      );
      await _precache(tester, [pic]);
      await tester.tap(find.bySemanticsLabel('Xem ảnh lớn: Lớp 7A'));
      await tester.pumpAndSettle();
      final viewer = find.byType(InteractiveViewer);
      expect(viewer, findsOneWidget);
      double scale() => tester.widget<InteractiveViewer>(viewer).transformationController!.value.getMaxScaleOnAxis();
      await tester.tap(find.bySemanticsLabel('Phóng to'));
      await tester.pumpAndSettle();
      expect(scale(), closeTo(1.5, .001));
      await tester.sendKeyEvent(LogicalKeyboardKey.equal);
      await tester.pumpAndSettle();
      expect(scale(), closeTo(2.25, .001));
      await tester.tap(find.bySemanticsLabel('Xoay phải'));
      await tester.pump();
      expect(tester.widget<RotatedBox>(find.byType(RotatedBox)).quarterTurns, 1);
      await tester.tap(find.bySemanticsLabel('Đặt lại'));
      await tester.pumpAndSettle();
      expect(scale(), closeTo(1, .001));
      expect(tester.widget<RotatedBox>(find.byType(RotatedBox)).quarterTurns, 0);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(viewer, findsNothing);
    });

    testWidgets('the gallery viewer steps through the pictures', (tester) async {
      final a = await _picture(tester);
      final b = await _picture(tester, width: 80, height: 120);
      await tester.pumpWidget(
        harness(
          ThImageGallery(
            images: [
              ThImageItem(image: a, alt: 'Ảnh một'),
              ThImageItem(image: b, alt: 'Ảnh hai'),
            ],
          ),
        ),
      );
      await _precache(tester, [a, b]);
      await tester.tap(find.bySemanticsLabel('Xem ảnh lớn: Ảnh một'));
      await tester.pumpAndSettle();
      expect(find.text('Ảnh 1 trên 2'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      expect(find.text('Ảnh 2 trên 2'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Ảnh trước'));
      await tester.pumpAndSettle();
      expect(find.text('Ảnh 1 trên 2'), findsOneWidget);
    });

    late MemoryImage goldenPicture;
    setUpAll(() async => goldenPicture = MemoryImage(await _pngBytes()));
    goldenTest(
      'image',
      () => Samples([
        ThImage(image: _broken, alt: 'Hỏng', width: 160, height: 120),
        Builder(
          builder: (context) =>
              ThImage(image: goldenPicture, alt: 'Lớp 7A', width: 200, aspectRatio: 3 / 2, preview: true),
        ),
        Builder(
          builder: (context) => SizedBox(
            width: 320,
            child: ThImageGallery(
              images: [for (var i = 0; i < 4; i++) ThImageItem(image: goldenPicture, alt: 'Ảnh ${i + 1}')],
            ),
          ),
        ),
      ]),
      setup: (tester) async {
        await _precache(tester, [_broken, goldenPicture]);
        await _settle(tester);
      },
      height: 640,
    );

    testWidgets('the viewer fits a phone screen', (tester) async {
      tester.view
        ..physicalSize = const Size(360 * 2, 640 * 2)
        ..devicePixelRatio = 2;
      addTearDown(tester.view.reset);
      final pic = await _picture(tester);
      await tester.pumpWidget(
        harness(
          Center(
            child: ThImage(image: pic, alt: 'Lớp 7A', width: 120, height: 90, preview: true),
          ),
        ),
      );
      await _precache(tester, [pic]);
      await tester.tap(find.bySemanticsLabel('Xem ảnh lớn: Lớp 7A'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    });
  });

  group('ThQRCode', () {
    final fixtures =
        (jsonDecode(File('test/fixtures/qr_matrices.json').readAsStringSync()) as Map<String, Object?>)['codes']!
            as List<Object?>;

    test('draws exactly the matrices uqr draws (same data, same mask)', () {
      for (final f in fixtures.cast<Map<String, Object?>>()) {
        final rows = [for (final row in ThQRCode.matrix(f['value']! as String)) row.map((d) => d ? '1' : '0').join()];
        expect(rows, f['rows'], reason: f['value']! as String);
      }
    });

    test('the daisy clears at most 8 % of the modules at every version (about 6 % from version 3)', () {
      for (var version = 1; version <= 40; version++) {
        final n = 17 + 4 * version;
        final k = ThQRCode.logoModules(n);
        expect(k.isOdd, isTrue);
        expect(k * k / (n * n), lessThanOrEqualTo(.08), reason: 'version $version');
      }
    });

    testWidgets('svg and png exports', (tester) async {
      final svg = (await tester.runAsync(() => ThQRCode.svg('https://thichhoc.com')))!;
      expect(svg, startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 37 37"'));
      expect(svg, contains('data:image/svg+xml;base64,'));
      expect(await tester.runAsync(() => ThQRCode.svg('https://thichhoc.com', logo: false)), isNot(contains('<image')));
      final png = (await tester.runAsync(() => ThQRCode.png('https://thichhoc.com', size: 256)))!;
      expect(png.sublist(0, 8), [137, 80, 78, 71, 13, 10, 26, 10]);
    });

    testWidgets('is an image named by its value; expired offers a refresh', (tester) async {
      var refreshed = 0;
      await tester.pumpWidget(
        harness(
          Column(
            children: [
              const ThQRCode(value: 'https://thichhoc.com'),
              ThQRCode(value: 'https://thichhoc.com/lop/7a', status: ThQRStatus.expired, onRefresh: () => refreshed++),
            ],
          ),
        ),
      );
      expect(find.bySemanticsLabel('Mã QR: https://thichhoc.com'), findsOneWidget);
      expect(find.text('Mã QR đã hết hạn'), findsOneWidget);
      await tester.tap(find.text('Làm mới'));
      expect(refreshed, 1);
    });

    goldenTest(
      'qr_code',
      () => Samples([
        const ThQRCode(value: 'https://thichhoc.com/lop/7a?ma=ABC123'),
        const Row(
          spacing: 12,
          children: [
            ThQRCode(value: 'https://thichhoc.com', size: 120, logo: false),
            ThQRCode(value: 'https://thichhoc.com', size: 120, status: ThQRStatus.loading),
          ],
        ),
        ThQRCode(value: 'https://thichhoc.com', status: ThQRStatus.expired, onRefresh: () {}),
      ]),
      setup: _settle,
      height: 640,
    );
  });
}
