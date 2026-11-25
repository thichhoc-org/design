import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Data entry II (#36), dates and times: DatePicker (every type), the range
/// picker with presets, TimePicker, TimeRangePicker and the Calendar
/// display (#34). Fixed dates, so the gallery screenshot does not move with
/// today.
class DateTimeDemo extends StatefulWidget {
  const DateTimeDemo({super.key});

  @override
  State<DateTimeDemo> createState() => _DateTimeDemoState();
}

class _DateTimeDemoState extends State<DateTimeDemo> {
  DateTime? _birthday = DateTime(2012, 9, 5);
  DateTime? _week = DateTime(2025, 11, 17);
  DateTime? _month = DateTime(2025, 11);
  ThDateRange _range = ThDateRange(DateTime(2025, 11, 10), DateTime(2025, 11, 20));
  String? _time = '07:30';
  ThTimeRange _shift = const ThTimeRange('13:30', '17:00');
  DateTime? _day = DateTime(2025, 11, 12);

  static final _events = [
    ThCalendarEvent(id: '1', date: DateTime(2025, 11, 3), title: 'Toán'),
    ThCalendarEvent(id: '2', date: DateTime(2025, 11, 3), title: 'Ngữ văn', tone: ThCalendarEventTone.success),
    ThCalendarEvent(
      id: '3',
      date: DateTime(2025, 11, 12),
      title: 'Kiểm tra 15 phút',
      tone: ThCalendarEventTone.warning,
    ),
    ThCalendarEvent(id: '4', date: DateTime(2025, 11, 20), title: 'Ngày Nhà giáo Việt Nam'),
    ThCalendarEvent(id: '5', date: DateTime(2025, 11, 28), title: 'Họp phụ huynh', tone: ThCalendarEventTone.danger),
  ];

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ThSpace.unit * 5,
      children: [
        ThDatePicker(
          label: 'Ngày sinh',
          value: _birthday,
          max: DateTime(2025, 12, 31),
          hint: 'Gõ dd/mm/yyyy hoặc chọn trên lịch',
          onChanged: (v) => setState(() => _birthday = v),
        ),
        ThDatePicker(
          label: 'Tuần học',
          type: ThDatePickerType.week,
          value: _week,
          onChanged: (v) => setState(() => _week = v),
        ),
        ThDatePicker(
          label: 'Tháng báo cáo',
          type: ThDatePickerType.month,
          value: _month,
          onChanged: (v) => setState(() => _month = v),
        ),
        ThDateRangePicker(
          label: 'Khoảng thời gian',
          value: _range,
          presets: const [ThDatePreset.today, ThDatePreset.last7Days, ThDatePreset.last30Days, ThDatePreset.thisMonth],
          onChanged: (v) => setState(() => _range = v),
        ),
        ThTimePicker(
          label: 'Giờ vào lớp',
          value: _time,
          min: '06:00',
          max: '18:00',
          onChanged: (v) => setState(() => _time = v),
        ),
        ThTimeRangePicker(label: 'Ca học', value: _shift, step: 30, onChanged: (v) => setState(() => _shift = v)),
        ThCalendar(events: _events, month: DateTime(2025, 11), value: _day, onChanged: (d) => setState(() => _day = d)),
        // In a form: ThFormField draws the label and the error and binds the value.
        ThForm(
          initialValues: const {'exam': null},
          children: [
            ThFormField<DateTime>(
              name: 'exam',
              label: 'Ngày thi',
              required: true,
              builder: (context, f) => ThDatePicker(
                label: f.label,
                hideLabel: f.hideLabel,
                value: f.value,
                error: f.error,
                readOnly: f.readOnly,
                onChanged: f.enabled ? f.onChanged : null,
              ),
            ),
          ],
        ),
      ],
    );
  }
}
