import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// "Tokens first": widgets read colours, durations and type sizes from
/// tokens.g.dart. This guard fails on a raw value creeping into lib/src.
void main() {
  final sources = Directory('lib/src')
      .listSync(recursive: true)
      .whereType<File>()
      .where((f) => f.path.endsWith('.dart') && !f.path.endsWith('tokens.g.dart'));

  // The only literals allowed, each with its reason.
  const allowed = {
    'Color(0x00000000)', // Th.transparent: "nothing", not a design colour
    'Duration(seconds: 4)', // ThToast.defaultDuration: the contract's 4 s
    'Duration(seconds: 8)', // ThToast.actionDuration: the contract's 8 s with an action
    'Duration(seconds: 1)', // ThCountdown: the clock's one-second tick, not a motion value
    'Duration(milliseconds: 500)', // ThTooltip.defaultDelay: the contract's tooltip / hover-popover delay
    'Duration(seconds: 5)', // ThCarousel.defaultInterval: the contract's autoplay interval
  };
  final raw = [
    RegExp(r'Color\(0x[0-9A-Fa-f]+\)'),
    RegExp(r'Color\.fromA?RGBO?\('),
    RegExp(r'Duration\((milliseconds|seconds|microseconds): *\d+\)'),
    RegExp(r'\bColors\.'),
    RegExp(r'fontSize: *\d'),
  ];

  for (final file in sources) {
    test('${file.path} has no raw colours, durations or font sizes', () {
      final hits = <String>[];
      final lines = file.readAsLinesSync();
      for (var i = 0; i < lines.length; i++) {
        for (final re in raw) {
          for (final m in re.allMatches(lines[i])) {
            if (!allowed.contains(m[0])) hits.add('${i + 1}: ${m[0]}');
          }
        }
      }
      expect(hits, isEmpty, reason: 'Read a token from tokens.g.dart instead (or add one to tokens.json).');
    });
  }
}
