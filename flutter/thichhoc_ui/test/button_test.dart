import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

void main() {
  testWidgets('tap calls onPressed; disabled and loading do not', (tester) async {
    var taps = 0;
    await tester.pumpWidget(
      harness(
        Column(
          children: [
            ThButton(label: 'Lưu', onPressed: () => taps++),
            const ThButton(label: 'Khoá', onPressed: null),
            ThButton(label: 'Đang lưu', loading: true, onPressed: () => taps++),
          ],
        ),
      ),
    );
    await tester.tap(find.text('Lưu'));
    await tester.tap(find.text('Khoá'), warnIfMissed: false);
    await tester.tap(find.byType(ThButton).last, warnIfMissed: false);
    expect(taps, 1);
  });

  testWidgets('sm keeps a 44 hit area', (tester) async {
    await tester.pumpWidget(
      harness(
        Center(
          child: ThButton(label: 'Nhỏ', size: ThButtonSize.sm, onPressed: () {}),
        ),
      ),
    );
    expect(tester.getSize(find.byType(ThButton)).height, ThSize.hit);
  });

  testWidgets('loading keeps the width', (tester) async {
    Widget b(bool loading) => harness(
      Center(
        child: ThButton(label: 'Gửi bài làm', loading: loading, onPressed: () {}),
      ),
    );
    await tester.pumpWidget(b(false));
    final w = tester.getSize(find.byType(ThButton)).width;
    await tester.pumpWidget(b(true));
    expect(tester.getSize(find.byType(ThButton)).width, w);
    expect(find.byType(ThSpinner), findsOneWidget);
  });

  testWidgets('is a button named by its label', (tester) async {
    final handle = tester.ensureSemantics();
    await tester.pumpWidget(
      harness(
        Center(
          child: ThButton(label: 'Bắt đầu', onPressed: () {}),
        ),
      ),
    );
    expect(
      tester.getSemantics(find.byType(ThButton)),
      matchesSemantics(
        label: 'Bắt đầu',
        isButton: true,
        isEnabled: true,
        hasEnabledState: true,
        isFocusable: true,
        hasTapAction: true,
        hasFocusAction: true,
      ),
    );
    handle.dispose();
  });

  testWidgets('Enter activates a focused button', (tester) async {
    var taps = 0;
    await tester.pumpWidget(
      harness(
        Center(
          child: ThButton(label: 'OK', autofocus: true, onPressed: () => taps++),
        ),
      ),
    );
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    expect(taps, 1);
  });

  goldenTest(
    'button',
    () {
      void noop() {}
      return Samples([
        for (final v in ThButtonVariant.values)
          Wrap(
            spacing: 8,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              for (final s in ThButtonSize.values) ThButton(label: v.name, variant: v, size: s, onPressed: noop),
              ThButton(label: 'Tắt', variant: v, onPressed: null),
            ],
          ),
        ThButton(label: 'Bắt đầu học', leading: const Icon(LucideIcons.play), onPressed: noop),
        ThButton(
          label: 'Tiếp tục',
          trailing: const Icon(LucideIcons.arrowRight),
          variant: ThButtonVariant.secondary,
          onPressed: noop,
        ),
        ThButton(label: 'Đang lưu bài', loading: true, onPressed: noop),
        ThButton(label: 'Đăng ký ngay', expand: true, size: ThButtonSize.lg, onPressed: noop),
        ThButton(label: 'Focus', autofocus: true, onPressed: noop),
      ]);
    },
    setup: (tester) async {
      FocusManager.instance.highlightStrategy = FocusHighlightStrategy.alwaysTraditional;
    },
  );
}
