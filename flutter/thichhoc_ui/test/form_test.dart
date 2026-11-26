import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// Form (#33): rules, ThForm / ThFormField binding, the error summary,
/// dependencies, ThFormList, and the visual parts driven by Flutter's Form.
void main() {
  group('thCheckRules (the same table as React form.test.tsx)', () {
    final table = <(Object?, List<ThRule>, String?)>[
      ('', [const ThRule(required: true)], 'Họ tên không được để trống'),
      ('  ', [const ThRule(required: true, whitespace: true)], 'Họ tên không được để trống'),
      ('  ', [const ThRule(required: true)], null),
      (<String>[], [const ThRule(required: true)], 'Họ tên không được để trống'),
      (false, [const ThRule(required: true)], 'Họ tên không được để trống'),
      ('ab', [const ThRule(min: 3)], 'Họ tên cần ít nhất 3 ký tự'),
      ('abcd', [const ThRule(max: 3)], 'Họ tên chỉ được tối đa 3 ký tự'),
      ('Lợi', [const ThRule(min: 3)], null),
      (5, [const ThRule(min: 10)], 'Họ tên phải từ 10 trở lên'),
      (50, [const ThRule(max: 10)], 'Họ tên không được lớn hơn 10'),
      (['a'], [const ThRule(min: 2)], 'Họ tên: chọn ít nhất 2'),
      (['a', 'b', 'c'], [const ThRule(max: 2)], 'Họ tên: chọn tối đa 2'),
      ('lan@', [const ThRule(type: ThRuleType.email)], 'Họ tên cần có dạng ten@vidu.com'),
      ('lan@thichhoc.com', [const ThRule(type: ThRuleType.email)], null),
      ('thichhoc.com', [const ThRule(type: ThRuleType.url)], 'Họ tên cần có dạng https://vidu.com'),
      ('https://thichhoc.com', [const ThRule(type: ThRuleType.url)], null),
      ('12a', [const ThRule(type: ThRuleType.number)], 'Họ tên phải là số'),
      ('1.5', [const ThRule(type: ThRuleType.integer)], 'Họ tên phải là số nguyên'),
      ('0912', [ThRule(pattern: RegExp(r'^\d{10}$'))], 'Họ tên chưa đúng định dạng'),
      ('', [const ThRule(min: 3)], null),
      ('ab', [const ThRule(min: 3, message: 'Ít nhất {min} chữ')], 'Ít nhất 3 chữ'),
      ('x', [ThRule(validator: (v, _) => v == 'x' ? 'Không dùng x' : null)], 'Không dùng x'),
    ];
    for (final (value, rules, expected) in table) {
      test('$value → $expected', () {
        expect(thCheckRules(value, rules, 'Họ tên', const {}, ThStrings.vi).error, expected);
      });
    }

    test("falls back to 'Mục này' without a label", () {
      expect(
        thCheckRules('', [const ThRule(required: true)], null, const {}, ThStrings.vi).error,
        'Mục này không được để trống',
      );
    });

    test('paths read and write nested maps and lists', () {
      var v = thSetPath(const {}, 'students.1.name', 'Lan');
      expect(v, {
        'students': [
          null,
          {'name': 'Lan'},
        ],
      });
      v = thSetPath(v, 'students.0.name', 'Minh');
      expect(thGetPath(v, 'students.0.name'), 'Minh');
      expect(thGetPath(v, 'students.5.name'), isNull);
    });
  });

  Widget text(String name, String label, {bool required = false, List<ThRule> rules = const [], String? hint}) =>
      ThFormField<String>(
        name: name,
        label: label,
        required: required,
        rules: rules,
        hint: hint,
        builder: (context, f) => ThTextField(
          label: f.label,
          hideLabel: f.hideLabel,
          controller: f.textController,
          onChanged: f.onChanged,
          hint: f.hint,
          error: f.error,
          enabled: f.enabled,
          readOnly: f.readOnly,
        ),
      );

  Widget signup({ThFormController? controller, FutureOr<void> Function(ThFormValues)? onSubmit}) => ListView(
    children: [
      ThForm(
        controller: controller,
        initialValues: const {'name': '', 'email': ''},
        onSubmit: onSubmit ?? (_) {},
        children: [
          text('name', 'Họ tên', required: true),
          text(
            'email',
            'Email',
            required: true,
            rules: const [ThRule(type: ThRuleType.email)],
            hint: 'Dùng để đăng nhập',
          ),
          Builder(
            builder: (context) => ThButton(label: 'Đăng ký', onPressed: () => ThForm.controllerOf(context)!.submit()),
          ),
        ],
      ),
    ],
  );

  Finder input(String label) => find.descendant(
    of: find.byWidgetPredicate((w) => w is ThFormField && w.label == label),
    matching: find.byType(EditableText),
  );

  group('ThForm + ThFormField', () {
    testWidgets('draws the label with a required mark; the input keeps the label as its name', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(harness(signup()));
      expect(find.text('*', findRichText: true), findsNWidgets(2));
      expect(find.bySemanticsLabel('Họ tên'), findsOneWidget);
      handle.dispose();
    });

    testWidgets('checks a field when focus leaves it and clears the error once fixed', (tester) async {
      await tester.pumpWidget(harness(signup()));
      await tester.tap(input('Họ tên'));
      await tester.pump();
      await tester.tap(input('Email'));
      await tester.pumpAndSettle();
      expect(find.text('Họ tên không được để trống'), findsOneWidget);
      await tester.enterText(input('Họ tên'), 'Lan');
      await tester.pump();
      expect(find.text('Họ tên không được để trống'), findsNothing);
    });

    testWidgets('a failed submit shows the summary and focuses the first failing field', (tester) async {
      var submitted = false;
      await tester.pumpWidget(harness(signup(onSubmit: (_) => submitted = true)));
      await tester.tap(find.text('Đăng ký'));
      await tester.pumpAndSettle();
      expect(find.text('Còn 2 mục cần sửa'), findsOneWidget);
      // field error and summary link
      expect(find.text('Email không được để trống'), findsNWidgets(2));
      expect(tester.widget<EditableText>(input('Họ tên')).focusNode.hasFocus, isTrue);
      await tester.tap(find.widgetWithText(ThTextLink, 'Email không được để trống'));
      await tester.pumpAndSettle();
      expect(tester.widget<EditableText>(input('Email')).focusNode.hasFocus, isTrue);
      expect(submitted, isFalse);
    });

    testWidgets('submits the values of the fields on screen once all pass; reset brings back the start', (
      tester,
    ) async {
      ThFormValues? got;
      final controller = ThFormController();
      addTearDown(controller.dispose);
      await tester.pumpWidget(harness(signup(controller: controller, onSubmit: (v) => got = v)));
      await tester.enterText(input('Họ tên'), 'Lan');
      await tester.enterText(input('Email'), 'lan@thichhoc.com');
      await tester.tap(find.text('Đăng ký'));
      await tester.pumpAndSettle();
      expect(got, {'name': 'Lan', 'email': 'lan@thichhoc.com'});
      controller.reset();
      await tester.pump();
      expect(tester.widget<EditableText>(input('Họ tên')).controller.text, '');
      controller.setError('email', 'Email đã được dùng');
      await tester.pump();
      expect(find.text('Email đã được dùng'), findsOneWidget);
    });

    testWidgets('async rules run when focus leaves, show "Đang kiểm tra…", and the submit waits', (tester) async {
      var calls = 0;
      final answer = Completer<String?>();
      ThFormValues? got;
      final controller = ThFormController();
      addTearDown(controller.dispose);
      await tester.pumpWidget(
        harness(
          ThForm(
            controller: controller,
            initialValues: const {'user': ''},
            onSubmit: (v) => got = v,
            children: [
              text(
                'user',
                'Tên đăng nhập',
                rules: [
                  ThRule(
                    validator: (v, _) {
                      calls++;
                      return calls == 1 ? answer.future : null;
                    },
                  ),
                ],
              ),
              text('other', 'Khác'),
            ],
          ),
        ),
      );
      await tester.enterText(input('Tên đăng nhập'), 'lan');
      await tester.pump();
      expect(calls, 0, reason: 'not on every keystroke');
      await tester.tap(input('Khác'));
      await tester.pump();
      expect(calls, 1);
      expect(find.text('Đang kiểm tra…'), findsOneWidget);
      answer.complete('Tên này đã có người dùng');
      await tester.pumpAndSettle();
      expect(find.text('Tên này đã có người dùng'), findsOneWidget);
      expect(find.text('Đang kiểm tra…'), findsNothing);
      await controller.submit();
      await tester.pumpAndSettle();
      expect(got, {'user': 'lan', 'other': null});
    });

    testWidgets('dependencies: the confirmation re-checks when the password changes', (tester) async {
      await tester.pumpWidget(
        harness(
          ThForm(
            initialValues: const {'pw': '', 'again': ''},
            onSubmit: (_) {},
            children: [
              text('pw', 'Mật khẩu'),
              ThFormField<String>(
                name: 'again',
                label: 'Nhập lại',
                dependencies: const ['pw'],
                rules: [ThRule(validator: (v, all) => v != all['pw'] ? 'Hai mật khẩu chưa khớp' : null)],
                builder: (context, f) => ThTextField(
                  label: f.label,
                  hideLabel: true,
                  controller: f.textController,
                  onChanged: f.onChanged,
                  error: f.error,
                ),
              ),
            ],
          ),
        ),
      );
      await tester.enterText(input('Mật khẩu'), 'abc');
      await tester.tap(input('Nhập lại'));
      await tester.enterText(input('Nhập lại'), 'abd');
      await tester.tap(input('Mật khẩu'));
      await tester.pumpAndSettle();
      expect(find.text('Hai mật khẩu chưa khớp'), findsOneWidget);
      await tester.enterText(input('Mật khẩu'), 'abd');
      await tester.pumpAndSettle();
      expect(find.text('Hai mật khẩu chưa khớp'), findsNothing);
    });

    testWidgets('a field shown by ThFormWatch counts only while it is on screen', (tester) async {
      ThFormValues? got;
      final controller = ThFormController();
      addTearDown(controller.dispose);
      await tester.pumpWidget(
        harness(
          ThForm(
            controller: controller,
            initialValues: const {'teacher': false, 'school': ''},
            onSubmit: (v) => got = v,
            errorSummary: false,
            children: [
              ThFormField<bool>(
                name: 'teacher',
                builder: (context, f) =>
                    ThCheckbox(label: 'Tôi là giáo viên', value: f.value ?? false, onChanged: f.onChanged),
              ),
              ThFormWatch<bool>(
                name: 'teacher',
                builder: (context, teacher) =>
                    teacher ?? false ? text('school', 'Trường', required: true) : const SizedBox.shrink(),
              ),
            ],
          ),
        ),
      );
      await tester.tap(find.text('Tôi là giáo viên'));
      await tester.pump();
      await controller.submit();
      await tester.pumpAndSettle();
      expect(find.text('Trường không được để trống'), findsOneWidget);
      expect(got, isNull);
      await tester.tap(find.text('Tôi là giáo viên'));
      await tester.pumpAndSettle();
      await controller.submit();
      await tester.pumpAndSettle();
      expect(got, {'teacher': false});
    });

    testWidgets('a required checkbox shows its error under itself', (tester) async {
      final controller = ThFormController();
      addTearDown(controller.dispose);
      await tester.pumpWidget(
        harness(
          ThForm(
            controller: controller,
            initialValues: const {'agree': false},
            onSubmit: (_) {},
            errorSummary: false,
            children: [
              ThFormField<bool>(
                name: 'agree',
                rules: const [ThRule(required: true, message: 'Hãy đồng ý điều khoản')],
                builder: (context, f) =>
                    ThCheckbox(label: 'Tôi đồng ý', value: f.value ?? false, onChanged: f.onChanged),
              ),
            ],
          ),
        ),
      );
      await controller.submit();
      await tester.pumpAndSettle();
      expect(find.text('Hãy đồng ý điều khoản'), findsOneWidget);
      await tester.tap(find.text('Tôi đồng ý'));
      await tester.pumpAndSettle();
      expect(find.text('Hãy đồng ý điều khoản'), findsNothing);
    });

    testWidgets('a disabled form disables its fields; the tooltip button is named after the label', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          ThForm(
            initialValues: const {'name': 'Lan'},
            enabled: false,
            requiredMark: ThRequiredMark.optional,
            children: [
              ThFormField<String>(
                name: 'name',
                label: 'Họ tên',
                tooltip: 'Tên trên giấy khai sinh',
                builder: (context, f) =>
                    ThTextField(label: f.label, hideLabel: true, controller: f.textController, enabled: f.enabled),
              ),
            ],
          ),
        ),
      );
      expect(
        tester.widget<EditableText>(find.byType(EditableText)).readOnly ||
            !tester.widget<ThTextField>(find.byType(ThTextField)).enabled,
        isTrue,
      );
      expect(find.text('Họ tên (không bắt buộc)', findRichText: true), findsOneWidget);
      expect(find.bySemanticsLabel('Giải thích thêm về Họ tên'), findsOneWidget);
      handle.dispose();
    });

    testWidgets("visual only, driven by Flutter's Form and FormField", (tester) async {
      final key = GlobalKey<FormState>();
      await tester.pumpWidget(
        harness(
          Form(
            key: key,
            child: ThForm(
              children: [
                FormField<String>(
                  validator: (v) => (v ?? '').isEmpty ? 'Nhập email' : null,
                  builder: (state) => ThFormField<String>(
                    label: 'Email',
                    required: true,
                    child: ThTextField(
                      label: 'Email',
                      hideLabel: true,
                      error: state.errorText,
                      onChanged: state.didChange,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
      expect(key.currentState!.validate(), isFalse);
      await tester.pump();
      expect(find.text('Nhập email'), findsOneWidget);
      expect(find.text('*', findRichText: true), findsOneWidget);
    });
  });

  group('ThFormList', () {
    Widget choices(ThFormController controller) => harness(
      ListView(
        children: [
          ThForm(
            controller: controller,
            initialValues: const {
              'choices': [
                {'text': 'Hà Nội'},
                {'text': 'Huế'},
              ],
            },
            onSubmit: (_) {},
            children: [
              ThFormList(
                name: 'choices',
                label: 'Đáp án',
                min: 1,
                max: 3,
                addLabel: 'Thêm đáp án',
                rowLabel: (i) => 'Đáp án ${i + 1}',
                newItem: () => {'text': ''},
                rowBuilder: (context, row) => ThFormField<String>(
                  name: row.name('text'),
                  label: row.label,
                  required: true,
                  builder: (context, f) => ThTextField(
                    label: f.label,
                    hideLabel: true,
                    controller: f.textController,
                    onChanged: f.onChanged,
                    error: f.error,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );

    List<String> texts(WidgetTester tester) =>
        tester.widgetList<EditableText>(find.byType(EditableText)).map((e) => e.controller.text).toList();

    testWidgets('adds, moves and removes rows with their values', (tester) async {
      final controller = ThFormController();
      addTearDown(controller.dispose);
      await tester.pumpWidget(choices(controller));
      await tester.tap(find.text('Thêm đáp án'));
      await tester.pumpAndSettle();
      expect(texts(tester), ['Hà Nội', 'Huế', '']);
      expect(tester.widgetList<EditableText>(find.byType(EditableText)).last.focusNode.hasFocus, isTrue);
      expect(tester.widget<ThButton>(find.widgetWithText(ThButton, 'Thêm đáp án')).onPressed, isNull);

      await tester.tap(find.bySemanticsLabel('Chuyển Đáp án 1 xuống'));
      await tester.pumpAndSettle();
      expect(texts(tester), ['Huế', 'Hà Nội', '']);
      expect(controller.getValue('choices.1.text'), 'Hà Nội');

      await tester.tap(find.bySemanticsLabel('Xoá Đáp án 3'));
      await tester.pumpAndSettle();
      expect(texts(tester), ['Huế', 'Hà Nội']);
    });

    testWidgets('an error moves with its row', (tester) async {
      final controller = ThFormController();
      addTearDown(controller.dispose);
      await tester.pumpWidget(choices(controller));
      controller.setValue('choices.1.text', '');
      await controller.validate();
      await tester.pumpAndSettle();
      expect(controller.errorOf('choices.1.text'), 'Đáp án 2 không được để trống');
      await tester.tap(find.bySemanticsLabel('Chuyển Đáp án 2 lên'));
      await tester.pumpAndSettle();
      expect(controller.errorOf('choices.0.text'), isNotNull);
      expect(controller.errorOf('choices.1.text'), isNull);
    });
  });

  // ---- goldens -------------------------------------------------------------------

  Widget field(
    String name,
    String label, {
    bool required = false,
    String? hint,
    String? tooltip,
    String? extra,
    List<ThRule> rules = const [],
  }) => ThFormField<String>(
    name: name,
    label: label,
    required: required,
    hint: hint,
    tooltip: tooltip,
    extra: extra,
    rules: rules,
    builder: (context, f) => ThTextField(
      label: f.label,
      hideLabel: true,
      controller: f.textController,
      onChanged: f.onChanged,
      hint: f.hint,
      error: f.error,
      enabled: f.enabled,
      readOnly: f.readOnly,
    ),
  );

  goldenTest(
    'form',
    () => ThForm(
      initialValues: const {'name': '', 'email': 'lan@', 'phone': ''},
      onSubmit: (_) {},
      children: [
        field('name', 'Họ và tên', required: true),
        field(
          'email',
          'Email',
          required: true,
          tooltip: 'Dùng để đăng nhập',
          extra: 'Ví dụ: lan@thichhoc.com',
          rules: const [ThRule(type: ThRuleType.email)],
        ),
        field('phone', 'Số điện thoại', hint: 'Không bắt buộc'),
        Builder(
          builder: (context) => ThFormActions(
            children: [
              ThButton(label: 'Gửi', onPressed: () => ThForm.controllerOf(context)!.submit()),
              ThButton(label: 'Nhập lại', variant: ThButtonVariant.ghost, onPressed: () {}),
            ],
          ),
        ),
      ],
    ),
    setup: (tester) async {
      await tester.tap(find.text('Gửi'));
      await tester.pumpAndSettle();
      FocusManager.instance.primaryFocus?.unfocus();
    },
  );

  goldenTest(
    'form_horizontal',
    width: 720,
    height: 600,
    () => ThForm(
      layout: ThFormLayout.horizontal,
      requiredMark: ThRequiredMark.optional,
      initialValues: const {'name': '', 'email': ''},
      onSubmit: (_) {},
      children: [
        field('name', 'Họ và tên', required: true),
        field('email', 'Email', hint: 'Dùng để đăng nhập'),
        ThFormActions(
          children: [ThButton(label: 'Lưu', onPressed: () {})],
        ),
      ],
    ),
  );

  goldenTest(
    'form_inline',
    width: 720,
    height: 400,
    () => ThForm(
      layout: ThFormLayout.inline,
      initialValues: const {'q': ''},
      children: [
        field('q', 'Tên lớp'),
        ThFormActions(
          children: [ThButton(label: 'Lọc', variant: ThButtonVariant.secondary, onPressed: () {})],
        ),
      ],
    ),
  );

  goldenTest(
    'form_list',
    () => ThForm(
      initialValues: const {
        'choices': [
          {'text': 'Hà Nội'},
          {'text': 'Huế'},
        ],
      },
      children: [
        ThFormList(
          name: 'choices',
          label: 'Đáp án',
          hint: 'Tối đa 6 đáp án',
          min: 1,
          rowLabel: (i) => 'Đáp án ${String.fromCharCode(65 + i)}',
          addLabel: 'Thêm đáp án',
          rowBuilder: (context, row) => ThFormField<String>(
            name: row.name('text'),
            label: row.label,
            builder: (context, f) =>
                ThTextField(label: f.label, hideLabel: true, controller: f.textController, onChanged: f.onChanged),
          ),
        ),
      ],
    ),
  );
}
