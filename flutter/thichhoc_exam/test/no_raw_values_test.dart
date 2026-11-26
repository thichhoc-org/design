import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// "Tokens first", as in thichhoc_ui: the exam widgets read colours,
/// durations and type sizes from the tokens. Fails on a raw value in lib/.
void main() {
  final sources = Directory('lib').listSync(recursive: true).whereType<File>().where((f) => f.path.endsWith('.dart'));

  // The only literals allowed, each with its reason.
  const allowed = {
    'Duration(seconds: 1)', // ExamTimer's tick: the clock face shows seconds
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
      expect(hits, isEmpty, reason: 'Read a token from thichhoc_ui instead (or add one to tokens.json).');
    });
  }

  test('no file imports the Material library from the framework', () {
    for (final file in sources) {
      expect(file.readAsStringSync(), isNot(contains('package:flutter/material.dart')), reason: file.path);
    }
  });
}
