import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'vn_divisions.dart';

/// Data entry II (#36): Select extensions (groups, search, multiple, tags),
/// Cascader, Transfer.
class SelectCascaderDemo extends StatefulWidget {
  const SelectCascaderDemo({super.key});

  @override
  State<SelectCascaderDemo> createState() => _SelectCascaderDemoState();
}

const _subjects = [
  ThSelectOption(value: 'toan', label: 'Toán', group: 'Tự nhiên'),
  ThSelectOption(value: 'ly', label: 'Vật lý', group: 'Tự nhiên'),
  ThSelectOption(value: 'hoa', label: 'Hoá học', group: 'Tự nhiên'),
  ThSelectOption(value: 'van', label: 'Ngữ văn', group: 'Xã hội'),
  ThSelectOption(value: 'su', label: 'Lịch sử', group: 'Xã hội', description: 'Lớp 6–9'),
  ThSelectOption(value: 'anh', label: 'Tiếng Anh', group: 'Ngoại ngữ'),
];

const _students = [
  ThTransferOption(value: 'lan', label: 'Nguyễn Lan Anh'),
  ThTransferOption(value: 'binh', label: 'Lê Văn Bình'),
  ThTransferOption(value: 'minh', label: 'Trần Minh', enabled: false),
  ThTransferOption(value: 'hoa', label: 'Phạm Hoà'),
  ThTransferOption(value: 'an', label: 'Đỗ An'),
];

class _SelectCascaderDemoState extends State<SelectCascaderDemo> {
  String? _subject = 'van';
  List<String> _many = ['toan', 'su'];
  List<String> _tags = ['ôn thi'];
  List<String>? _address = ['ha-noi', 'ha-noi/ba-dinh'];
  List<String> _chosen = ['an'];

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ThSpace.unit * 5,
      children: [
        ThSelect<String?>(
          label: 'Môn học (tìm được)',
          options: _subjects,
          value: _subject,
          searchable: true,
          clearable: true,
          placeholder: 'Gõ tên môn, không cần dấu',
          onChanged: (v) => setState(() => _subject = v),
        ),
        ThMultiSelect<String>(
          label: 'Môn dạy',
          options: _subjects,
          values: _many,
          hint: 'Chọn nhiều môn',
          onChanged: (v) => setState(() => _many = v),
        ),
        ThMultiSelect<String>(
          label: 'Thẻ',
          options: const [],
          values: _tags,
          creatable: true,
          placeholder: 'Gõ rồi Enter để thêm',
          onChanged: (v) => setState(() => _tags = v),
        ),
        ThCascader<String>(
          label: 'Địa chỉ',
          options: vnDivisions,
          value: _address,
          clearable: true,
          placeholder: 'Tỉnh/Thành → Phường/Xã',
          onChanged: (v) => setState(() => _address = v),
        ),
        ThTransfer<String>(
          label: 'Học sinh lớp 6A',
          options: _students,
          value: _chosen,
          listHeight: ThSize.hit * 4,
          onChanged: (v) => setState(() => _chosen = v),
        ),
      ],
    );
  }
}
