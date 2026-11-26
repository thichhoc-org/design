import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Form (#33): a sign-up form with sync and async rules, a ThFormList, and
/// the same visual parts driven by Flutter's own Form / FormField.
class FormDemo extends StatefulWidget {
  const FormDemo({super.key});

  @override
  State<FormDemo> createState() => _FormDemoState();
}

class _FormDemoState extends State<FormDemo> {
  final _form = ThFormController();
  final _flutterForm = GlobalKey<FormState>();
  String? _done;

  @override
  void dispose() {
    _form.dispose();
    super.dispose();
  }

  Widget _text(ThFieldState<String> f, {ThTextFieldType type = ThTextFieldType.text}) => ThTextField(
    label: f.label,
    hideLabel: f.hideLabel,
    type: type,
    controller: f.textController,
    onChanged: f.onChanged,
    hint: f.hint,
    error: f.error,
    enabled: f.enabled,
    readOnly: f.readOnly,
  );

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ThSpace.unit * 8,
      children: [
        ThForm(
          controller: _form,
          initialValues: const {
            'name': '',
            'user': '',
            'grade': null,
            'agree': false,
            'students': [
              {'name': 'Nguyễn Lan Anh'},
            ],
          },
          onSubmit: (values) async {
            await Future<void>.delayed(ThMotion.durationSlow);
            setState(() => _done = 'Đã tạo lớp với ${(values['students']! as List).length} học sinh');
          },
          children: [
            ThFormField<String>(
              name: 'name',
              label: 'Tên lớp',
              required: true,
              rules: const [ThRule(min: 2, whitespace: true)],
              builder: (context, f) => _text(f),
            ),
            ThFormField<String>(
              name: 'user',
              label: 'Mã lớp',
              required: true,
              hint: 'Chữ thường và số, 3–12 ký tự',
              tooltip: 'Học sinh nhập mã này để vào lớp. Không đổi được sau khi tạo.',
              rules: [
                ThRule(pattern: RegExp(r'^[a-z0-9]{3,12}$'), message: 'Chỉ dùng chữ thường và số, 3–12 ký tự'),
                ThRule(
                  validator: (v, _) async {
                    await Future<void>.delayed(ThMotion.durationSlow);
                    return v == 'toan7' ? 'Mã này đã có lớp dùng' : null;
                  },
                ),
              ],
              builder: (context, f) => _text(f),
            ),
            ThFormField<String>(
              name: 'grade',
              label: 'Khối',
              required: true,
              builder: (context, f) => ThSelect<String>(
                label: f.label,
                hideLabel: f.hideLabel,
                placeholder: 'Chọn khối',
                value: f.value,
                error: f.error,
                onChanged: f.onChanged,
                options: const [
                  ThSelectOption(value: '6', label: 'Lớp 6'),
                  ThSelectOption(value: '7', label: 'Lớp 7'),
                  ThSelectOption(value: '8', label: 'Lớp 8'),
                ],
              ),
            ),
            ThFormList(
              name: 'students',
              label: 'Học sinh',
              min: 1,
              max: 40,
              addLabel: 'Thêm học sinh',
              rowLabel: (i) => 'học sinh ${i + 1}',
              newItem: () => <String, Object?>{'name': ''},
              rowBuilder: (context, row) => ThFormField<String>(
                name: row.name('name'),
                label: 'Học sinh ${row.index + 1}',
                required: true,
                builder: (context, f) => _text(f),
              ),
            ),
            ThFormField<bool>(
              name: 'agree',
              rules: const [ThRule(required: true, message: 'Hãy xác nhận trước khi tạo lớp')],
              builder: (context, f) => ThCheckbox(
                label: 'Tôi là giáo viên chủ nhiệm của lớp này',
                value: f.value ?? false,
                onChanged: f.onChanged,
              ),
            ),
            ListenableBuilder(
              listenable: _form,
              builder: (context, _) => ThFormActions(
                children: [
                  ThButton(label: 'Tạo lớp', loading: _form.submitting, onPressed: _form.submit),
                  ThButton(label: 'Nhập lại', variant: ThButtonVariant.ghost, onPressed: () => _form.reset()),
                ],
              ),
            ),
          ],
        ),
        if (_done case final d?) ThBanner(tone: ThBannerTone.success, title: d),
        // Flutter's own Form drives the visual parts: ThForm keeps no state here.
        Text('Với Form của Flutter', style: th.text.title),
        Form(
          key: _flutterForm,
          child: ThForm(
            layout: ThFormLayout.horizontal,
            children: [
              FormField<String>(
                validator: (v) => (v ?? '').contains('@') ? null : 'Email cần có dạng ten@vidu.com',
                builder: (state) => ThFormField<String>(
                  label: 'Email',
                  required: true,
                  child: ThTextField(
                    label: 'Email',
                    hideLabel: true,
                    type: ThTextFieldType.email,
                    error: state.errorText,
                    onChanged: state.didChange,
                  ),
                ),
              ),
              ThFormActions(
                children: [
                  ThButton(
                    label: 'Kiểm tra',
                    variant: ThButtonVariant.secondary,
                    onPressed: () => _flutterForm.currentState!.validate(),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}
