import 'dart:io';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart' show MaterialApp, Material;
import 'package:thichhoc_exam/thichhoc_exam.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// The reference exams every renderer must draw (packages/exam/examples).
final examplesDir = Directory('../../packages/exam/examples');

/// Every example file.
List<File> exampleFiles() =>
    examplesDir.listSync().whereType<File>().where((f) => f.path.endsWith('.json')).toList()
      ..sort((a, b) => a.path.compareTo(b.path));

/// The Toán 12 example.
Exam mathExample() => Exam.parse(File('${examplesDir.path}/toan-12-giua-ki-1.json').readAsStringSync());

/// Answers to the Toán 12 example: Câu 1 right, Câu 2 wrong, Câu 3 open,
/// Câu 4 right; Câu 5 three of four statements right; Câu 6 an accepted
/// alternative; Câu 7 some text.
Map<String, ExamAnswer> sampleAnswers() => {
  '1-1': const McqAnswer('B'),
  '1-2': const McqAnswer('C'),
  '1-4': const McqAnswer('A'),
  '2-5': const TrueFalseAnswer({'a': true, 'b': true, 'c': true, 'd': true}),
  '3-6': const TextAnswer('4,0'),
  '4-7': const TextAnswer('a) y\' = 3x² − 6x …'),
};

/// A MaterialApp with the thichhoc theme around [child].
Widget harness(Widget child, {Brightness brightness = Brightness.light}) => MaterialApp(
  debugShowCheckedModeBanner: false,
  theme: brightness == Brightness.light ? ThTheme.light() : ThTheme.dark(),
  home: Material(child: child),
);

/// A golden for [name] in light and dark: [build] at [size] (logical px),
/// rendered at 2×. Files: `test/goldens/<name>.<light|dark>.png`.
void goldenTest(
  String name,
  Widget Function() build, {
  Size size = const Size(400, 1600),
  Future<void> Function(WidgetTester tester)? setup,
}) {
  for (final b in Brightness.values) {
    testWidgets('$name matches golden (${b.name})', tags: ['golden'], (tester) async {
      tester.view
        ..physicalSize = size * 2
        ..devicePixelRatio = 2;
      addTearDown(tester.view.reset);
      debugDisableShadows = false;
      try {
        await tester.pumpWidget(harness(build(), brightness: b));
        await setup?.call(tester);
        await tester.pump();
        await tester.pump(const Duration(seconds: 1));
        await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/$name.${b.name}.png'));
      } finally {
        debugDisableShadows = true;
      }
    });
  }
}

/// A scrolling column on the page background, for goldens of parts.
class Surface extends StatelessWidget {
  const Surface(this.children, {super.key});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) => ColoredBox(
    color: context.th.colors.paper,
    child: SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 16, children: children),
    ),
  );
}
