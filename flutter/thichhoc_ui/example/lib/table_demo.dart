import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Data display I (#26): the table as cards (the phone default) and as a
/// table that scrolls sideways under a fixed first column.
class TableDemo extends StatefulWidget {
  const TableDemo({super.key});

  @override
  State<TableDemo> createState() => _TableDemoState();
}

class _Student {
  const _Student(this.id, this.name, this.klass, this.math, this.fee);

  final String id;
  final String name;
  final String klass;
  final double math;
  final int fee;
}

const _names = ['Nguyễn Lan Anh', 'Trần Minh Khoa', 'Phạm Thu Hà', 'Lê Đức Huy', 'Hoàng Ngọc Ánh', 'Vũ Quốc Bảo'];

final _students = [
  for (var i = 0; i < 60; i++)
    _Student(
      '$i',
      '${_names[i % _names.length]} ${i ~/ _names.length + 1}',
      '9${'ABCD'[i % 4]}',
      5 + (i * 37 % 21) / 4,
      1200000 + (i * 131 % 7) * 150000,
    ),
];

class _TableDemoState extends State<TableDemo> {
  var _sort = <ThTableSort>[];
  var _filters = <String, Set<String>>{};
  var _selected = <String>{};
  var _expanded = <String>{};
  var _page = 1;
  static const _pageSize = 3;

  late final _columns = <ThTableColumn<_Student>>[
    ThTableColumn(
      key: 'name',
      header: 'Họ tên',
      value: (r) => r.name,
      sortable: true,
      fixed: ThTableFixed.start,
      width: 168,
    ),
    ThTableColumn(
      key: 'klass',
      header: 'Lớp',
      value: (r) => r.klass,
      width: 112,
      filter: ThTableFilter(
        options: [
          for (final k in ['9A', '9B', '9C', '9D']) ThTableFilterOption(value: k, label: 'Lớp $k'),
        ],
      ),
    ),
    ThTableColumn(key: 'math', header: 'Toán', value: (r) => r.math, numeric: true, sortable: true, width: 96),
    ThTableColumn(
      key: 'fee',
      header: 'Học phí (₫)',
      value: (r) => r.fee,
      numeric: true,
      width: 136,
      cell: (context, r, _) => Text(thFormatCount(r.fee, ThLocale.vi), style: context.th.text.mono),
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final matching = thSortRows(thFilterRows(_students, _filters, _columns), _sort, _columns);
    final rows = matching.skip((_page - 1) * _pageSize).take(_pageSize).toList();
    final last = (matching.length / _pageSize).ceil().clamp(1, 1 << 30);
    ThTable<_Student> table(ThTableLayout layout) => ThTable<_Student>(
      label: 'Bảng điểm lớp 9',
      layout: layout,
      columns: _columns,
      rows: rows,
      rowKey: (r) => r.id,
      sort: _sort,
      onSortChanged: (s) => setState(() => _sort = s),
      filters: _filters,
      onFiltersChanged: (f) => setState(() {
        _filters = f;
        _page = 1;
      }),
      selection: ThTableSelection(selected: _selected, onChanged: (s) => setState(() => _selected = s)),
      expandable: ThTableExpandable(
        expanded: _expanded,
        onChanged: (s) => setState(() => _expanded = s),
        builder: (context, r) => Text('${r.name}: ghi chú của giáo viên chủ nhiệm.'),
      ),
      rowActions: (context, r) =>
          ThIconButton(icon: LucideIcons.pencil, label: 'Sửa ${r.name}', size: ThIconButtonSize.sm, onPressed: () {}),
      page: ThTablePage(
        page: _page,
        pageSize: _pageSize,
        total: matching.length,
        onPageChanged: (p) => setState(() => _page = p),
      ),
      // A stand-in pager until Pagination (#30) lands.
      pagination: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: ThSpace.unit * 2,
        children: [
          ThButton(
            label: 'Trước',
            size: ThButtonSize.sm,
            variant: ThButtonVariant.secondary,
            onPressed: _page > 1 ? () => setState(() => _page--) : null,
          ),
          ThButton(
            label: 'Sau',
            size: ThButtonSize.sm,
            variant: ThButtonVariant.secondary,
            onPressed: _page < last ? () => setState(() => _page++) : null,
          ),
        ],
      ),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ThSpace.unit * 6,
      children: [table(ThTableLayout.cards), table(ThTableLayout.table)],
    );
  }
}
