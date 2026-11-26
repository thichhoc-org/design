import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/src/foundation/pressable.dart' show FocusRing;
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

/// Data entry I (#31), text inputs: TextField extensions, PasswordField,
/// SearchField, CodeInput, NumberField, Autocomplete, Mentions, and the
/// shared ThTextMatch / ThNumberFormat utils.

/// The accent-insensitive matching table. React's text-match tests use the
/// same rows: (text, query, matches, marked substrings of text).
const matchTable = <(String, String, bool, List<String>)>[
  ('Lê Lợi', 'le loi', true, ['Lê', 'Lợi']),
  ('THCS Lê Lợi', 'lê lợi', true, ['Lê', 'Lợi']),
  ('Nguyễn Lan Anh', 'nguyen', true, ['Nguyễn']),
  ('Đặng Thu Hà', 'dang', true, ['Đặng']),
  ('Đặng Thu Hà', 'DANG HA', true, ['Đặng', 'Hà']),
  ('Nguyễn Lan Anh', 'anh lan', true, ['Lan', 'Anh']),
  ('Nguyễn Lan Anh', 'an', true, ['an', 'An']),
  ('Trường THPT Phan Bội Châu', 'boi chau', true, ['Bội', 'Châu']),
  // NFD: "Lê" written as L, e, U+0302 — the mark is part of the range.
  ('Lê Lợi', 'le loi', true, ['Lê', 'Lợi']),
  ('Lê Lợi', 'Lê', true, ['Lê']),
  ('Crème brûlée', 'creme brulee', true, ['Crème', 'brûlée']),
  ('Lê Lợi', 'le loc', false, []),
  ('Hà Nội', 'ha noi x', false, []),
  ('Toán', '', true, []),
  ('Toán', '   ', true, []),
];

List<String> _marked(String text, String query) => [
  for (final (s, e) in ThTextMatch.ranges(text, query)) text.substring(s, e),
];

void main() {
  group('ThTextMatch', () {
    test('fold strips case, accents and tone marks, đ → d', () {
      expect(ThTextMatch.fold('Nguyễn Đặng Ỷ Lại'), 'nguyen dang y lai');
      expect(ThTextMatch.fold('ĂÂÊÔƠƯ ăâêôơư'), 'aaeoou aaeoou');
      expect(ThTextMatch.fold('Lê'), 'le');
    });

    for (final (text, query, matches, marks) in matchTable) {
      test('"$text" ~ "$query" → $matches $marks', () {
        expect(ThTextMatch.matches(text, query), matches);
        if (query.trim().isEmpty) {
          expect(ThTextMatch.ranges(text, query), isEmpty);
        } else if (matches) {
          expect(_marked(text, query), marks);
        }
      });
    }

    test('overlapping words merge into one range', () {
      expect(ThTextMatch.ranges('Nguyễn', 'nguy uyen'), [(0, 6)]);
    });
  });

  group('ThNumberFormat', () {
    test('formats in vi and en', () {
      const vi = ThLocale.vi, en = ThLocale.en;
      expect(ThNumberFormat.format(1000000), '1.000.000');
      expect(ThNumberFormat.format(1000000, locale: en), '1,000,000');
      expect(ThNumberFormat.format(2.5, decimals: 2), '2,5');
      expect(ThNumberFormat.format(2.5, decimals: 2, locale: en), '2.5');
      expect(ThNumberFormat.format(1234.567, decimals: 2, locale: vi), '1.234,57');
      expect(ThNumberFormat.format(2.5), '3');
      expect(ThNumberFormat.format(-1500), '-1.500');
      expect(ThNumberFormat.format(999), '999');
      expect(ThNumberFormat.format(0), '0');
    });

    test('parses either separator style when unambiguous', () {
      const en = ThLocale.en;
      final rows = <(String, ThLocale, num?)>[
        ('1.000.000', ThLocale.vi, 1000000),
        ('1000000', ThLocale.vi, 1000000),
        ('2,5', ThLocale.vi, 2.5),
        ('2.5', ThLocale.vi, 2.5),
        ('1.234,5', ThLocale.vi, 1234.5),
        ('1,234.5', ThLocale.vi, 1234.5),
        ('1,000,000', en, 1000000),
        ('2.5', en, 2.5),
        ('2,5', en, 2.5),
        ('-1.500', ThLocale.vi, -1500),
        (',5', ThLocale.vi, 0.5),
        ('', ThLocale.vi, null),
        ('abc', ThLocale.vi, null),
        ('1,2,3', ThLocale.vi, null),
      ];
      for (final (text, locale, want) in rows) {
        expect(ThNumberFormat.parse(text, locale: locale), want, reason: '"$text" in ${locale.name}');
      }
    });
  });

  group('ThTextField extensions', () {
    testWidgets('clear button empties, calls back and keeps focus', (tester) async {
      final c = TextEditingController(text: 'Toán 7');
      addTearDown(c.dispose);
      final changes = <String>[];
      var cleared = 0;
      await tester.pumpWidget(
        harness(
          ThTextField(label: 'Tìm', controller: c, clearable: true, onChanged: changes.add, onClear: () => cleared++),
        ),
      );
      expect(find.bySemanticsLabel('Xoá nội dung'), findsOneWidget);
      await tester.tap(find.byIcon(ThIcons.clear));
      await tester.pump();
      expect(c.text, '');
      expect(changes, ['']);
      expect(cleared, 1);
      expect(find.byIcon(ThIcons.clear), findsNothing, reason: 'nothing left to clear');
      expect(tester.widget<EditableText>(find.byType(EditableText)).focusNode.hasFocus, isTrue);
    });

    testWidgets('no clear button when disabled or read-only', (tester) async {
      await tester.pumpWidget(
        harness(
          const Column(
            children: [
              ThTextField(label: 'A', initialValue: 'x', clearable: true, enabled: false),
              ThTextField(label: 'B', initialValue: 'x', clearable: true, readOnly: true),
            ],
          ),
        ),
      );
      expect(find.byIcon(ThIcons.clear), findsNothing);
    });

    testWidgets('counter counts, cuts at maxLength and states the limit', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(harness(const ThTextField(label: 'Tên lớp', counter: true, maxLength: 10)));
      expect(find.text('0/10'), findsOneWidget);
      await tester.enterText(find.byType(EditableText), 'Lớp Toán nâng cao');
      await tester.pump();
      expect(find.text('10/10'), findsOneWidget);
      expect(tester.getSemantics(find.byType(EditableText)).hint, contains('Tối đa 10 ký tự'));
      handle.dispose();
    });

    testWidgets('sizes follow the control heights', (tester) async {
      await tester.pumpWidget(
        harness(
          const Column(
            children: [
              ThTextField(label: 'sm', size: ThFieldSize.sm),
              ThTextField(label: 'md'),
              ThTextField(label: 'lg', size: ThFieldSize.lg),
            ],
          ),
        ),
      );
      final heights = [
        for (final f in tester.widgetList<FocusRing>(find.byType(FocusRing)))
          tester.getSize(find.byWidget(f)).height.roundToDouble(),
      ];
      expect(heights, [ThSize.controlSm, ThSize.controlMd, ThSize.controlLg]);
    });

    testWidgets('hideLabel keeps the name and draws nothing; the label tap focuses', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(
        harness(
          const Column(
            children: [
              ThTextField(label: 'Ẩn', hideLabel: true),
              ThTextField(label: 'Hiện'),
            ],
          ),
        ),
      );
      expect(find.text('Ẩn'), findsNothing);
      expect(tester.getSemantics(find.byType(EditableText).first).label, contains('Ẩn'));
      await tester.tap(find.text('Hiện'));
      await tester.pump();
      expect(tester.widget<EditableText>(find.byType(EditableText).last).focusNode.hasFocus, isTrue);
      handle.dispose();
    });

    testWidgets('multiline caps its growth at maxRows', (tester) async {
      await tester.pumpWidget(
        harness(const ThTextField(label: 'Ghi chú', multiline: true, rows: 2, maxRows: 4, autosize: true)),
      );
      final field = tester.widget<EditableText>(find.byType(EditableText));
      expect(field.minLines, 2);
      expect(field.maxLines, 4);
    });

    testWidgets('addons sit outside the frame, joined', (tester) async {
      await tester.pumpWidget(
        harness(const ThTextField(label: 'Địa chỉ', addonBefore: Text('https://'), addonAfter: Text('.thichhoc.com'))),
      );
      final before = tester.getRect(find.text('https://'));
      final input = tester.getRect(find.byType(EditableText));
      final after = tester.getRect(find.text('.thichhoc.com'));
      expect(before.right, lessThan(input.left));
      expect(after.left, greaterThan(input.right));
    });

    goldenTest('text_field_extended', () {
      return Samples(gap: 16, stretch: true, [
        const ThTextField(label: 'Nhỏ (sm)', size: ThFieldSize.sm, placeholder: 'Cao 36'),
        const ThTextField(label: 'Lớn (lg)', size: ThFieldSize.lg, placeholder: 'Cao 52'),
        const ThTextField(label: 'Nền (filled)', variant: ThFieldVariant.filled, initialValue: 'Lọc theo tên'),
        const ThTextField(
          label: 'Không viền (borderless)',
          variant: ThFieldVariant.borderless,
          initialValue: 'Tiêu đề bài',
        ),
        const ThTextField(label: 'Có nút xoá', clearable: true, initialValue: 'Phân số'),
        const ThTextField(
          label: 'Giới thiệu',
          counter: true,
          maxLength: 60,
          initialValue: 'Lớp Toán 7A',
          hint: 'Hiện trên trang lớp',
        ),
        const ThTextField(
          label: 'Trang lớp',
          addonBefore: Text('https://'),
          addonAfter: Text('.thichhoc.com'),
          initialValue: 'toan7a',
        ),
        ThSpaceGroup(
          compact: true,
          label: 'Tìm',
          children: [
            const Expanded(
              child: ThTextField(label: 'Trong nhóm', addonBefore: Icon(LucideIcons.link), hideLabel: true),
            ),
            ThButton(label: 'Đi', onPressed: () {}),
          ],
        ),
        const ThTextField(
          label: 'Nhận xét',
          multiline: true,
          autosize: true,
          rows: 2,
          maxRows: 4,
          initialValue: 'Hai dòng\nđầu tiên',
        ),
      ]);
    });
  });

  group('ThPasswordField', () {
    test('strength scoring', () {
      expect(ThPasswordStrength.of(''), ThPasswordStrength.weak);
      expect(ThPasswordStrength.of('Ab1!'), ThPasswordStrength.weak);
      expect(ThPasswordStrength.of('matkhau123'), ThPasswordStrength.weak);
      expect(ThPasswordStrength.of('MatKhau123'), ThPasswordStrength.fair);
      expect(ThPasswordStrength.of('MatKhau123!'), ThPasswordStrength.good);
      expect(ThPasswordStrength.of('MậtKhẩu123!@'), ThPasswordStrength.strong);
      expect(ThPasswordStrength.of('correct horse battery staple'), ThPasswordStrength.good);
    });

    testWidgets('the toggle reveals and hides; its name follows', (tester) async {
      final handle = tester.ensureSemantics();
      bool? seen;
      await tester.pumpWidget(
        harness(ThPasswordField(label: 'Mật khẩu', initialValue: 'bimat123', onVisibleChanged: (v) => seen = v)),
      );
      EditableText field() => tester.widget<EditableText>(find.byType(EditableText));
      expect(field().obscureText, isTrue);
      expect(find.bySemanticsLabel('Hiện mật khẩu'), findsOneWidget);
      await tester.tap(find.byIcon(ThIcons.eye));
      await tester.pump();
      expect(field().obscureText, isFalse);
      expect(seen, isTrue);
      expect(find.bySemanticsLabel('Ẩn mật khẩu'), findsOneWidget);
      handle.dispose();
    });

    testWidgets('the meter shows after typing and is announced', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(harness(const ThPasswordField(label: 'Mật khẩu mới', showStrength: true)));
      expect(find.text('Yếu'), findsNothing);
      await tester.enterText(find.byType(EditableText), 'MatKhau123!');
      await tester.pump();
      expect(find.text('Khá'), findsOneWidget);
      final node = tester.getSemantics(find.bySemanticsLabel('Độ mạnh mật khẩu: Khá'));
      expect(node.getSemanticsData().flagsCollection.isLiveRegion, isTrue);
      handle.dispose();
    });

    goldenTest('password_field', () {
      return const Samples(gap: 16, stretch: true, [
        ThPasswordField(label: 'Mật khẩu', initialValue: 'bimat123'),
        ThPasswordField(label: 'Mật khẩu mới', showStrength: true, initialValue: 'abc12345', hint: 'Ít nhất 8 ký tự'),
        ThPasswordField(label: 'Mật khẩu mới', showStrength: true, initialValue: 'MatKhau123'),
        ThPasswordField(label: 'Mật khẩu mới', showStrength: true, initialValue: 'MatKhau123!', visible: true),
        ThPasswordField(label: 'Mật khẩu mới', showStrength: true, initialValue: 'MậtKhẩu123!@#'),
        ThPasswordField(label: 'Nhập lại', initialValue: 'khac', error: 'Hai mật khẩu chưa giống nhau'),
      ]);
    });
  });

  group('ThSearchField', () {
    testWidgets('Enter searches; the label is read, not drawn', (tester) async {
      final handle = tester.ensureSemantics();
      String? searched;
      await tester.pumpWidget(harness(ThSearchField(onSearch: (v) => searched = v)));
      expect(find.text('Tìm kiếm'), findsNothing);
      expect(tester.getSemantics(find.byType(EditableText)).label, contains('Tìm kiếm'));
      await tester.enterText(find.byType(EditableText), 'phân số');
      await tester.testTextInput.receiveAction(TextInputAction.search);
      expect(searched, 'phân số');
      expect(tester.widget<EditableText>(find.byType(EditableText)).textInputAction, TextInputAction.search);
      handle.dispose();
    });

    testWidgets('recent searches show while focused and empty; picking one searches', (tester) async {
      String? searched;
      await tester.pumpWidget(
        harness(ThSearchField(recent: const ['hình học', 'lớp 7A'], onSearch: (v) => searched = v)),
      );
      expect(find.text('Tìm gần đây'), findsNothing);
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      expect(find.text('Tìm gần đây'), findsOneWidget);
      await tester.tap(find.text('lớp 7A'));
      await tester.pump();
      expect(searched, 'lớp 7A');
      expect(find.text('Tìm gần đây'), findsNothing, reason: 'the field is no longer empty');
    });

    goldenTest('search_field', () {
      return const Samples(gap: 16, stretch: true, [
        ThSearchField(placeholder: 'Tìm bài học, lớp…'),
        ThSearchField(initialValue: 'phân số', loading: true),
        ThSearchField(label: 'Tìm học sinh', hideLabel: false, initialValue: 'Lan', size: ThFieldSize.sm),
        ThSearchField(placeholder: 'Gõ để tìm', recent: ['phân số', 'hình học', 'lớp 7A'], autofocus: true),
      ]);
    });
  });

  group('ThCodeInput', () {
    test('normalize keeps digits and cuts to length', () {
      expect(ThCodeInput.normalize('739 204', 6), '739204');
      expect(ThCodeInput.normalize('739-204-9', 6), '739204');
      expect(ThCodeInput.normalize('ab12', 6), '12');
      expect(ThCodeInput.normalize('', 6), '');
    });

    testWidgets('typing fills cells, drops letters, completes once', (tester) async {
      final c = TextEditingController();
      addTearDown(c.dispose);
      final done = <String>[];
      await tester.pumpWidget(harness(ThCodeInput(label: 'Mã xác nhận', controller: c, onCompleted: done.add)));
      await tester.enterText(find.byType(EditableText), '73a9');
      expect(c.text, '739');
      await tester.enterText(find.byType(EditableText), '739 204 9');
      await tester.pump();
      expect(c.text, '739204');
      expect(done, ['739204']);
      for (final d in ['7', '3', '9', '2', '0', '4']) {
        expect(find.text(d), findsOneWidget);
      }
    });

    testWidgets('the field is named by the label and described by the error', (tester) async {
      final handle = tester.ensureSemantics();
      await tester.pumpWidget(harness(const ThCodeInput(label: 'Mã điểm danh', error: 'Mã đã hết hạn')));
      final node = tester.getSemantics(find.byType(EditableText));
      expect(node.label, contains('Mã điểm danh'));
      expect(node.hint, contains('Mã đã hết hạn'));
      handle.dispose();
    });

    goldenTest('code_input', () {
      return Samples(gap: 20, [
        const ThCodeInput(label: 'Mã xác nhận', hint: 'Gửi tới số 0912 345 678'),
        ThCodeInput(
          label: 'Đang nhập',
          controller: TextEditingController(text: '739'),
          autofocus: true,
        ),
        ThCodeInput(
          label: 'Sai mã',
          controller: TextEditingController(text: '739204'),
          error: 'Mã không đúng hoặc đã hết hạn',
        ),
        ThCodeInput(
          label: 'Đã khoá',
          controller: TextEditingController(text: '12'),
          enabled: false,
          length: 4,
        ),
      ]);
    });
  });

  group('ThNumberField', () {
    Widget controlled({num? initial, num? min, num? max, num step = 1, bool currency = false, List<num?>? seen}) {
      var value = initial;
      return StatefulBuilder(
        builder: (context, set) => ThNumberField(
          label: 'Số lượng',
          value: value,
          min: min,
          max: max,
          step: step,
          currency: currency,
          onChanged: (v) {
            seen?.add(v);
            set(() => value = v);
          },
        ),
      );
    }

    testWidgets('steppers step and stop at the bounds', (tester) async {
      final seen = <num?>[];
      await tester.pumpWidget(harness(controlled(initial: 9, max: 10, seen: seen)));
      await tester.tap(find.bySemanticsLabel('Tăng'));
      await tester.pump();
      expect(seen, [10]);
      expect(find.text('10'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Tăng'), warnIfMissed: false);
      await tester.pump();
      expect(seen, [10], reason: 'max reached: + is disabled');
      await tester.tap(find.bySemanticsLabel('Giảm'));
      await tester.pump();
      expect(seen, [10, 9]);
    });

    testWidgets('formats Vietnamese grouping; typed values clamp on blur', (tester) async {
      final seen = <num?>[];
      await tester.pumpWidget(harness(controlled(initial: 1500000, max: 2000000, currency: true, seen: seen)));
      expect(find.text('1.500.000'), findsOneWidget);
      expect(find.text('đ'), findsOneWidget);
      await tester.enterText(find.byType(EditableText), '2500000');
      await tester.pump();
      expect(seen.last, 2500000);
      FocusManager.instance.primaryFocus?.unfocus();
      await tester.pump();
      expect(seen.last, 2000000);
      expect(find.text('2.000.000'), findsOneWidget);
    });

    testWidgets('arrow keys step; semantics offer increase and decrease', (tester) async {
      final handle = tester.ensureSemantics();
      final seen = <num?>[];
      await tester.pumpWidget(harness(controlled(initial: 5, step: 5, seen: seen)));
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.pageDown);
      await tester.pump();
      expect(seen, [10, -40]);
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.increasedValue, '-35');
      expect(data.decreasedValue, '-45');
      handle.dispose();
    });

    goldenTest('number_field', () {
      void on(num? _) {}
      return Samples(gap: 16, stretch: true, [
        ThNumberField(label: 'Học phí', value: 1500000, currency: true, step: 50000, onChanged: on, hint: 'Mỗi tháng'),
        ThNumberField(label: 'Điểm trung bình', value: 8.25, decimals: 2, min: 0, max: 10, step: 0.25, onChanged: on),
        ThNumberField(label: 'Số buổi', value: 0, min: 0, onChanged: on, size: ThFieldSize.sm),
        ThNumberField(label: 'Không bước', value: 42, stepper: false, onChanged: on),
        ThNumberField(label: 'Sĩ số', value: 60, max: 45, onChanged: on, error: 'Tối đa 45 học sinh'),
        const ThNumberField(label: 'Đã khoá', value: 12, onChanged: null, enabled: false),
      ]);
    });
  });

  group('ThAutocomplete', () {
    const schools = [
      ThAutocompleteOption(value: 'll-thcs', label: 'THCS Lê Lợi', description: 'Quận 3'),
      ThAutocompleteOption(value: 'll-thpt', label: 'THPT Lê Lợi', description: 'Hà Đông'),
      ThAutocompleteOption(value: 'nd', label: 'THCS Nguyễn Du'),
    ];

    testWidgets('accent-insensitive suggestions; a tap picks', (tester) async {
      ThAutocompleteOption<String>? picked;
      final c = TextEditingController();
      addTearDown(c.dispose);
      await tester.pumpWidget(
        harness(
          Padding(
            padding: const EdgeInsets.all(16),
            child: ThAutocomplete<String>(
              label: 'Trường',
              options: schools,
              controller: c,
              onSelected: (o) => picked = o,
            ),
          ),
        ),
      );
      await tester.enterText(find.byType(EditableText), 'le loi');
      await tester.pumpAndSettle();
      expect(find.text('Quận 3'), findsOneWidget);
      expect(find.text('THCS Nguyễn Du'), findsNothing);
      await tester.tap(find.text('Hà Đông'));
      await tester.pumpAndSettle();
      expect(picked?.value, 'll-thpt');
      expect(c.text, 'THPT Lê Lợi');
      expect(find.text('Quận 3'), findsNothing, reason: 'closed');
    });

    testWidgets('keyboard: ↓ highlights, Enter picks, Esc closes', (tester) async {
      ThAutocompleteOption<String>? picked;
      await tester.pumpWidget(
        harness(ThAutocomplete<String>(label: 'Trường', options: schools, onSelected: (o) => picked = o)),
      );
      await tester.enterText(find.byType(EditableText), 'thcs');
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(picked?.label, 'THCS Nguyễn Du');
      await tester.enterText(find.byType(EditableText), 'thpt');
      await tester.pumpAndSettle();
      expect(find.text('Hà Đông'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Hà Đông'), findsNothing);
    });

    testWidgets('no match shows the empty text; loading says so', (tester) async {
      await tester.pumpWidget(harness(const ThAutocomplete<String>(label: 'Trường', options: schools)));
      await tester.enterText(find.byType(EditableText), 'xyz');
      await tester.pumpAndSettle();
      expect(find.text('Không có kết quả'), findsOneWidget);
      await tester.pumpWidget(harness(const ThAutocomplete<String>(label: 'Trường', options: [], loading: true)));
      // The spinner turns forever: pump, do not settle.
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.text('Đang tải'), findsWidgets);
    });

    goldenTest(
      'autocomplete',
      () => const Samples(gap: 16, stretch: true, [
        ThAutocomplete<String>(label: 'Đang tải', options: [], initialValue: 'Nguyễn', loading: true),
        ThAutocomplete<String>(
          label: 'Trường học',
          options: schools,
          placeholder: 'Gõ tên trường',
          hint: 'Không cần gõ dấu',
        ),
      ]),
      wholeScreen: true,
      height: 520,
      setup: (tester) async {
        await tester.enterText(find.byType(EditableText).last, 'le loi');
        await tester.pump(const Duration(seconds: 1));
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      },
    );
  });

  group('ThMentions', () {
    const people = [
      ThMentionOption(value: 'lan.anh', label: 'Lan Anh', description: 'Lớp 7A'),
      ThMentionOption(value: 'lan.huong', label: 'Lan Hương'),
      ThMentionOption(value: 'minh', label: 'Đức Minh'),
    ];
    const topics = [
      ThMentionOption(value: 'phan-so', label: 'Phân số'),
      ThMentionOption(value: 'hinh-hoc', label: 'Hình học'),
    ];

    Future<void> type(WidgetTester tester, String text) async {
      tester.testTextInput.updateEditingValue(
        TextEditingValue(
          text: text,
          selection: TextSelection.collapsed(offset: text.length),
        ),
      );
      await tester.pumpAndSettle();
    }

    testWidgets('@ suggests people; picking inserts the mention', (tester) async {
      final c = TextEditingController();
      addTearDown(c.dispose);
      final searches = <String>[];
      String? mentioned;
      await tester.pumpWidget(
        harness(
          Padding(
            padding: const EdgeInsets.all(16),
            child: ThMentions(
              label: 'Bình luận',
              controller: c,
              sources: const {'@': people, '#': topics},
              onSearch: (t, q) => searches.add('$t$q'),
              onMention: (t, o) => mentioned = '$t${o.value}',
            ),
          ),
        ),
      );
      await tester.tap(find.byType(EditableText));
      await type(tester, 'Cảm ơn @lan');
      expect(find.text('Lớp 7A'), findsOneWidget);
      expect(find.text('Đức Minh'), findsNothing);
      expect(searches.last, '@lan');
      await tester.tap(find.text('Lớp 7A'));
      await tester.pumpAndSettle();
      expect(c.text, 'Cảm ơn @lan.anh ');
      expect(mentioned, '@lan.anh');
      expect(find.text('Lớp 7A'), findsNothing);
    });

    testWidgets('# with keyboard; an e-mail never opens it; Esc keeps the text', (tester) async {
      final c = TextEditingController();
      addTearDown(c.dispose);
      await tester.pumpWidget(
        harness(ThMentions(label: 'Ghi chú', controller: c, sources: const {'@': people, '#': topics})),
      );
      await tester.tap(find.byType(EditableText));
      await type(tester, 'lan@thichhoc.com');
      expect(find.text('Lan Anh'), findsNothing);
      await type(tester, 'Ôn #hinh');
      expect(find.text('Hình học'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pumpAndSettle();
      expect(c.text, 'Ôn #hinh-hoc ');
      await type(tester, 'Ôn #hinh-hoc @');
      expect(find.text('Lan Anh'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Lan Anh'), findsNothing);
      expect(c.text, 'Ôn #hinh-hoc @');
    });

    goldenTest(
      'mentions',
      () => const Samples(gap: 16, stretch: true, [
        ThMentions(
          label: 'Bình luận',
          sources: {'@': people, '#': topics},
          placeholder: 'Gõ @ để nhắc tên, # để gắn chủ đề',
        ),
      ]),
      wholeScreen: true,
      height: 420,
      setup: (tester) async {
        await tester.tap(find.byType(EditableText));
        tester.testTextInput.updateEditingValue(
          const TextEditingValue(text: 'Cảm ơn @lan', selection: TextSelection.collapsed(offset: 11)),
        );
        await tester.pump(const Duration(seconds: 1));
      },
    );
  });
}
