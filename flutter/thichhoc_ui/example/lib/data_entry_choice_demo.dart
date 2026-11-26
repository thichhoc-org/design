import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Data entry I (#31), choice and value controls: CheckboxGroup, RadioGroup
/// buttons, Rating, Slider, ColorPicker.
class DataEntryChoiceDemo extends StatefulWidget {
  const DataEntryChoiceDemo({super.key});

  @override
  State<DataEntryChoiceDemo> createState() => _DataEntryChoiceDemoState();
}

class _DataEntryChoiceDemoState extends State<DataEntryChoiceDemo> {
  List<String> _subjects = ['toan'];
  String? _period = 'tuan';
  double _rating = 4;
  double _volume = 40;
  (double, double) _fee = (200, 600);
  Color? _color = ThColors.light.leaf;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ThSpace.unit * 5,
      children: [
        ThCheckboxGroup<String>(
          label: 'Môn học quan tâm',
          selectAll: true,
          options: const [
            ThCheckboxOption(value: 'toan', label: 'Toán'),
            ThCheckboxOption(value: 'van', label: 'Ngữ văn'),
            ThCheckboxOption(value: 'anh', label: 'Tiếng Anh', description: 'Có lớp giao tiếp buổi tối'),
          ],
          value: _subjects,
          onChanged: (v) => setState(() => _subjects = v),
        ),
        ThRadioGroup<String>(
          label: 'Xem theo',
          layout: ThRadioLayout.buttons,
          options: const [
            ThRadioOption(value: 'ngay', label: 'Ngày'),
            ThRadioOption(value: 'tuan', label: 'Tuần'),
            ThRadioOption(value: 'thang', label: 'Tháng'),
          ],
          value: _period,
          onChanged: (v) => setState(() => _period = v),
        ),
        ThRating(
          label: 'Đánh giá bài học',
          value: _rating,
          allowHalf: true,
          labels: const ['Tệ', 'Tạm', 'Được', 'Tốt', 'Tuyệt'],
          onChanged: (v) => setState(() => _rating = v),
        ),
        const ThRating(label: 'Trung bình khoá học', value: 4.5, readOnly: true, size: ThFieldSize.sm, onChanged: null),
        ThSlider(
          label: 'Âm lượng',
          value: _volume,
          marks: const [
            ThSliderMark(0, label: '0'),
            ThSliderMark(50),
            ThSliderMark(100, label: '100'),
          ],
          format: (v) => '${v.round()} %',
          onChanged: (v) => setState(() => _volume = v),
        ),
        ThSlider.range(
          label: 'Học phí (nghìn đồng)',
          values: _fee,
          max: 1000,
          step: 50,
          onChanged: (v) => setState(() => _fee = v),
        ),
        ThColorPicker(label: 'Màu của lớp', value: _color, onChanged: (c) => setState(() => _color = c)),
      ],
    );
  }
}
