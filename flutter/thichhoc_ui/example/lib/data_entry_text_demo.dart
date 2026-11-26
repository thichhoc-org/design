import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Data entry I (#31), text inputs: TextField sizes / variants / clear /
/// counter / addons, PasswordField, SearchField, CodeInput, NumberField,
/// Autocomplete and Mentions.
class DataEntryTextDemo extends StatefulWidget {
  const DataEntryTextDemo({super.key});

  @override
  State<DataEntryTextDemo> createState() => _DataEntryTextDemoState();
}

class _DataEntryTextDemoState extends State<DataEntryTextDemo> {
  num? _fee = 1500000;
  num? _score = 8.5;
  String _searched = '';

  static const _schools = [
    ThAutocompleteOption(value: 'll-thcs', label: 'THCS Lê Lợi', description: 'Quận 3'),
    ThAutocompleteOption(value: 'll-thpt', label: 'THPT Lê Lợi', description: 'Hà Đông'),
    ThAutocompleteOption(value: 'nd', label: 'THCS Nguyễn Du', description: 'Quận 1'),
    ThAutocompleteOption(value: 'pbc', label: 'THPT Phan Bội Châu', description: 'Vinh'),
  ];

  static const _people = [
    ThMentionOption(value: 'lan.anh', label: 'Lan Anh', description: 'Lớp 7A'),
    ThMentionOption(value: 'lan.huong', label: 'Lan Hương', description: 'Lớp 7B'),
    ThMentionOption(value: 'minh', label: 'Đức Minh', description: 'Giáo viên'),
  ];

  static const _topics = [
    ThMentionOption(value: 'phan-so', label: 'Phân số'),
    ThMentionOption(value: 'hinh-hoc', label: 'Hình học'),
  ];

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ThSpace.unit * 4,
      children: [
        const ThTextField(label: 'Nhỏ (sm)', size: ThFieldSize.sm, placeholder: 'Cao 36'),
        const ThTextField(label: 'Lớn (lg)', size: ThFieldSize.lg, placeholder: 'Cao 52'),
        const ThTextField(label: 'Nền (filled)', variant: ThFieldVariant.filled, placeholder: 'Lọc theo tên'),
        const ThTextField(label: 'Có nút xoá', clearable: true, initialValue: 'Phân số'),
        const ThTextField(
          label: 'Giới thiệu lớp',
          counter: true,
          maxLength: 60,
          multiline: true,
          autosize: true,
          rows: 2,
          maxRows: 5,
        ),
        const ThTextField(
          label: 'Trang lớp',
          addonBefore: Text('https://'),
          addonAfter: Text('.thichhoc.com'),
          initialValue: 'toan7a',
        ),
        const ThPasswordField(label: 'Mật khẩu mới', showStrength: true, hint: 'Ít nhất 8 ký tự'),
        ThSearchField(
          placeholder: 'Tìm bài học, lớp…',
          recent: const ['phân số', 'hình học', 'lớp 7A'],
          hint: _searched.isEmpty ? null : 'Đã tìm: $_searched',
          onSearch: (v) => setState(() => _searched = v),
        ),
        const ThCodeInput(label: 'Mã xác nhận', hint: 'Gửi tới số 0912 345 678'),
        ThNumberField(
          label: 'Học phí',
          value: _fee,
          currency: true,
          min: 0,
          step: 50000,
          onChanged: (v) => setState(() => _fee = v),
        ),
        ThNumberField(
          label: 'Điểm trung bình',
          value: _score,
          decimals: 2,
          min: 0,
          max: 10,
          step: 0.25,
          prefix: const Icon(LucideIcons.star),
          onChanged: (v) => setState(() => _score = v),
        ),
        const ThAutocomplete<String>(
          label: 'Trường học',
          options: _schools,
          placeholder: 'Gõ tên trường, không cần dấu',
          clearable: true,
        ),
        const ThMentions(
          label: 'Bình luận',
          sources: {'@': _people, '#': _topics},
          placeholder: 'Gõ @ để nhắc tên, # để gắn chủ đề',
          rows: 2,
          maxRows: 6,
        ),
      ],
    );
  }
}
