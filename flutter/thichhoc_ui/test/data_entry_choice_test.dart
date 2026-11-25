import 'dart:ui' show SemanticsAction;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_ui/src/foundation/pressable.dart' show FocusRing;
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// Data entry I (#31): CheckboxGroup, RadioGroup buttons, Rating, Slider,
/// ColorPicker.
void main() {
  group('ThCheckboxGroup', () {
    const options = [
      ThCheckboxOption(value: 'toan', label: 'Toán'),
      ThCheckboxOption(value: 'van', label: 'Ngữ văn'),
      ThCheckboxOption(value: 'anh', label: 'Tiếng Anh'),
      ThCheckboxOption(value: 'su', label: 'Lịch sử', enabled: false),
    ];

    Widget group(List<String> value, ValueChanged<List<String>> onChanged) => ThCheckboxGroup<String>(
      label: 'Môn học',
      options: options,
      value: value,
      selectAll: true,
      onChanged: onChanged,
    );

    testWidgets('ticks an option and reports values in option order', (tester) async {
      List<String>? seen;
      await tester.pumpWidget(harness(group(['anh'], (v) => seen = v)));
      await tester.tap(find.text('Toán'));
      expect(seen, ['toan', 'anh']);
    });

    testWidgets('select all ticks every enabled option, then unticks them', (tester) async {
      var value = <String>['van'];
      await tester.pumpWidget(
        harness(StatefulBuilder(builder: (context, set) => group(value, (v) => set(() => value = v)))),
      );
      final parent = tester.widget<ThCheckbox>(find.widgetWithText(ThCheckbox, 'Chọn tất cả'));
      expect(parent.indeterminate, isTrue);
      await tester.tap(find.text('Chọn tất cả'));
      await tester.pump();
      expect(value, ['toan', 'van', 'anh'], reason: 'the disabled option is left alone');
      expect(tester.widget<ThCheckbox>(find.widgetWithText(ThCheckbox, 'Chọn tất cả')).value, isTrue);
      await tester.tap(find.text('Chọn tất cả'));
      await tester.pump();
      expect(value, isEmpty);
    });

    testWidgets('the group is named by its label; the error is a live region', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          ThCheckboxGroup<String>(
            label: 'Môn học',
            options: options,
            value: const [],
            onChanged: (_) {},
            error: 'Chọn ít nhất một môn',
          ),
        ),
      );
      expect(find.bySemanticsLabel('Môn học'), findsOneWidget);
      expect(
        tester.getSemantics(find.text('Chọn ít nhất một môn')).getSemanticsData().flagsCollection.isLiveRegion,
        isTrue,
      );
      handle.dispose();
    });

    goldenTest(
      'checkbox_group',
      () => Samples(gap: 24, stretch: true, [
        group(['toan'], (_) {}),
        ThCheckboxGroup<String>(
          label: 'Ngày học',
          orientation: Axis.horizontal,
          options: const [
            ThCheckboxOption(value: 't2', label: 'T2'),
            ThCheckboxOption(value: 't4', label: 'T4'),
            ThCheckboxOption(value: 't6', label: 'T6'),
          ],
          value: const ['t4'],
          onChanged: (_) {},
          error: 'Chọn ít nhất hai buổi',
        ),
      ]),
    );
  });

  group('ThRadioGroup buttons', () {
    const options = [
      ThRadioOption(value: 'ngay', label: 'Ngày'),
      ThRadioOption(value: 'tuan', label: 'Tuần'),
      ThRadioOption(value: 'thang', label: 'Tháng'),
      ThRadioOption(value: 'nam', label: 'Năm', enabled: false),
    ];

    testWidgets('picks with a tap; disabled options cannot be picked', (tester) async {
      String? picked;
      await tester.pumpWidget(
        harness(
          ThRadioGroup<String>(
            label: 'Xem theo',
            layout: ThRadioLayout.buttons,
            options: options,
            value: 'ngay',
            onChanged: (v) => picked = v,
          ),
        ),
      );
      await tester.tap(find.text('Tuần').first);
      expect(picked, 'tuan');
      picked = null;
      await tester.tap(find.text('Năm').first);
      expect(picked, isNull);
    });

    testWidgets('each button is a radio; the inert overlay adds no nodes', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          ThRadioGroup<String>(
            label: 'Xem theo',
            layout: ThRadioLayout.buttons,
            options: options,
            value: 'tuan',
            onChanged: (_) {},
          ),
        ),
      );
      expect(find.bySemanticsLabel('Tuần'), findsOneWidget);
      final data = tester.getSemantics(find.bySemanticsLabel('Tuần')).getSemanticsData();
      expect(data.flagsCollection.isInMutuallyExclusiveGroup, isTrue);
      handle.dispose();
    });

    testWidgets('sm draws 36 inside a 44 hit area', (tester) async {
      await tester.pumpWidget(
        harness(
          Align(
            alignment: Alignment.topLeft,
            child: ThRadioGroup<String>(
              label: 'Xem theo',
              layout: ThRadioLayout.buttons,
              size: ThRadioSize.sm,
              options: options,
              value: 'ngay',
              onChanged: (_) {},
            ),
          ),
        ),
      );
      final button = find.ancestor(of: find.text('Ngày').first, matching: find.byType(AnimatedContainer)).first;
      expect(tester.getSize(button).height, ThSize.controlSm);
    });

    goldenTest('radio_buttons', () {
      return Samples(gap: 20, [
        ThRadioGroup<String>(
          label: 'Xem theo',
          layout: ThRadioLayout.buttons,
          options: options,
          value: 'tuan',
          onChanged: (_) {},
        ),
        ThRadioGroup<String>(
          label: 'Cỡ nhỏ, có lỗi',
          layout: ThRadioLayout.buttons,
          size: ThRadioSize.sm,
          options: options.take(3).toList(),
          value: null,
          onChanged: (_) {},
          error: 'Chọn một mốc thời gian',
        ),
        ThRadioGroup<String>(
          label: 'Tắt',
          layout: ThRadioLayout.buttons,
          options: options.take(3).toList(),
          value: 'thang',
          onChanged: null,
        ),
      ]);
    });
  });

  group('ThRating', () {
    testWidgets('a tap picks the star; tapping the current value clears it', (tester) async {
      var value = 0.0;
      await tester.pumpWidget(
        harness(
          Align(
            alignment: Alignment.topLeft,
            child: StatefulBuilder(
              builder: (context, set) =>
                  ThRating(label: 'Đánh giá', value: value, onChanged: (v) => set(() => value = v)),
            ),
          ),
        ),
      );
      // Stars are 32 wide at md: the centre of the third.
      final row = tester.getRect(find.descendant(of: find.byType(ThRating), matching: find.byType(FocusRing)));
      final third = Offset(row.left + 32 * 2.5, row.center.dy);
      await tester.tapAt(third);
      await tester.pump();
      expect(value, 3);
      await tester.tapAt(third);
      await tester.pump();
      expect(value, 0);
    });

    testWidgets('arrow keys step by halves with allowHalf; Home and End go to the bounds', (tester) async {
      var value = 2.0;
      final focus = FocusNode();
      addTearDown(focus.dispose);
      await tester.pumpWidget(
        harness(
          StatefulBuilder(
            builder: (context, set) => ThRating(
              label: 'Đánh giá',
              value: value,
              allowHalf: true,
              focusNode: focus,
              onChanged: (v) => set(() => value = v),
            ),
          ),
        ),
      );
      focus.requestFocus();
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pump();
      expect(value, 2.5);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(value, 1.5);
      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.pump();
      expect(value, 5);
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.pump();
      expect(value, 0);
    });

    testWidgets('is an adjustable node with the value in words; read-only is an image', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          Column(
            children: [
              ThRating(
                label: 'Đánh giá',
                value: 4,
                labels: const ['Tệ', 'Tạm', 'Được', 'Tốt', 'Tuyệt'],
                onChanged: (_) {},
              ),
              const ThRating(label: 'Trung bình', value: 3.5, onChanged: null, readOnly: true),
            ],
          ),
        ),
      );
      final input = tester.getSemantics(find.bySemanticsLabel('Đánh giá')).getSemanticsData();
      expect(input.flagsCollection.isSlider, isTrue);
      expect(input.value, '4 trên 5 sao, Tốt');
      expect(input.hasAction(SemanticsAction.increase), isTrue);
      expect(find.bySemanticsLabel('Trung bình, 3,5 trên 5 sao'), findsOneWidget);
      expect(find.text('Tốt'), findsOneWidget);
      handle.dispose();
    });

    goldenTest('rating', () {
      void noop(double _) {}
      return Samples(gap: 16, [
        ThRating(label: 'Nhỏ', value: 2, size: ThFieldSize.sm, onChanged: noop),
        ThRating(
          label: 'Đánh giá bài học',
          value: 4,
          labels: const ['Tệ', 'Tạm', 'Được', 'Tốt', 'Tuyệt'],
          onChanged: noop,
        ),
        const ThRating(label: 'Trung bình khoá học', value: 3.5, size: ThFieldSize.lg, readOnly: true, onChanged: null),
        const ThRating(label: 'Tắt', value: 1, onChanged: null),
        ThRating(label: 'Có lỗi', value: 0, onChanged: noop, error: 'Hãy chấm ít nhất một sao'),
      ]);
    });
  });

  group('ThSlider', () {
    testWidgets('a tap on the track jumps there, snapped to the step', (tester) async {
      var value = 0.0;
      double? ended;
      await tester.pumpWidget(
        harness(
          Padding(
            padding: const EdgeInsets.all(16),
            child: StatefulBuilder(
              builder: (context, set) => ThSlider(
                label: 'Âm lượng',
                value: value,
                step: 10,
                onChanged: (v) => set(() => value = v),
                onChangeEnd: (v) => ended = v,
              ),
            ),
          ),
        ),
      );
      final track = tester.getRect(find.descendant(of: find.byType(ThSlider), matching: find.byType(GestureDetector)));
      await tester.tapAt(Offset(track.left + track.width * .52, track.center.dy));
      await tester.pump();
      expect(value, 50);
      expect(ended, 50);
    });

    testWidgets('keys step, page and jump; the range thumbs cannot cross', (tester) async {
      var values = (20.0, 30.0);
      await tester.pumpWidget(
        harness(
          Padding(
            padding: const EdgeInsets.all(16),
            child: StatefulBuilder(
              builder: (context, set) =>
                  ThSlider.range(label: 'Học phí', values: values, step: 5, onChanged: (v) => set(() => values = v)),
            ),
          ),
        ),
      );
      // Focus the first thumb.
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pump();
      expect(values, (25.0, 30.0));
      await tester.sendKeyEvent(LogicalKeyboardKey.pageUp);
      await tester.pump();
      expect(values, (30.0, 30.0), reason: 'stopped at the other thumb');
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.pump();
      expect(values, (0.0, 30.0));
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.pump();
      expect(values, (0.0, 100.0));
    });

    testWidgets('each thumb is an adjustable node named after its end', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(ThSlider.range(label: 'Giá', values: (10, 60), onChanged: (_) {}, format: (v) => '${v.round()} k')),
      );
      final start = tester.getSemantics(find.bySemanticsLabel('Giá từ')).getSemanticsData();
      expect(start.flagsCollection.isSlider, isTrue);
      expect(start.value, '10 k');
      expect(start.increasedValue, '11 k');
      expect(find.bySemanticsLabel('Giá đến'), findsOneWidget);
      handle.dispose();
    });

    testWidgets('disabled ignores taps', (tester) async {
      await tester.pumpWidget(harness(const ThSlider(label: 'Tắt', value: 40, onChanged: null)));
      await tester.tap(find.byType(ThSlider));
      await tester.pump();
      expect(find.text('40'), findsOneWidget);
    });

    goldenTest('slider', () {
      void noop(double _) {}
      return Samples(gap: 20, stretch: true, [
        ThSlider(label: 'Âm lượng', value: 42, onChanged: noop),
        ThSlider(
          label: 'Độ khó',
          value: 50,
          step: 25,
          showValue: ThSliderValue.always,
          marks: const [
            ThSliderMark(0, label: 'Dễ'),
            ThSliderMark(25),
            ThSliderMark(50, label: 'Vừa'),
            ThSliderMark(75),
            ThSliderMark(100, label: 'Khó'),
          ],
          onChanged: noop,
        ),
        ThSlider.range(
          label: 'Học phí (nghìn đồng)',
          values: (200, 600),
          max: 1000,
          step: 50,
          showValue: ThSliderValue.always,
          onChanged: (_) {},
        ),
        const ThSlider(label: 'Tắt', value: 30, onChanged: null, hint: 'Chỉ giáo viên đổi được'),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
              width: 160,
              child: ThSlider(
                label: 'Dọc',
                value: 70,
                axis: Axis.vertical,
                marks: const [
                  ThSliderMark(0, label: '0'),
                  ThSliderMark(100, label: '100'),
                ],
                onChanged: noop,
              ),
            ),
          ],
        ),
      ]);
    });
  });

  group('ThColorPicker', () {
    test('hex round trip', () {
      expect(ThColorPicker.fromHex('#2C6B66'), const Color(0xFF2C6B66));
      expect(ThColorPicker.fromHex('abc'), const Color(0xFFAABBCC));
      expect(ThColorPicker.fromHex('#12345'), isNull);
      expect(ThColorPicker.fromHex('xyz'), isNull);
      expect(ThColorPicker.toHex(const Color(0xFF2C6B66)), '#2c6b66');
    });

    test('the palette comes from the tokens', () {
      expect(ThColorPicker.palette.first.color, ThColors.light.accent);
      expect(ThColorPicker.palette.map((p) => p.color), contains(ThBrand.gold));
    });

    testWidgets('a swatch picks its colour; arrows move and pick', (tester) async {
      Color? value;
      await tester.pumpWidget(
        harness(
          StatefulBuilder(
            builder: (context, set) =>
                ThColorPicker(label: 'Màu của lớp', value: value, onChanged: (c) => set(() => value = c)),
          ),
        ),
      );
      final handle = tester.ensureSemantics();
      await tester.tap(find.bySemanticsLabel('Xanh lá'));
      await tester.pump();
      expect(value, ThColors.light.leaf);
      // The tapped swatch has focus: → picks the next one.
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pump();
      expect(value, ThColors.light.success);
      handle.dispose();
    });

    testWidgets('a valid hex commits; an invalid one shows the error on leaving', (tester) async {
      Color? value;
      await tester.pumpWidget(
        harness(
          Column(
            children: [
              StatefulBuilder(
                builder: (context, set) =>
                    ThColorPicker(label: 'Màu', value: value, onChanged: (c) => set(() => value = c)),
              ),
              const ThTextField(label: 'Khác'),
            ],
          ),
        ),
      );
      await tester.enterText(find.byType(EditableText).first, '#abc');
      await tester.pump();
      expect(value, const Color(0xFFAABBCC));
      await tester.enterText(find.byType(EditableText).first, '#ab');
      await tester.pump();
      expect(find.text('Mã màu chưa đúng'), findsNothing, reason: 'not while typing');
      await tester.tap(find.byType(EditableText).last);
      await tester.pump();
      expect(find.text('Mã màu chưa đúng'), findsOneWidget);
      expect(value, const Color(0xFFAABBCC), reason: 'keeps the last valid colour');
    });

    goldenTest('color_picker', () {
      return Samples(gap: 20, stretch: true, [
        ThColorPicker(label: 'Màu của lớp', value: ThColors.light.leaf, onChanged: (_) {}),
        ThColorPicker(
          label: 'Màu thẻ',
          value: ThColors.light.pollen,
          allowCustom: false,
          onChanged: null,
          hint: 'Chỉ chủ lớp đổi được',
        ),
      ]);
    });
  });
}
