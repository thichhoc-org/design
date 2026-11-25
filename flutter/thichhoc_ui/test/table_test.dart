import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

class Student {
  const Student(this.id, this.name, this.klass, this.score);

  final String id;
  final String name;
  final String klass;
  final double score;
}

const students = [
  Student('1', 'Nguyễn Lan Anh', '9A', 8.5),
  Student('2', 'Trần Minh Khoa', '9B', 7),
  Student('3', 'Phạm Thu', '9A', 9.25),
];

final columns = <ThTableColumn<Student>>[
  ThTableColumn(key: 'name', header: 'Họ tên', value: (r) => r.name, sortable: true),
  ThTableColumn(
    key: 'klass',
    header: 'Lớp',
    value: (r) => r.klass,
    filter: const ThTableFilter(
      options: [
        ThTableFilterOption(value: '9A', label: '9A'),
        ThTableFilterOption(value: '9B', label: '9B'),
      ],
    ),
  ),
  ThTableColumn(key: 'score', header: 'Điểm', value: (r) => r.score, numeric: true, sortable: true),
];

/// Sizes the test surface: [width] wide, [height] tall, at 1×.
void surface(WidgetTester tester, double width, [double height = 800]) {
  tester.view
    ..physicalSize = Size(width, height)
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
}

Widget box(Widget child, {double? height}) => harness(
  Padding(
    padding: const EdgeInsets.all(16),
    child: height == null ? SingleChildScrollView(child: child) : SizedBox(height: height, child: child),
  ),
);

void main() {
  group('helpers', () {
    test('thSortRows: tone-insensitive, natural numbers, stable, several keys', () {
      expect(thSortRows(students, const [ThTableSort('score', ThSortDirection.desc)], columns).map((r) => r.id), [
        '3',
        '1',
        '2',
      ]);
      expect(thSortRows(students, const [ThTableSort('name')], columns).map((r) => r.id), ['1', '3', '2']);
      expect(thSortRows(students, const [ThTableSort('klass'), ThTableSort('score')], columns).map((r) => r.id), [
        '1',
        '3',
        '2',
      ]);
      final grades = [ThTableColumn<String>(key: 'g', header: 'g', value: (s) => s)];
      expect(thSortRows(['Lớp 10', 'Lớp 9'], const [ThTableSort('g')], grades).first, 'Lớp 9');
    });

    test('thFilterRows: values and a query without tone marks', () {
      expect(
        thFilterRows(students, {
          'klass': {'9A'},
        }, columns).map((r) => r.id),
        ['1', '3'],
      );
      expect(thFilterRows(students, {}, columns, query: 'nguyen').map((r) => r.id), ['1']);
    });

    test('thFill and thFormatCount', () {
      expect(thFill('{from}–{to} trong {total}', {'from': 1, 'to': 20, 'total': '10.000'}), '1–20 trong 10.000');
      expect(thFormatCount(10000, ThLocale.vi), '10.000');
      expect(thFormatCount(1234567, ThLocale.en), '1,234,567');
    });
  });

  group('ThTable', () {
    testWidgets('a row reads as label: value pairs; the header button says its sort', (tester) async {
      surface(tester, 900);
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        box(
          ThTable<Student>(
            label: 'Học sinh',
            columns: columns,
            rows: students,
            rowKey: (r) => r.id,
            layout: ThTableLayout.table,
            sort: const [ThTableSort('score')],
            onSortChanged: (_) {},
          ),
        ),
      );
      expect(find.bySemanticsLabel('Họ tên: Phạm Thu, Lớp: 9A, Điểm: 9.25'), findsOneWidget);
      expect(
        tester.getSemantics(find.bySemanticsLabel('Điểm')),
        matchesSemantics(
          label: 'Điểm',
          value: 'tăng dần',
          isButton: true,
          hasTapAction: true,
          isFocusable: true,
          hasEnabledState: true,
          isEnabled: true,
          hasFocusAction: true,
        ),
      );
      handle.dispose();
    });

    testWidgets('tapping a sortable header cycles asc → desc → none', (tester) async {
      surface(tester, 900);
      final seen = <List<ThTableSort>>[];
      var sort = <ThTableSort>[];
      await tester.pumpWidget(
        box(
          StatefulBuilder(
            builder: (context, set) => ThTable<Student>(
              label: 'Học sinh',
              columns: columns,
              rows: thSortRows(students, sort, columns),
              rowKey: (r) => r.id,
              layout: ThTableLayout.table,
              sort: sort,
              onSortChanged: (s) => set(() {
                sort = s;
                seen.add(s);
              }),
            ),
          ),
        ),
      );
      for (var i = 0; i < 3; i++) {
        await tester.tap(find.text('Điểm'));
        await tester.pump();
      }
      expect(seen, [
        [const ThTableSort('score')],
        [const ThTableSort('score', ThSortDirection.desc)],
        <ThTableSort>[],
      ]);
    });

    testWidgets('selection: row boxes, the page box, then the offer to select all', (tester) async {
      surface(tester, 900);
      var selected = <String>{};
      var all = false;
      await tester.pumpWidget(
        box(
          StatefulBuilder(
            builder: (context, set) => ThTable<Student>(
              label: 'Học sinh',
              columns: columns,
              rows: students,
              rowKey: (r) => r.id,
              layout: ThTableLayout.table,
              selection: ThTableSelection(
                selected: selected,
                onChanged: (s) => set(() => selected = s),
                all: all,
                onAllChanged: (v) => set(() => all = v),
              ),
              page: ThTablePage(page: 1, pageSize: 3, total: 120, onPageChanged: (_) {}),
            ),
          ),
        ),
      );
      final handle = tester.ensureSemantics();
      await tester.tap(find.bySemanticsLabel('Chọn Trần Minh Khoa'));
      await tester.pump();
      expect(selected, {'2'});
      expect(
        tester.getSemantics(find.bySemanticsLabel('Chọn mọi hàng trên trang')),
        isSemantics(isCheckStateMixed: true),
      );
      await tester.tap(find.bySemanticsLabel('Chọn mọi hàng trên trang'));
      await tester.pump();
      expect(selected, {'1', '2', '3'});
      expect(find.text('Đã chọn 3 hàng trên trang này.'), findsOneWidget);
      await tester.tap(find.text('Chọn tất cả 120 hàng'));
      await tester.pump();
      expect(all, isTrue);
      expect(find.text('Đã chọn tất cả 120 hàng.'), findsOneWidget);
      expect(find.text('1–3 trong 120'), findsOneWidget);
      handle.dispose();
    });

    testWidgets('keyboard: arrows move the active row, Space selects, Enter activates, → expands', (tester) async {
      surface(tester, 900);
      var selected = <String>{};
      var expanded = <String>{};
      final activated = <String>[];
      await tester.pumpWidget(
        box(
          StatefulBuilder(
            builder: (context, set) => ThTable<Student>(
              label: 'Học sinh',
              columns: columns,
              rows: students,
              rowKey: (r) => r.id,
              layout: ThTableLayout.table,
              onRowActivated: (r) => activated.add(r.id),
              selection: ThTableSelection(selected: selected, onChanged: (s) => set(() => selected = s)),
              expandable: ThTableExpandable(
                expanded: expanded,
                onChanged: (s) => set(() => expanded = s),
                builder: (context, r) => Text('Chi tiết ${r.name}'),
              ),
            ),
          ),
        ),
      );
      FocusManager.instance.highlightStrategy = FocusHighlightStrategy.alwaysTraditional;
      final region = find.byWidgetPredicate((w) => w is Focus && w.focusNode?.debugLabel == 'ThTable rows');
      Focus.of(tester.element(find.descendant(of: region, matching: find.byType(GestureDetector)).first))
          .requestFocus();
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyEvent(LogicalKeyboardKey.space);
      await tester.pump();
      expect(selected, {'2'});
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(activated, ['2']);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pump();
      expect(expanded, {'2'});
      expect(find.text('Chi tiết Trần Minh Khoa'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
      await tester.pump();
      expect(expanded, isEmpty);
      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(activated.last, '3');
      FocusManager.instance.highlightStrategy = FocusHighlightStrategy.automatic;
    });

    testWidgets('a filter button opens a sheet whose boxes change the filters', (tester) async {
      surface(tester, 900);
      Map<String, Set<String>>? got;
      await tester.pumpWidget(
        box(
          ThTable<Student>(
            label: 'Học sinh',
            columns: columns,
            rows: students,
            rowKey: (r) => r.id,
            layout: ThTableLayout.table,
            onFiltersChanged: (f) => got = f,
          ),
        ),
      );
      await tester.tap(find.bySemanticsLabel('Lọc theo Lớp'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('9B').last);
      await tester.pump();
      expect(got, {
        'klass': {'9B'},
      });
      await tester.tap(find.text('Bỏ lọc'));
      await tester.pumpAndSettle();
      expect(got, {'klass': <String>{}});
    });

    testWidgets('10 000 rows in a bounded height build lazily', (tester) async {
      surface(tester, 900);
      final many = [for (var i = 0; i < 10000; i++) Student('$i', 'Học sinh ${i + 1}', '9A', i % 10)];
      await tester.pumpWidget(
        box(
          ThTable<Student>(
            label: 'Học sinh',
            columns: columns,
            rows: many,
            rowKey: (r) => r.id,
            layout: ThTableLayout.table,
          ),
          height: 600,
        ),
      );
      expect(find.text('Học sinh 1'), findsOneWidget);
      expect(find.text('Học sinh 500'), findsNothing);
      expect(find.textContaining('Học sinh ').evaluate().length, lessThan(40));
    });

    testWidgets('auto: cards below sm, a table from sm', (tester) async {
      surface(tester, 375);
      final table = ThTable<Student>(
        label: 'Học sinh',
        columns: columns,
        rows: students,
        rowKey: (r) => r.id,
        onSortChanged: (_) {},
      );
      await tester.pumpWidget(box(table));
      expect(find.text('Sắp xếp theo'), findsOneWidget, reason: 'cards bring a sort field');
      expect(find.text('Lớp'), findsWidgets);
      surface(tester, 900);
      await tester.pumpWidget(box(table));
      expect(find.text('Sắp xếp theo'), findsNothing);
    });

    testWidgets('wide columns scroll sideways with the fixed column in place', (tester) async {
      surface(tester, 500);
      await tester.pumpWidget(
        box(
          ThTable<Student>(
            label: 'Học sinh',
            layout: ThTableLayout.table,
            rows: students,
            rowKey: (r) => r.id,
            columns: [
              ThTableColumn(key: 'name', header: 'Họ tên', value: (r) => r.name, fixed: ThTableFixed.start, width: 180),
              for (var i = 0; i < 4; i++)
                ThTableColumn(key: 'c$i', header: 'Cột $i', value: (r) => r.klass, width: 140),
            ],
          ),
        ),
      );
      final nameX = tester.getTopLeft(find.text('Phạm Thu')).dx;
      final colX = tester.getTopLeft(find.text('Cột 1')).dx;
      await tester.drag(find.text('Trần Minh Khoa'), const Offset(-200, 0));
      await tester.pump();
      expect(tester.getTopLeft(find.text('Phạm Thu')).dx, nameX);
      expect(tester.getTopLeft(find.text('Cột 1')).dx, lessThan(colX));
    });

    testWidgets('a resize handle is adjustable', (tester) async {
      surface(tester, 900);
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        box(
          ThTable<Student>(
            label: 'Học sinh',
            layout: ThTableLayout.table,
            rows: students,
            rowKey: (r) => r.id,
            columns: [
              ThTableColumn(key: 'name', header: 'Họ tên', value: (r) => r.name, width: 200, resizable: true),
              ThTableColumn(key: 'klass', header: 'Lớp', value: (r) => r.klass),
            ],
          ),
        ),
      );
      final node = find.bySemanticsLabel('Đổi độ rộng cột Họ tên');
      expect(tester.getSemantics(node).value, '200');
      tester.semantics.increase(find.semantics.byLabel('Đổi độ rộng cột Họ tên'));
      await tester.pump();
      expect(tester.getSemantics(node).value, '216');
      handle.dispose();
    });

    testWidgets('empty, error and the locale', (tester) async {
      surface(tester, 900);
      var retried = false;
      await tester.pumpWidget(
        box(
          ThTable<Student>(
            label: 'Học sinh',
            columns: columns,
            rows: const [],
            rowKey: (r) => r.id,
            layout: ThTableLayout.table,
          ),
        ),
      );
      expect(find.text('Không có dữ liệu'), findsOneWidget);
      await tester.pumpWidget(
        box(
          ThTable<Student>(
            label: 'Học sinh',
            columns: columns,
            rows: const [],
            rowKey: (r) => r.id,
            layout: ThTableLayout.table,
            error: 'Mất kết nối',
            onRetry: () => retried = true,
          ),
        ),
      );
      expect(find.text('Không tải được dữ liệu'), findsOneWidget);
      await tester.tap(find.text('Thử lại'));
      expect(retried, isTrue);
      await tester.pumpWidget(
        box(
          ThThemeScope(
            locale: ThLocale.en,
            child: ThTable<Student>(label: 'Students', columns: columns, rows: const [], rowKey: (r) => r.id),
          ),
        ),
      );
      expect(find.text('No data'), findsOneWidget);
    });
  });

  group('goldens', () {
    final golden = <ThTableColumn<Student>>[
      ThTableColumn(
        key: 'name',
        header: 'Họ tên',
        value: (r) => r.name,
        sortable: true,
        fixed: ThTableFixed.start,
        width: 170,
      ),
      ThTableColumn(key: 'klass', header: 'Lớp', value: (r) => r.klass, width: 120, filter: columns[1].filter),
      ThTableColumn(
        key: 'score',
        header: 'Toán',
        value: (r) => r.score,
        numeric: true,
        sortable: true,
        group: 'Điểm',
        width: 96,
      ),
      ThTableColumn(
        key: 'lit',
        header: 'Văn',
        value: (r) => (r.score - 1).toStringAsFixed(1),
        numeric: true,
        group: 'Điểm',
        width: 96,
      ),
    ];
    Widget table({ThTableLayout layout = ThTableLayout.table, ThDensity? density}) => ThTable<Student>(
      label: 'Bảng điểm',
      columns: golden,
      rows: students,
      rowKey: (r) => r.id,
      layout: layout,
      density: density,
      sort: const [ThTableSort('score', ThSortDirection.desc)],
      onSortChanged: (_) {},
      filters: const {
        'klass': {'9A'},
      },
      onFiltersChanged: (_) {},
      selection: ThTableSelection(selected: const {'2'}, onChanged: (_) {}),
      expandable: ThTableExpandable(
        expanded: const {'2'},
        onChanged: (_) {},
        builder: (context, r) => Text('Ghi chú về ${r.name}'),
      ),
      summary: const {'name': 'Trung bình', 'score': '8.25', 'lit': '7.25'},
      page: ThTablePage(page: 2, pageSize: 3, total: 30, onPageChanged: (_) {}),
    );

    goldenTest(
      'table',
      () => Samples([table(), table(density: ThDensity.compact)], gap: 24, stretch: true),
      width: 720,
      height: 980,
    );
    goldenTest('table_cards', () => table(layout: ThTableLayout.cards), width: 360, height: 1100);
    goldenTest(
      'table_states',
      () => Samples(
        [
          ThTable<Student>(
            label: 'Trống',
            columns: columns,
            rows: const [],
            rowKey: (r) => r.id,
            layout: ThTableLayout.table,
          ),
          ThTable<Student>(
            label: 'Đang tải',
            columns: columns,
            rows: const [],
            rowKey: (r) => r.id,
            layout: ThTableLayout.table,
            loading: true,
          ),
          ThTable<Student>(
            label: 'Lỗi',
            columns: columns,
            rows: const [],
            rowKey: (r) => r.id,
            layout: ThTableLayout.table,
            error: 'Kiểm tra kết nối mạng rồi thử lại.',
            onRetry: () {},
          ),
        ],
        gap: 24,
        stretch: true,
      ),
      width: 560,
      height: 1200,
    );
  });
}
