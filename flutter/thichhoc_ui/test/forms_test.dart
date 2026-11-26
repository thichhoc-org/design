import 'dart:ui' show CheckedState, Tristate;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/src/foundation/pressable.dart' show FocusRing;
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

void main() {
  group('ThTextField', () {
    testWidgets('typing reaches onChanged; the label names the field', (tester) async {
      final handle = tester.ensureSemantics();
      String? typed;
      await tester.pumpWidget(harness(ThTextField(label: 'Email', onChanged: (v) => typed = v)));
      await tester.enterText(find.byType(EditableText), 'lan@thichhoc.com');
      expect(typed, 'lan@thichhoc.com');
      final node = tester.getSemantics(find.byType(EditableText));
      expect(node.label, contains('Email'));
      handle.dispose();
    });

    testWidgets('error replaces the hint and is a live region', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(harness(const ThTextField(label: 'Tên', hint: 'Tên hiển thị', error: 'Bắt buộc')));
      expect(find.text('Tên hiển thị'), findsNothing);
      expect(find.text('Bắt buộc'), findsOneWidget);
      expect(tester.getSemantics(find.text('Bắt buộc')).getSemanticsData().flagsCollection.isLiveRegion, isTrue);
      handle.dispose();
    });

    testWidgets('password masks; read-only and disabled do not accept typing', (tester) async {
      final c = TextEditingController(text: 'cố định');
      addTearDown(c.dispose);
      await tester.pumpWidget(
        harness(
          Column(
            children: [
              const ThTextField(label: 'Mật khẩu', type: ThTextFieldType.password),
              ThTextField(label: 'Mã lớp', controller: c, readOnly: true),
              const ThTextField(label: 'Khoá', enabled: false),
            ],
          ),
        ),
      );
      final fields = tester.widgetList<EditableText>(find.byType(EditableText)).toList();
      expect(fields[0].obscureText, isTrue);
      expect(fields[1].readOnly, isTrue);
      await tester.enterText(find.byType(EditableText).at(1), 'x');
      expect(c.text, 'cố định');
    });

    testWidgets('focus draws the accent ring', (tester) async {
      await tester.pumpWidget(harness(const ThTextField(label: 'Email')));
      await tester.tap(find.byType(EditableText));
      await tester.pumpAndSettle();
      final box = tester.widget<AnimatedContainer>(
        find.descendant(of: find.byType(ThTextField), matching: find.byType(AnimatedContainer)),
      );
      expect((box.decoration! as BoxDecoration).border!.top.color, ThColors.light.accent);
    });

    testWidgets('a tap shows the focus ring too, not only keyboard focus', (tester) async {
      await tester.pumpWidget(harness(const ThTextField(label: 'Email')));
      FocusRing ring() => tester.widget<FocusRing>(find.descendant(of: find.byType(ThTextField), matching: find.byType(FocusRing)));
      expect(ring().visible, isFalse);
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      expect(FocusManager.instance.highlightMode, FocusHighlightMode.touch);
      expect(ring().visible, isTrue);
    });

    goldenTest(
      'text_field',
      () {
        return const Samples(gap: 16, [
          ThTextField(label: 'Họ và tên', placeholder: 'Nguyễn Lan Anh', hint: 'Như trên giấy khai sinh'),
          ThTextField(label: 'Email', initialValue: 'lan.anh@thichhoc', error: 'Email chưa đúng định dạng'),
          ThTextField(
            label: 'Số điện thoại',
            type: ThTextFieldType.tel,
            prefix: Text('+84'),
            suffix: Icon(LucideIcons.phone),
            initialValue: '912 345 678',
          ),
          ThTextField(label: 'Mật khẩu', type: ThTextFieldType.password, initialValue: 'bimat123'),
          ThTextField(label: 'Mã lớp', initialValue: 'TOAN-9A', readOnly: true),
          ThTextField(label: 'Không sửa được', initialValue: 'Đã khoá', enabled: false),
          ThTextField(label: 'Nhận xét', multiline: true, placeholder: 'Viết vài dòng về buổi học…'),
          ThTextField(label: 'Đang nhập', initialValue: 'Có focus'),
        ]);
      },
      setup: (tester) async {
        await tester.tap(find.byType(EditableText).last);
        await tester.pump(const Duration(seconds: 1));
      },
    );
  });

  group('ThSelect', () {
    const options = [
      ThSelectOption(value: 'toan', label: 'Toán'),
      ThSelectOption(value: 'van', label: 'Ngữ văn'),
      ThSelectOption(value: 'anh', label: 'Tiếng Anh', enabled: false),
    ];

    testWidgets('opens a menu, picks, closes and returns focus', (tester) async {
      String? picked;
      await tester.pumpWidget(
        harness(
          Padding(
            padding: const EdgeInsets.all(16),
            child: StatefulBuilder(
              builder: (context, set) => ThSelect<String>(
                label: 'Môn học',
                options: options,
                value: picked,
                placeholder: 'Chọn môn',
                onChanged: (v) => set(() => picked = v),
              ),
            ),
          ),
        ),
      );
      expect(find.text('Chọn môn'), findsOneWidget);
      await tester.tap(find.text('Chọn môn'));
      await tester.pumpAndSettle();
      expect(find.text('Ngữ văn'), findsOneWidget);
      await tester.tap(find.text('Ngữ văn'));
      await tester.pumpAndSettle();
      expect(picked, 'van');
      expect(find.text('Toán'), findsNothing, reason: 'menu closed');
    });

    testWidgets('disabled options cannot be picked; Esc closes', (tester) async {
      String? picked;
      await tester.pumpWidget(
        harness(ThSelect<String>(label: 'Môn học', options: options, value: null, onChanged: (v) => picked = v)),
      );
      await tester.tap(find.byIcon(ThIcons.chevronDown));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Tiếng Anh'), warnIfMissed: false);
      await tester.pumpAndSettle();
      expect(picked, isNull);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Toán'), findsNothing);
    });

    testWidgets('null onChanged is disabled', (tester) async {
      await tester.pumpWidget(
        harness(const ThSelect<String>(label: 'Môn', options: options, value: 'toan', onChanged: null)),
      );
      await tester.tap(find.text('Toán'), warnIfMissed: false);
      await tester.pumpAndSettle();
      expect(find.text('Ngữ văn'), findsNothing);
    });

    goldenTest(
      'select',
      () {
        return Samples(gap: 16, [
          ThSelect<String>(label: 'Môn học', options: options, value: null, placeholder: 'Chọn môn', onChanged: (_) {}),
          ThSelect<String>(label: 'Lớp', options: options, value: 'toan', hint: 'Có thể đổi sau', onChanged: (_) {}),
          ThSelect<String>(
            label: 'Bắt buộc',
            options: options,
            value: null,
            placeholder: 'Chọn một',
            error: 'Hãy chọn một môn',
            onChanged: (_) {},
          ),
          const ThSelect<String>(label: 'Đã khoá', options: options, value: 'van', onChanged: null),
          ThSelect<String>(label: 'Đang mở', options: options, value: 'van', onChanged: (_) {}),
        ]);
      },
      wholeScreen: true,
      height: 680,
      setup: (tester) async {
        await tester.tap(find.text('Ngữ văn').last);
        await tester.pump(const Duration(seconds: 1));
      },
    );
  });

  group('ThCheckbox', () {
    testWidgets('the whole row toggles; indeterminate checks', (tester) async {
      final handle = tester.ensureSemantics();
      final changes = <bool>[];
      await tester.pumpWidget(
        harness(
          Column(
            children: [
              ThCheckbox(label: 'Nhắc tôi', description: 'Mỗi tối', value: false, onChanged: changes.add),
              ThCheckbox(label: 'Tất cả', value: false, indeterminate: true, onChanged: changes.add),
              const ThCheckbox(label: 'Khoá', value: true, onChanged: null),
            ],
          ),
        ),
      );
      await tester.tap(find.text('Mỗi tối'));
      await tester.tap(find.text('Tất cả'));
      await tester.tap(find.text('Khoá'), warnIfMissed: false);
      expect(changes, [true, true]);
      final data = tester.getSemantics(find.byType(ThCheckbox).at(1)).getSemanticsData();
      expect(data.flagsCollection.isChecked, CheckedState.mixed);
      expect(tester.getSize(find.byType(ThCheckbox).first).height, greaterThanOrEqualTo(ThSize.hit));
      handle.dispose();
    });

    goldenTest('checkbox', () {
      void on(bool _) {}
      return Samples(gap: 0, [
        ThCheckbox(label: 'Chưa chọn', value: false, onChanged: on),
        ThCheckbox(label: 'Đã chọn', description: 'Kèm một dòng mô tả ngắn', value: true, onChanged: on),
        ThCheckbox(label: 'Chọn một phần', value: false, indeterminate: true, onChanged: on),
        const ThCheckbox(label: 'Khoá, chưa chọn', value: false, onChanged: null),
        const ThCheckbox(label: 'Khoá, đã chọn', value: true, onChanged: null),
        ThCheckbox(label: 'Đang focus', value: true, onChanged: on),
      ]);
    }, setup: focusLast<ThCheckbox>);
  });

  group('ThSwitch', () {
    testWidgets('toggles from the row, reads as toggled', (tester) async {
      final handle = tester.ensureSemantics();
      bool? next;
      await tester.pumpWidget(harness(ThSwitch(label: 'Âm thanh', value: true, onChanged: (v) => next = v)));
      await tester.tap(find.text('Âm thanh'));
      expect(next, isFalse);
      final data = tester.getSemantics(find.byType(ThSwitch)).getSemanticsData();
      expect(data.flagsCollection.isToggled, Tristate.isTrue);
      handle.dispose();
    });

    goldenTest('switch', () {
      void on(bool _) {}
      return Samples(gap: 0, [
        ThSwitch(label: 'Thông báo', value: true, onChanged: on),
        ThSwitch(label: 'Tự phát âm', description: 'Đọc to từ mới khi mở thẻ', value: false, onChanged: on),
        const ThSwitch(label: 'Khoá, đang bật', value: true, onChanged: null),
        const ThSwitch(label: 'Khoá, đang tắt', value: false, onChanged: null),
        ThSwitch(label: 'Đang focus', value: false, onChanged: on),
      ]);
    }, setup: focusLast<ThSwitch>);
  });

  group('ThRadioGroup', () {
    const options = [
      ThRadioOption(value: 1, label: 'Cơ bản', description: '3 bài mỗi tuần'),
      ThRadioOption(value: 2, label: 'Chăm chỉ', description: '5 bài mỗi tuần'),
      ThRadioOption(value: 3, label: 'Tạm ngưng', enabled: false),
    ];

    testWidgets('picks one; disabled options ignore taps; group is named', (tester) async {
      final handle = tester.ensureSemantics();
      int? value;
      await tester.pumpWidget(
        harness(ThRadioGroup<int>(label: 'Nhịp học', options: options, value: null, onChanged: (v) => value = v)),
      );
      await tester.tap(find.text('Chăm chỉ'));
      expect(value, 2);
      await tester.tap(find.text('Tạm ngưng'), warnIfMissed: false);
      expect(value, 2);
      expect(find.bySemanticsLabel('Nhịp học'), findsOneWidget);
      final data = tester.getSemantics(find.text('Cơ bản')).getSemanticsData();
      expect(data.flagsCollection.isInMutuallyExclusiveGroup, isTrue);
      handle.dispose();
    });

    testWidgets('error shows under the group and is announced', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          ThRadioGroup<int>(
            label: 'Nhịp học',
            options: options,
            value: null,
            error: 'Hãy chọn một nhịp học',
            onChanged: (_) {},
          ),
        ),
      );
      final data = tester.getSemantics(find.text('Hãy chọn một nhịp học')).getSemanticsData();
      expect(data.flagsCollection.isLiveRegion, isTrue);
      handle.dispose();
    });

    goldenTest('radio_group', () {
      return Samples(gap: 24, [
        ThRadioGroup<int>(label: 'Nhịp học mỗi tuần', options: options, value: 1, onChanged: (_) {}),
        ThRadioGroup<int>(
          label: 'Chọn gói học',
          options: options,
          value: 2,
          layout: ThRadioLayout.cards,
          onChanged: (_) {},
        ),
        ThRadioGroup<int>(
          label: 'Chọn gói học',
          options: options.take(2).toList(),
          value: null,
          layout: ThRadioLayout.cards,
          error: 'Hãy chọn một gói',
          onChanged: (_) {},
        ),
      ]);
    });
  });

  group('ThSegmentedControl', () {
    const options = [
      ThSegmentedOption(value: 'd', label: 'Ngày'),
      ThSegmentedOption(value: 'w', label: 'Tuần'),
      ThSegmentedOption(value: 'm', label: 'Tháng'),
    ];

    testWidgets('switches the value; sm keeps a 44 hit area', (tester) async {
      String? v;
      await tester.pumpWidget(
        harness(
          Center(
            child: ThSegmentedControl<String>(
              options: options,
              value: 'd',
              size: ThSegmentedControlSize.sm,
              onChanged: (x) => v = x,
            ),
          ),
        ),
      );
      await tester.tap(find.text('Tháng'));
      expect(v, 'm');
      expect(tester.getSize(find.byType(ThSegmentedControl<String>)).height, ThSize.hit);
    });

    goldenTest('segmented_control', () {
      return Samples([
        ThSegmentedControl<String>(options: options, value: 'w', onChanged: (_) {}),
        ThSegmentedControl<String>(options: options, value: 'd', size: ThSegmentedControlSize.sm, onChanged: (_) {}),
        ThSegmentedControl<String>(options: options, value: 'm', expand: true, onChanged: (_) {}),
        const ThSegmentedControl<String>(options: options, value: 'd', onChanged: null),
      ]);
    });
  });
}
