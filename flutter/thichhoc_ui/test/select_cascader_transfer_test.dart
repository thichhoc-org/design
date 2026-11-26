import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';
import 'support/vn_divisions.dart';

/// Data entry II (#36): Select extensions, ThMultiSelect, ThCascader,
/// ThTransfer.
void main() {
  const subjects = [
    ThSelectOption(value: 'toan', label: 'Toán', group: 'Tự nhiên'),
    ThSelectOption(value: 'ly', label: 'Vật lý', group: 'Tự nhiên'),
    ThSelectOption(value: 'van', label: 'Ngữ văn', group: 'Xã hội'),
    ThSelectOption(value: 'su', label: 'Lịch sử', group: 'Xã hội', description: 'Lớp 6–9'),
    ThSelectOption(value: 'anh', label: 'Tiếng Anh', group: 'Ngoại ngữ', enabled: false),
  ];

  Widget pad(Widget child) => Align(
    alignment: Alignment.topCenter,
    child: Padding(padding: const EdgeInsets.all(16), child: child),
  );
  String fieldText(WidgetTester tester) => tester.widget<EditableText>(find.byType(EditableText).first).controller.text;

  group('ThSelect extensions', () {
    testWidgets('groups show headings in order of first appearance', (tester) async {
      await tester.pumpWidget(
        harness(pad(ThSelect<String>(label: 'Môn', options: subjects, value: null, onChanged: (_) {}))),
      );
      await tester.tap(find.byType(ThSelect<String>));
      await tester.pumpAndSettle();
      final tn = tester.getTopLeft(find.text('Tự nhiên')).dy;
      final xh = tester.getTopLeft(find.text('Xã hội')).dy;
      expect(tn < tester.getTopLeft(find.text('Toán')).dy, isTrue);
      expect(xh > tester.getTopLeft(find.text('Vật lý')).dy, isTrue);
      expect(find.text('Lớp 6–9'), findsOneWidget, reason: 'the description line');
    });

    testWidgets('searchable filters accent-insensitively and Enter picks', (tester) async {
      String? picked;
      await tester.pumpWidget(
        harness(
          pad(
            StatefulBuilder(
              builder: (context, set) => ThSelect<String>(
                label: 'Môn',
                options: subjects,
                value: picked,
                searchable: true,
                onChanged: (v) => set(() => picked = v),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.byType(EditableText));
      await tester.enterText(find.byType(EditableText), 'ngu van');
      await tester.pumpAndSettle();
      expect(find.text('Toán'), findsNothing);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(picked, 'van');
      expect(fieldText(tester), 'Ngữ văn');
    });

    testWidgets('creatable adds the typed text as a value', (tester) async {
      String? picked;
      await tester.pumpWidget(
        harness(
          pad(
            ThSelect<String>(
              label: 'Nhãn',
              options: subjects,
              value: null,
              creatable: true,
              onChanged: (v) => picked = v,
            ),
          ),
        ),
      );
      await tester.tap(find.byType(EditableText));
      await tester.enterText(find.byType(EditableText), 'Tin học');
      await tester.pumpAndSettle();
      expect(find.text('Thêm “Tin học”'), findsOneWidget);
      await tester.tap(find.text('Thêm “Tin học”'));
      await tester.pumpAndSettle();
      expect(picked, 'Tin học');
    });

    testWidgets('async: onSearch is called and loading shows in the menu', (tester) async {
      final queries = <String>[];
      await tester.pumpWidget(
        harness(
          pad(
            ThSelect<String>(
              label: 'Trường',
              options: const [],
              value: null,
              loading: true,
              onSearch: queries.add,
              onChanged: (_) {},
            ),
          ),
        ),
      );
      await tester.tap(find.byType(EditableText));
      await tester.enterText(find.byType(EditableText), 'le');
      await tester.pump();
      expect(queries, ['le']);
      expect(find.text('Đang tải'), findsWidgets);
    });

    testWidgets('clearable on a nullable select reports null', (tester) async {
      var value = 'toan' as String?;
      await tester.pumpWidget(
        harness(
          pad(
            StatefulBuilder(
              builder: (context, set) => ThSelect<String?>(
                label: 'Môn',
                options: const [ThSelectOption(value: 'toan', label: 'Toán')],
                value: value,
                clearable: true,
                onChanged: (v) => set(() => value = v),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.bySemanticsLabel('Xoá nội dung'));
      await tester.pump();
      expect(value, isNull);
    });

    testWidgets('more than 100 options render lazily', (tester) async {
      final many = [for (var i = 0; i < 500; i++) ThSelectOption(value: i, label: 'Học sinh $i')];
      await tester.pumpWidget(
        harness(pad(ThSelect<int>(label: 'Học sinh', options: many, value: null, onChanged: (_) {}))),
      );
      await tester.tap(find.byType(EditableText));
      await tester.pumpAndSettle();
      expect(find.text('Học sinh 0'), findsOneWidget);
      expect(find.text('Học sinh 400'), findsNothing);
    });
  });

  group('ThMultiSelect', () {
    testWidgets('picks several, shows chips, × removes one, menu stays open', (tester) async {
      var values = <String>['toan'];
      await tester.pumpWidget(
        harness(
          pad(
            StatefulBuilder(
              builder: (context, set) => ThMultiSelect<String>(
                label: 'Môn',
                options: subjects,
                values: values,
                onChanged: (v) => set(() => values = v),
              ),
            ),
          ),
        ),
      );
      expect(find.text('Toán'), findsOneWidget, reason: 'a chip');
      await tester.tap(find.byType(ThMultiSelect<String>));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Ngữ văn'));
      await tester.pumpAndSettle();
      expect(values, ['toan', 'van']);
      expect(find.text('Vật lý'), findsOneWidget, reason: 'menu still open');
      await tester.tap(find.bySemanticsLabel('Bỏ Toán'));
      await tester.pumpAndSettle();
      expect(values, ['van']);
    });

    testWidgets('tags mode: typed text becomes a value; Backspace removes the last', (tester) async {
      var values = <String>[];
      await tester.pumpWidget(
        harness(
          pad(
            StatefulBuilder(
              builder: (context, set) => ThMultiSelect<String>(
                label: 'Thẻ',
                options: const [],
                values: values,
                creatable: true,
                onChanged: (v) => set(() => values = v),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.byType(EditableText));
      await tester.enterText(find.byType(EditableText), 'ôn thi');
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(values, ['ôn thi']);
      await tester.sendKeyEvent(LogicalKeyboardKey.backspace);
      await tester.pumpAndSettle();
      expect(values, isEmpty);
    });

    testWidgets('maxTags collapses the rest into +n', (tester) async {
      await tester.pumpWidget(
        harness(
          pad(
            ThMultiSelect<String>(
              label: 'Môn',
              options: subjects,
              values: const ['toan', 'ly', 'van'],
              maxTags: 1,
              onChanged: (_) {},
            ),
          ),
        ),
      );
      expect(find.text('+2'), findsOneWidget);
    });
  });

  group('ThCascader', () {
    Widget cascader(
      List<String>? value,
      ValueChanged<List<String>?> onChanged, {
      Future<void> Function(ThCascaderOption<String>)? load,
    }) => ThCascader<String>(
      label: 'Địa chỉ',
      options: vnDivisions,
      value: value,
      onLoadChildren: load,
      onChanged: onChanged,
      placeholder: 'Chọn tỉnh/thành',
    );

    testWidgets('opens a branch into a second column and picks a leaf', (tester) async {
      List<String>? picked;
      await tester.pumpWidget(
        harness(pad(cascader(null, (v) => picked = v)), media: const MediaQueryData(size: Size(1000, 900))),
      );
      tester.view.physicalSize = const Size(2000, 1800);
      tester.view.devicePixelRatio = 2;
      addTearDown(tester.view.reset);
      await tester.pumpAndSettle();
      await tester.tap(find.byType(EditableText));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Đà Nẵng'));
      await tester.pumpAndSettle();
      expect(find.text('An Giang'), findsOneWidget, reason: 'first column still shown');
      await tester.tap(find.text('Phường Sơn Trà'));
      await tester.pumpAndSettle();
      expect(picked, ['da-nang', 'da-nang/son-tra']);
      expect(fieldText(tester), 'Đà Nẵng / Phường Sơn Trà');
    });

    testWidgets('on a phone, one level at a time with a back row', (tester) async {
      tester.view.physicalSize = const Size(720, 1600);
      tester.view.devicePixelRatio = 2;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(harness(pad(cascader(null, (_) {}))));
      await tester.tap(find.byType(EditableText));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Đà Nẵng'));
      await tester.pumpAndSettle();
      expect(find.text('An Giang'), findsNothing);
      expect(find.text('Phường Sơn Trà'), findsOneWidget);
      await tester.tap(find.text('Đà Nẵng'));
      await tester.pumpAndSettle();
      expect(find.text('An Giang'), findsOneWidget, reason: 'back to the provinces');
    });

    testWidgets('search across levels, accent-insensitive', (tester) async {
      List<String>? picked;
      await tester.pumpWidget(harness(pad(cascader(null, (v) => picked = v))));
      await tester.tap(find.byType(EditableText));
      await tester.enterText(find.byType(EditableText), 'ba dinh ha noi');
      await tester.pumpAndSettle();
      expect(find.text('Hà Nội / Phường Ba Đình'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(picked, ['ha-noi', 'ha-noi/ba-dinh']);
    });

    testWidgets('loads children on demand with a spinner meanwhile', (tester) async {
      final done = Completer<void>();
      ThCascaderOption<String>? asked;
      await tester.pumpWidget(
        harness(
          pad(
            cascader(
              null,
              (_) {},
              load: (o) {
                asked = o;
                return done.future;
              },
            ),
          ),
        ),
      );
      await tester.tap(find.byType(EditableText));
      await tester.pumpAndSettle();
      await tester.tap(find.text('An Giang'));
      await tester.pump();
      expect(asked?.value, 'an-giang');
      expect(find.byType(ThSpinner), findsOneWidget);
      done.complete();
      await tester.pumpAndSettle();
      expect(find.byType(ThSpinner), findsNothing);
    });
  });

  group('ThTransfer', () {
    const students = [
      ThTransferOption(value: 'lan', label: 'Nguyễn Lan Anh'),
      ThTransferOption(value: 'binh', label: 'Lê Văn Bình'),
      ThTransferOption(value: 'minh', label: 'Trần Minh', enabled: false),
      ThTransferOption(value: 'hoa', label: 'Phạm Hoà'),
    ];

    Widget transfer(List<String> value, ValueChanged<List<String>> onChanged) =>
        ThTransfer<String>(label: 'Lớp 6A', options: students, value: value, onChanged: onChanged);

    testWidgets('ticks and moves to the chosen list in option order', (tester) async {
      var value = <String>['hoa'];
      await tester.pumpWidget(
        harness(pad(StatefulBuilder(builder: (context, set) => transfer(value, (v) => set(() => value = v))))),
      );
      final move = find.bySemanticsLabel('Chuyển sang “Đã chọn”');
      ThIconButton moveButton() => tester.widget<ThIconButton>(
        find.byWidgetPredicate((w) => w is ThIconButton && w.label == 'Chuyển sang “Đã chọn”'),
      );
      expect(moveButton().onPressed, isNull, reason: 'nothing ticked');
      await tester.tap(find.text('Lê Văn Bình'));
      await tester.pump();
      await tester.tap(move);
      await tester.pump();
      expect(value, ['binh', 'hoa']);
    });

    testWidgets('select all skips disabled items; search filters', (tester) async {
      var value = <String>[];
      await tester.pumpWidget(
        harness(pad(StatefulBuilder(builder: (context, set) => transfer(value, (v) => set(() => value = v))))),
      );
      await tester.tap(find.text('Chưa chọn'));
      await tester.pump();
      await tester.tap(find.bySemanticsLabel('Chuyển sang “Đã chọn”'));
      await tester.pump();
      expect(value, ['lan', 'binh', 'hoa']);
      await tester.enterText(find.byType(EditableText).last, 'binh');
      await tester.pump();
      expect(find.text('Phạm Hoà'), findsNothing);
      expect(find.text('Lê Văn Bình'), findsOneWidget);
    });
  });

  // Goldens
  goldenTest(
    'select_extended',
    () => ThSelect<String>(label: 'Môn học', options: subjects, value: 'van', searchable: true, onChanged: (_) {}),
    wholeScreen: true,
    height: 520,
    setup: (tester) async {
      await tester.tap(find.byType(EditableText));
      await tester.pump();
    },
  );

  goldenTest(
    'multi_select',
    () => Samples(gap: 16, stretch: true, [
      ThMultiSelect<String>(
        label: 'Môn học',
        options: subjects,
        values: const ['toan', 'su'],
        hint: 'Chọn nhiều môn',
        onChanged: (_) {},
      ),
      ThMultiSelect<String>(
        label: 'Thẻ',
        options: subjects,
        values: const ['toan', 'ly', 'van'],
        maxTags: 2,
        creatable: true,
        size: ThFieldSize.sm,
        variant: ThFieldVariant.filled,
        onChanged: (_) {},
      ),
      ThMultiSelect<String>(
        label: 'Đang mở',
        options: subjects,
        values: const ['ly'],
        clearable: true,
        onChanged: (_) {},
      ),
    ]),
    wholeScreen: true,
    height: 640,
    setup: (tester) async {
      await tester.tap(find.text('Đang mở'));
      await tester.pump();
    },
  );

  goldenTest(
    'cascader',
    () => ThCascader<String>(
      label: 'Địa chỉ',
      options: vnDivisions,
      value: const ['ha-noi', 'ha-noi/ba-dinh'],
      onChanged: (_) {},
    ),
    width: 720,
    height: 420,
    wholeScreen: true,
    setup: (tester) async {
      await tester.tap(find.byType(EditableText));
      await tester.pump();
    },
  );

  goldenTest(
    'cascader_phone',
    () => ThCascader<String>(
      label: 'Địa chỉ',
      options: vnDivisions,
      value: const ['ho-chi-minh', 'ho-chi-minh/ben-thanh'],
      onChanged: (_) {},
    ),
    height: 420,
    wholeScreen: true,
    setup: (tester) async {
      await tester.tap(find.byType(EditableText));
      await tester.pump();
    },
  );

  const goldenStudents = [
    ThTransferOption(value: 'lan', label: 'Nguyễn Lan Anh', description: 'Lớp 5A'),
    ThTransferOption(value: 'binh', label: 'Lê Văn Bình'),
    ThTransferOption(value: 'minh', label: 'Trần Minh', enabled: false),
    ThTransferOption(value: 'hoa', label: 'Phạm Hoà'),
    ThTransferOption(value: 'an', label: 'Đỗ An'),
  ];

  goldenTest(
    'transfer',
    () => ThTransfer<String>(
      label: 'Học sinh lớp 6A',
      options: goldenStudents,
      value: const ['an'],
      hint: 'Chọn học sinh rồi bấm mũi tên',
      onChanged: (_) {},
    ),
    width: 720,
    setup: (tester) async {
      await tester.tap(find.text('Lê Văn Bình'));
      await tester.pump();
    },
  );

  goldenTest(
    'transfer_phone',
    () => ThTransfer<String>(
      label: 'Học sinh lớp 6A',
      options: goldenStudents,
      value: const ['an'],
      listHeight: ThSize.hit * 3.5,
      onChanged: (_) {},
    ),
  );
}
