import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart' show MaterialApp, Material;
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// A MaterialApp with [ThTheme] in [brightness] around [child] — the
/// harness for widget tests.
Widget harness(Widget child, {Brightness brightness = Brightness.light, MediaQueryData? media}) {
  final app = MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: brightness == Brightness.light ? ThTheme.light() : ThTheme.dark(),
    home: Material(child: child),
  );
  return media == null ? app : MediaQuery(data: media, child: app);
}

const _shot = ValueKey('golden-shot');

/// Two golden tests for [name] — light and dark — each rendering [build] on
/// the page background, [width] logical pixels wide, at 2× so the committed
/// PNGs are readable. Files: `test/goldens/<name>.<light|dark>.png`.
///
/// [wholeScreen] captures the full [width] × [height] surface instead of
/// just the samples — for menus, dialogs and toasts, which paint in the
/// overlay outside the samples' bounds.
void goldenTest(
  String name,
  Widget Function() build, {
  double width = 360,
  double height = 1400,
  Future<void> Function(WidgetTester tester)? setup,
  bool wholeScreen = false,
}) {
  for (final b in Brightness.values) {
    testWidgets('$name matches golden (${b.name})', tags: ['golden'], (tester) async {
      tester.view
        ..physicalSize = Size(width * 2, height * 2)
        ..devicePixelRatio = 2;
      addTearDown(tester.view.reset);
      // flutter_test draws shadows as hard solid shapes by default; goldens
      // should show the real blurred elevation. Restored before the test ends
      // (the framework checks it).
      debugDisableShadows = false;
      try {
        await tester.pumpWidget(
          harness(
            Align(
              alignment: Alignment.topLeft,
              child: RepaintBoundary(
                key: _shot,
                child: Builder(
                  builder: (context) => ColoredBox(
                    color: context.th.colors.paper,
                    child: SizedBox(
                      width: width,
                      child: Padding(padding: const EdgeInsets.all(16), child: build()),
                    ),
                  ),
                ),
              ),
            ),
            brightness: b,
          ),
        );
        await setup?.call(tester);
        await tester.pump();
        await tester.pump(const Duration(seconds: 1));
        await expectLater(
          wholeScreen ? find.byType(MaterialApp) : find.byKey(_shot),
          matchesGoldenFile('goldens/$name.${b.name}.png'),
        );
      } finally {
        debugDisableShadows = true;
      }
    });
  }
}

/// A column of labelled samples, the layout of every golden.
class Samples extends StatelessWidget {
  const Samples(this.children, {super.key, this.gap = 12, this.stretch = false});

  final List<Widget> children;
  final double gap;

  /// Give every sample the full width.
  final bool stretch;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: stretch ? CrossAxisAlignment.stretch : CrossAxisAlignment.start,
    mainAxisSize: MainAxisSize.min,
    spacing: gap,
    children: children,
  );
}

/// Gives keyboard focus, with the focus highlight showing, to the last [T]
/// in the tree — for goldens of the focus ring.
Future<void> focusLast<T>(WidgetTester tester) async {
  FocusManager.instance.highlightStrategy = FocusHighlightStrategy.alwaysTraditional;
  final target = find.descendant(of: find.byType(T).last, matching: find.byType(GestureDetector)).first;
  Focus.of(tester.element(target)).requestFocus();
  await tester.pump();
}
