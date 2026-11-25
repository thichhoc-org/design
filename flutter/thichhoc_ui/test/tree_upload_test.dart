import 'dart:async';

import 'dart:ui' show CheckedState;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// Data entry II (#36): ThTree (#34), ThTreeSelect / ThMultiTreeSelect,
/// ThUpload.

const _curriculum = [
  ThTreeItem(
    value: 'toan6',
    label: 'Toán 6',
    children: [
      ThTreeItem(
        value: 'c1',
        label: 'Chương 1. Số tự nhiên',
        children: [
          ThTreeItem(value: 'b1', label: 'Bài 1. Tập hợp'),
          ThTreeItem(value: 'b2', label: 'Bài 2. Cách ghi số tự nhiên'),
        ],
      ),
      ThTreeItem(
        value: 'c2',
        label: 'Chương 2. Hình học trực quan',
        children: [
          ThTreeItem(value: 'b3', label: 'Bài 3. Điểm, đường thẳng'),
          ThTreeItem(value: 'b4', label: 'Bài 4. Đoạn thẳng', enabled: false),
        ],
      ),
    ],
  ),
  ThTreeItem(value: 'van6', label: 'Ngữ văn 6', isLeaf: false),
];

Widget _box(Widget child) => SizedBox(width: 360, child: child);

void main() {
  group('ThTree', () {
    testWidgets('a chevron opens and closes a branch; expansion is reported', (tester) async {
      List<String>? seen;
      await tester.pumpWidget(
        harness(
          _box(
            ThTree<String>(
              label: 'Chương trình',
              items: _curriculum,
              initiallyExpanded: const ['toan6'],
              onExpandedChanged: (v) => seen = v,
            ),
          ),
        ),
      );
      expect(find.text('Chương 1. Số tự nhiên'), findsOneWidget);
      expect(find.text('Bài 1. Tập hợp'), findsNothing);
      await tester.tap(find.byIcon(ThIcons.chevronRight).at(1));
      await tester.pump();
      expect(seen, ['toan6', 'c1']);
      expect(find.text('Bài 1. Tập hợp'), findsOneWidget);
    });

    testWidgets('single selection picks one row; multiple toggles in document order', (tester) async {
      List<String>? single;
      await tester.pumpWidget(
        harness(
          _box(
            ThTree<String>(
              label: 'Chương trình',
              items: _curriculum,
              initiallyExpanded: const ['toan6', 'c1'],
              onSelectedChanged: (v) => single = v,
            ),
          ),
        ),
      );
      await tester.tap(find.text('Bài 2. Cách ghi số tự nhiên'));
      await tester.pump();
      expect(single, ['b2']);

      var multi = <String>['b2'];
      await tester.pumpWidget(
        harness(
          _box(
            StatefulBuilder(
              builder: (context, set) => ThTree<String>(
                label: 'Chương trình',
                items: _curriculum,
                initiallyExpanded: const ['toan6', 'c1'],
                selectionMode: ThTreeSelectionMode.multiple,
                selected: multi,
                onSelectedChanged: (v) => set(() => multi = v),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Bài 1. Tập hợp'));
      await tester.pump();
      expect(multi, ['b1', 'b2']);
      await tester.tap(find.text('Bài 2. Cách ghi số tự nhiên'));
      await tester.pump();
      expect(multi, ['b1']);
    });

    testWidgets('checking a branch checks its enabled leaves; the parent is mixed while some are', (tester) async {
      final handle = tester.ensureSemantics();
      var checked = <String>[];
      await tester.pumpWidget(
        harness(
          _box(
            StatefulBuilder(
              builder: (context, set) => ThTree<String>(
                label: 'Chương trình',
                items: _curriculum,
                initiallyExpanded: const ['toan6', 'c1', 'c2'],
                selectionMode: ThTreeSelectionMode.none,
                checkable: true,
                checked: checked,
                onCheckedChanged: (v) => set(() => checked = v),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Chương 1. Số tự nhiên'));
      await tester.pump();
      expect(checked, ['c1', 'b1', 'b2']);
      final toan = tester.getSemantics(find.text('Toán 6')).getSemanticsData();
      expect(toan.flagsCollection.isChecked, CheckedState.mixed);

      await tester.tap(find.text('Chương 2. Hình học trực quan'));
      await tester.pump();
      expect(checked, ['toan6', 'c1', 'b1', 'b2', 'c2', 'b3'], reason: 'the disabled lesson is left alone');

      await tester.tap(find.text('Bài 1. Tập hợp'));
      await tester.pump();
      expect(checked, ['b2', 'c2', 'b3']);
      handle.dispose();
    });

    testWidgets('an unloaded branch shows a spinner while its children load', (tester) async {
      final done = Completer<void>();
      var items = _curriculum;
      late StateSetter rebuild;
      await tester.pumpWidget(
        harness(
          _box(
            StatefulBuilder(
              builder: (context, set) {
                rebuild = set;
                return ThTree<String>(
                  label: 'Chương trình',
                  items: items,
                  onLoadChildren: (item) => done.future,
                );
              },
            ),
          ),
        ),
      );
      await tester.tap(find.byIcon(ThIcons.chevronRight).last);
      await tester.pump();
      expect(find.byType(ThSpinner), findsOneWidget);
      rebuild(() {
        items = [
          _curriculum.first,
          const ThTreeItem(
            value: 'van6',
            label: 'Ngữ văn 6',
            children: [ThTreeItem(value: 'v1', label: 'Bài 1. Tôi và các bạn')],
          ),
        ];
      });
      done.complete();
      await tester.pump();
      await tester.pump();
      expect(find.byType(ThSpinner), findsNothing);
      expect(find.text('Bài 1. Tôi và các bạn'), findsOneWidget);
    });

    testWidgets('keyboard: arrows move, → opens, ← goes to the parent, Enter selects, Space checks', (tester) async {
      List<String>? selected;
      List<String>? checked;
      await tester.pumpWidget(
        harness(
          _box(
            ThTree<String>(
              label: 'Chương trình',
              items: _curriculum,
              autofocus: true,
              checkable: true,
              onSelectedChanged: (v) => selected = v,
              onCheckedChanged: (v) => checked = v,
            ),
          ),
        ),
      );
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight); // open Toán 6
      await tester.pump();
      expect(find.text('Chương 1. Số tự nhiên'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight); // into its first child
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown); // Chương 2
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(selected, ['c2']);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft); // to the parent
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(selected, ['toan6']);
      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.sendKeyEvent(LogicalKeyboardKey.space);
      expect(checked, ['van6']);
      await tester.sendKeyEvent(LogicalKeyboardKey.keyT); // type-ahead: "Toán 6"
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(selected, ['toan6']);
    });

    testWidgets('Alt + ↓ moves a row after its next sibling; a drag onto a row moves it there', (tester) async {
      final moves = <ThTreeMove<String>>[];
      await tester.pumpWidget(
        harness(
          _box(
            ThTree<String>(
              label: 'Chương trình',
              items: _curriculum,
              initiallyExpanded: const ['toan6'],
              autofocus: true,
              draggable: true,
              onMove: moves.add,
            ),
          ),
        ),
      );
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown); // Chương 1
      await tester.sendKeyDownEvent(LogicalKeyboardKey.altLeft);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.altLeft);
      expect(moves.last, const ThTreeMove(value: 'c1', target: 'c2', position: ThTreeDropPosition.after));

      // Drag Chương 2 by its grip onto the middle of Ngữ văn 6: inside.
      final grip = find.byIcon(ThIcons.grip).at(2);
      final target = tester.getCenter(find.text('Ngữ văn 6'));
      final gesture = await tester.startGesture(tester.getCenter(grip));
      await gesture.moveBy(const Offset(0, 8));
      await tester.pump();
      await gesture.moveTo(Offset(target.dx, target.dy));
      await tester.pump();
      await gesture.moveTo(Offset(target.dx, target.dy + 1));
      await tester.pump();
      await gesture.up();
      await tester.pump();
      expect(moves.last, const ThTreeMove(value: 'c2', target: 'van6', position: ThTreeDropPosition.inside));
    });

    testWidgets('with a height, only the rows in view are built (10 000 rows)', (tester) async {
      final many = [for (var i = 0; i < 10000; i++) ThTreeItem(value: i, label: 'Học sinh $i')];
      await tester.pumpWidget(harness(_box(ThTree<int>(label: 'Học sinh', items: many, height: ThSize.hit * 5))));
      expect(find.text('Học sinh 0'), findsOneWidget);
      expect(find.text('Học sinh 9999'), findsNothing);
      expect(find.textContaining('Học sinh').evaluate().length, lessThan(30));
    });

    testWidgets('a query shows matches and their ancestors, accent-insensitive', (tester) async {
      await tester.pumpWidget(
        harness(_box(const ThTree<String>(label: 'Chương trình', items: _curriculum, query: 'duong thang'))),
      );
      expect(find.text('Toán 6'), findsOneWidget);
      expect(find.text('Chương 2. Hình học trực quan'), findsOneWidget);
      expect(find.textContaining('Điểm, đường thẳng', findRichText: true), findsOneWidget);
      expect(find.text('Chương 1. Số tự nhiên'), findsNothing);
      expect(find.text('Ngữ văn 6'), findsNothing);
    });

    goldenTest(
      'tree',
      () => ThTree<String>(
        label: 'Chương trình',
        items: _curriculum,
        initiallyExpanded: const ['toan6', 'c1'],
        selected: const ['b2'],
        draggable: true,
        onMove: (_) {},
      ),
    );

    goldenTest(
      'tree_checkable',
      () => const ThTree<String>(
        label: 'Chương trình',
        items: _curriculum,
        initiallyExpanded: ['toan6', 'c1', 'c2'],
        selectionMode: ThTreeSelectionMode.none,
        checkable: true,
        checked: ['b1', 'b3'],
      ),
    );
  });

  group('ThTreeSelect', () {
    testWidgets('a pick reports the value and closes the menu', (tester) async {
      String? value;
      await tester.pumpWidget(
        harness(
          _box(
            StatefulBuilder(
              builder: (context, set) => ThTreeSelect<String>(
                label: 'Bài học',
                items: _curriculum,
                value: value,
                placeholder: 'Chọn bài',
                onChanged: (v) => set(() => value = v),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Chọn bài'));
      await tester.pumpAndSettle();
      expect(find.text('Toán 6'), findsOneWidget);
      await tester.enterText(find.byType(EditableText), 'tap hop');
      await tester.pump();
      await tester.tap(find.textContaining('Tập hợp', findRichText: true));
      await tester.pumpAndSettle();
      expect(value, 'b1');
      expect(find.text('Toán 6'), findsNothing, reason: 'the menu closed');
      expect(find.text('Bài 1. Tập hợp'), findsOneWidget);
    });

    testWidgets('multiple shows chips; × removes one', (tester) async {
      var values = <String>['b1', 'b3'];
      await tester.pumpWidget(
        harness(
          _box(
            StatefulBuilder(
              builder: (context, set) => ThMultiTreeSelect<String>(
                label: 'Bài học',
                items: _curriculum,
                values: values,
                onChanged: (v) => set(() => values = v),
              ),
            ),
          ),
        ),
      );
      expect(find.text('Bài 1. Tập hợp'), findsOneWidget);
      expect(find.text('Bài 3. Điểm, đường thẳng'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Bỏ Bài 1. Tập hợp'));
      await tester.pump();
      expect(values, ['b3']);
    });

    testWidgets('checkable with the parent strategy reports a full branch as itself', (tester) async {
      var values = <String>[];
      await tester.pumpWidget(
        harness(
          _box(
            StatefulBuilder(
              builder: (context, set) => ThMultiTreeSelect<String>(
                label: 'Phạm vi',
                items: _curriculum,
                values: values,
                checkable: true,
                searchable: false,
                placeholder: 'Chọn phạm vi',
                initiallyExpanded: const ['toan6'],
                onChanged: (v) => set(() => values = v),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Chọn phạm vi'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Chương 1. Số tự nhiên').last);
      await tester.pump();
      expect(values, ['c1']);
      await tester.tap(find.text('Chương 2. Hình học trực quan').last);
      await tester.pump();
      expect(values, ['toan6'], reason: 'every enabled lesson of Toán 6 is checked');
    });

    goldenTest(
      'tree_select',
      () => ThMultiTreeSelect<String>(
        label: 'Phạm vi bài kiểm tra',
        items: _curriculum,
        values: const ['c1', 'b3'],
        checkable: true,
        initiallyExpanded: const ['toan6', 'c2'],
        onChanged: (_) {},
      ),
      height: 520,
      wholeScreen: true,
      setup: (tester) async {
        await tester.tap(find.byIcon(ThIcons.chevronDown));
        await tester.pumpAndSettle();
      },
    );
  });

  group('ThUpload', () {
    test('formatSize: bytes, one decimal under 10, none above, in the locale', () {
      const table = {
        512: ('512 B', '512 B'),
        1024: ('1 KB', '1 KB'),
        1536: ('1,5 KB', '1.5 KB'),
        524288: ('512 KB', '512 KB'),
        1047552: ('1023 KB', '1023 KB'),
        1258291: ('1,2 MB', '1.2 MB'),
        12582912: ('12 MB', '12 MB'),
        5368709120: ('5 GB', '5 GB'),
      };
      for (final MapEntry(key: bytes, value: (vi, en)) in table.entries) {
        expect(ThUpload.formatSize(bytes, ThLocale.vi), vi, reason: '$bytes');
        expect(ThUpload.formatSize(bytes, ThLocale.en), en, reason: '$bytes');
      }
    });

    test('validate checks count, type and size, in that order', () {
      const s = ThStrings.vi;
      expect(ThUpload.validate(name: 'a.png', size: 10, strings: s, accept: 'image/*', maxSize: 100), isNull);
      expect(ThUpload.validate(name: 'a.pdf', size: 10, strings: s, accept: 'image/*,.pdf'), isNull);
      expect(ThUpload.validate(name: 'a.PDF', size: 10, strings: s, accept: 'application/pdf'), isNull);
      expect(
        ThUpload.validate(name: 'a.docx', size: 10, strings: s, accept: 'image/*'),
        'a.docx: không nhận loại tệp này',
      );
      expect(
        ThUpload.validate(name: 'a.png', size: 6 * 1024 * 1024, strings: s, maxSize: 5 * 1024 * 1024),
        'a.png lớn hơn 5 MB',
      );
      expect(ThUpload.validate(name: 'a.png', size: 1, strings: s, count: 4, maxCount: 3), 'Chỉ nhận tối đa 3 tệp');
    });

    const files = [
      ThUploadFile(id: '1', name: 'bai-tap.pdf', size: 1258291),
      ThUploadFile(id: '2', name: 'anh-lop.png', size: 524288, status: ThUploadStatus.uploading, progress: 60),
      ThUploadFile(id: '3', name: 'de-thi.docx', status: ThUploadStatus.error),
    ];

    testWidgets('rows show their status; retry and remove call back with the file', (tester) async {
      var picked = 0;
      ThUploadFile? retried;
      ThUploadFile? removed;
      await tester.pumpWidget(
        harness(
          _box(
            ThUpload(
              label: 'Bài nộp',
              files: files,
              onPick: () => picked++,
              onRetry: (f) => retried = f,
              onRemove: (f) => removed = f,
            ),
          ),
        ),
      );
      expect(find.text('1,2 MB'), findsOneWidget);
      expect(find.byType(ThProgress), findsOneWidget);
      expect(find.text('Tải lên không thành công'), findsOneWidget);
      await tester.tap(find.text('Tải tệp lên'));
      expect(picked, 1);
      await tester.tap(find.bySemanticsLabel('Thử lại'));
      expect(retried?.id, '3');
      await tester.tap(find.bySemanticsLabel('Xoá bai-tap.pdf'));
      expect(removed?.id, '1');
    });

    testWidgets('the drop zone is one button; the add tile hides at maxCount', (tester) async {
      var picked = 0;
      await tester.pumpWidget(
        harness(_box(ThUpload(label: 'Ảnh', variant: ThUploadVariant.dropzone, files: const [], onPick: () => picked++))),
      );
      await tester.tap(find.text('Kéo thả tệp vào đây'));
      expect(picked, 1);

      Widget cards(int n) => harness(
        _box(
          ThUpload(
            label: 'Ảnh',
            variant: ThUploadVariant.pictureCard,
            maxCount: 2,
            files: files.take(n).toList(),
            onPick: () {},
          ),
        ),
      );
      await tester.pumpWidget(cards(1));
      expect(find.text('Thêm ảnh'), findsOneWidget);
      await tester.pumpWidget(cards(2));
      expect(find.text('Thêm ảnh'), findsNothing);
    });

    goldenTest(
      'upload_list',
      () => ThUpload(
        label: 'Bài nộp',
        hint: 'PDF hoặc Word, tối đa 10 MB',
        files: files,
        onPick: () {},
        onCamera: () {},
        onRetry: (_) {},
        onRemove: (_) {},
      ),
    );

    goldenTest(
      'upload_dropzone',
      () => ThUpload(
        label: 'Tài liệu',
        variant: ThUploadVariant.dropzone,
        hint: 'PDF, tối đa 10 MB',
        files: files.take(1).toList(),
        onPick: () {},
        onRemove: (_) {},
      ),
    );

    goldenTest(
      'upload_picture_card',
      () => ThUpload(
        label: 'Ảnh lớp học',
        variant: ThUploadVariant.pictureCard,
        files: files,
        maxCount: 6,
        onPick: () {},
        onRetry: (_) {},
        onRemove: (_) {},
      ),
    );
  });
}
