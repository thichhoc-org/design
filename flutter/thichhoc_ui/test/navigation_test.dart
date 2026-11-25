import 'dart:ui' show CheckedState;

import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:thichhoc_ui/src/widgets/navigation/menu_host.dart' show MenuItemTile;
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'support/golden.dart';

void _noop() {}

Future<void> _pumpAt(WidgetTester tester, double width, Widget child, {double height = 800}) async {
  tester.view
    ..physicalSize = Size(width, height)
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(harness(Align(alignment: Alignment.topLeft, child: child)));
}

bool? _selected(WidgetTester tester, String label) =>
    tester.getSemantics(find.bySemanticsLabel(label)).flagsCollection.isSelected.toBoolOrNull();

void main() {
  test('thFormat fills placeholders and keeps unknown ones', () {
    expect(thFormat(ThStrings.vi.page, {'page': 3}), 'Trang 3');
    expect(thFormat(ThStrings.en.range, {'from': 21, 'to': 40, 'total': 230}), '21–40 of 230');
    expect(thFormat('{a} {b}', {'a': 1}), '1 {b}');
  });

  group('ThNavMenu', () {
    final items = [
      const ThNavMenuItem(label: 'Trang chủ', icon: LucideIcons.house, onPressed: _noop),
      const ThNavMenuItem(
        label: 'Lớp học',
        icon: LucideIcons.users,
        children: [
          ThNavMenuItem(label: 'Lớp 9A', onPressed: _noop, current: true),
          ThNavMenuItem(label: 'Lớp 9B', onPressed: _noop, badge: 3),
        ],
      ),
      const ThNavMenuItem(label: 'Thông báo', icon: LucideIcons.bell, onPressed: _noop, badge: 120),
      const ThNavMenuItem(label: 'Bài giảng', icon: LucideIcons.bookOpen, onPressed: _noop, dot: true),
      const ThNavMenuItem(label: 'Lưu trữ', icon: LucideIcons.archive),
    ];

    testWidgets('a parent toggles its sub-menu; it starts open around the current child', (tester) async {
      final handle = tester.ensureSemantics();
      await _pumpAt(
        tester,
        320,
        SizedBox(
          width: 280,
          child: ThNavMenu(items: items, label: 'Menu'),
        ),
      );
      expect(find.text('Lớp 9A'), findsOneWidget);
      expect(_selected(tester, 'Lớp 9A'), isTrue);
      expect(find.text('99+'), findsOneWidget);
      expect(find.bySemanticsLabel('Thông báo, 99+ mới'), findsOneWidget);
      expect(find.bySemanticsLabel('Bài giảng, Có mục mới'), findsOneWidget);
      final parent = tester.getSemantics(find.bySemanticsLabel('Lớp học'));
      expect(parent.flagsCollection.isExpanded.toBoolOrNull(), isTrue);
      await tester.tap(find.text('Lớp học'));
      await tester.pumpAndSettle();
      expect(find.text('Lớp 9A'), findsNothing);
      expect(_selected(tester, 'Lớp học'), isTrue, reason: 'a closed parent holding the current page is current');
      expect(tester.getSemantics(find.bySemanticsLabel('Lưu trữ')).flagsCollection.isEnabled.toBoolOrNull(), isFalse);
      handle.dispose();
    });

    testWidgets('collapsed: icons only, names kept; a parent opens a flyout', (tester) async {
      final handle = tester.ensureSemantics();
      final picked = <String>[];
      await _pumpAt(
        tester,
        320,
        ThNavMenu(
          collapsed: true,
          items: [
            ThNavMenuItem(label: 'Trang chủ', icon: LucideIcons.house, onPressed: () => picked.add('home')),
            ThNavMenuItem(
              label: 'Lớp học',
              icon: LucideIcons.users,
              children: [ThNavMenuItem(label: 'Lớp 9B', onPressed: () => picked.add('9B'))],
            ),
          ],
        ),
      );
      expect(find.text('Trang chủ'), findsNothing);
      expect(find.bySemanticsLabel('Trang chủ'), findsOneWidget);
      expect(tester.getSize(find.bySemanticsLabel('Trang chủ')).width, ThSize.hit);
      await tester.tap(find.byIcon(LucideIcons.users));
      await tester.pumpAndSettle();
      expect(find.text('Lớp 9B'), findsOneWidget);
      await tester.tap(find.text('Lớp 9B'));
      await tester.pumpAndSettle();
      expect(picked, ['9B']);
      expect(find.text('Lớp 9B'), findsNothing);
      handle.dispose();
    });

    testWidgets('horizontal: a row; a parent opens its children below', (tester) async {
      await _pumpAt(
        tester,
        640,
        const ThNavMenu(
          axis: Axis.horizontal,
          items: [
            ThNavMenuItem(label: 'Trang chủ', onPressed: _noop, current: true),
            ThNavMenuItem(
              label: 'Khoá học',
              children: [ThNavMenuItem(label: 'Toán', onPressed: _noop)],
            ),
          ],
        ),
      );
      final home = tester.getTopLeft(find.text('Trang chủ'));
      final courses = tester.getTopLeft(find.text('Khoá học'));
      expect(courses.dy, home.dy);
      await tester.tap(find.text('Khoá học'));
      await tester.pumpAndSettle();
      expect(tester.getTopLeft(find.text('Toán')).dy, greaterThan(courses.dy));
    });

    goldenTest('nav_menu', width: 600, height: 560, wholeScreen: true, () {
      return Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 16,
        children: [
          SizedBox(width: 240, child: ThNavMenu(items: items)),
          ThNavMenu(items: items, collapsed: true),
          const Expanded(
            child: ThNavMenu(
              axis: Axis.horizontal,
              items: [
                ThNavMenuItem(label: 'Trang chủ', onPressed: _noop, current: true),
                ThNavMenuItem(label: 'Lớp', onPressed: _noop),
              ],
            ),
          ),
        ],
      );
    });
  });

  group('ThDropdownMenu', () {
    List<ThDropdownMenuEntry> entries(List<String> log) => [
      ThDropdownMenuItem(
        label: 'Đổi tên',
        icon: LucideIcons.pencil,
        shortcut: 'F2',
        onPressed: () => log.add('rename'),
      ),
      ThDropdownMenuItem(label: 'Nhân bản', icon: LucideIcons.copy, shortcut: 'Ctrl+D', onPressed: () => log.add('dup')),
      const ThDropdownMenuItem(label: 'Lưu trữ', icon: LucideIcons.archive, onPressed: null),
      const ThDropdownMenuDivider(),
      ThDropdownMenuGroup(
        label: 'Chia sẻ',
        items: [ThDropdownMenuItem(label: 'Sao chép liên kết', checked: true, onPressed: () => log.add('copy'))],
      ),
      const ThDropdownMenuDivider(),
      ThDropdownMenuItem(label: 'Xoá lớp', icon: LucideIcons.trash2, danger: true, onPressed: () => log.add('delete')),
    ];

    Widget menu(List<String> log, {ThDropdownOpenOn openOn = ThDropdownOpenOn.click}) => ThDropdownMenu(
      items: entries(log),
      openOn: openOn,
      label: 'Thao tác',
      builder: (context, menu) => openOn == ThDropdownOpenOn.context
          ? const SizedBox(width: 200, height: 100, child: Text('Vùng'))
          : ThIconButton(icon: ThIcons.more, label: 'Thêm', onPressed: menu.toggle, tooltip: false),
    );

    testWidgets('opens on press, focuses the first item, arrows move, Esc closes back to the trigger', (tester) async {
      final log = <String>[];
      await _pumpAt(tester, 400, menu(log));
      await tester.tap(find.bySemanticsLabel('Thêm'));
      await tester.pumpAndSettle();
      expect(find.text('Đổi tên'), findsOneWidget);
      expect(
        FocusManager.instance.primaryFocus?.context?.findAncestorWidgetOfExactType<MenuItemTile>()?.item.label,
        'Đổi tên',
      );
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(
        FocusManager.instance.primaryFocus?.context?.findAncestorWidgetOfExactType<MenuItemTile>()?.item.label,
        'Nhân bản',
      );
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Đổi tên'), findsNothing);
      await tester.tap(find.bySemanticsLabel('Thêm'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Lưu trữ'), warnIfMissed: false);
      await tester.tap(find.text('Xoá lớp'));
      await tester.pumpAndSettle();
      expect(log, ['delete']);
      expect(find.text('Đổi tên'), findsNothing);
    });

    testWidgets('a tap outside closes it; checked items are checkable', (tester) async {
      final handle = tester.ensureSemantics();
      await _pumpAt(tester, 400, menu([]));
      await tester.tap(find.bySemanticsLabel('Thêm'));
      await tester.pumpAndSettle();
      final copy = tester.getSemantics(find.bySemanticsLabel('Sao chép liên kết'));
      expect(copy.flagsCollection.isChecked, CheckedState.isTrue);
      await tester.tapAt(const Offset(390, 790));
      await tester.pumpAndSettle();
      expect(find.text('Đổi tên'), findsNothing);
      handle.dispose();
    });

    testWidgets('context: opens at the pointer on a long press', (tester) async {
      await _pumpAt(tester, 400, menu([], openOn: ThDropdownOpenOn.context));
      await tester.longPressAt(const Offset(120, 60));
      await tester.pumpAndSettle();
      final top = tester.getTopLeft(find.text('Đổi tên'));
      expect(top.dy, greaterThan(60));
      expect(top.dx, greaterThan(100));
    });

    goldenTest(
      'dropdown_menu',
      width: 360,
      height: 520,
      wholeScreen: true,
      () => Builder(builder: (context) => menu([])),
      setup: (tester) async {
        await tester.tap(find.bySemanticsLabel('Thêm'));
        await tester.pumpAndSettle();
      },
    );
  });

  group('ThBreadcrumb', () {
    final log = <String>[];
    List<ThBreadcrumbItem> trail() => [
      ThBreadcrumbItem(label: 'Trang chủ', onPressed: () => log.add('home')),
      ThBreadcrumbItem(label: 'Lớp học', onPressed: () => log.add('classes')),
      ThBreadcrumbItem(label: 'Lớp 9A', onPressed: () => log.add('9A')),
      const ThBreadcrumbItem(label: 'Toán'),
    ];

    testWidgets('wide: the whole trail; the current page is not a link', (tester) async {
      final handle = tester.ensureSemantics();
      log.clear();
      await _pumpAt(tester, 800, SizedBox(width: 700, child: ThBreadcrumb(items: trail())));
      expect(find.text('Trang chủ'), findsOneWidget);
      await tester.tap(find.text('Lớp học'));
      expect(log, ['classes']);
      final current = tester.getSemantics(find.text('Toán'));
      expect(current.flagsCollection.isSelected.toBoolOrNull(), isTrue);
      expect(current.flagsCollection.isLink, isFalse);
      expect(find.bySemanticsLabel('Đường dẫn'), findsOneWidget);
      handle.dispose();
    });

    testWidgets('narrow: earlier pages fold into the "⋯" menu, the last two stay', (tester) async {
      log.clear();
      await _pumpAt(tester, 320, SizedBox(width: 300, child: ThBreadcrumb(items: trail())));
      expect(find.text('Trang chủ'), findsNothing);
      expect(find.text('Lớp 9A'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Hiện các trang trước'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Trang chủ'));
      await tester.pumpAndSettle();
      expect(log, ['home']);
      expect(tester.takeException(), isNull);
    });

    goldenTest('breadcrumb', width: 520, () {
      return Samples(gap: 16, [
        ThBreadcrumb(items: trail(), collapse: ThBreadcrumbCollapse.never),
        ThBreadcrumb(items: trail(), collapse: ThBreadcrumbCollapse.always),
        ThPageHeader(
          title: 'Toán',
          breadcrumb: ThBreadcrumb(items: trail()),
        ),
      ]);
    });
  });

  group('ThPagination', () {
    test('page items keep one length with gaps', () {
      expect(ThPagination.pageItems(1, 5), [1, 2, 3, 4, 5]);
      expect(ThPagination.pageItems(5, 12), [1, null, 4, 5, 6, null, 12]);
      expect(ThPagination.pageItems(3, 12), [1, 2, 3, 4, 5, null, 12]);
      expect(ThPagination.pageItems(11, 12), [1, null, 8, 9, 10, 11, 12]);
      expect(ThPagination.pageItems(6, 20, siblings: 2), [1, null, 4, 5, 6, 7, 8, null, 20]);
    });

    testWidgets('pages: named buttons, current marked, prev / next disabled at the ends', (tester) async {
      final handle = tester.ensureSemantics();
      final pages = <int>[];
      await _pumpAt(
        tester,
        800,
        ThPagination(page: 1, pageSize: 20, total: 230, onPageChanged: pages.add, showTotal: true),
      );
      expect(find.text('1–20 trên 230'), findsOneWidget);
      expect(_selected(tester, 'Trang 1'), isTrue);
      expect(
        tester.getSemantics(find.bySemanticsLabel('Trang trước')).flagsCollection.isEnabled.toBoolOrNull(),
        isFalse,
      );
      await tester.tap(find.bySemanticsLabel('Trang sau'));
      await tester.tap(find.bySemanticsLabel('Trang 12'));
      expect(pages, [2, 12]);
      expect(tester.getSize(find.bySemanticsLabel('Trang 3')).height, greaterThanOrEqualTo(ThSize.hit));
      handle.dispose();
    });

    testWidgets('below sm it is simple; the page size menu and jumper work', (tester) async {
      final handle = tester.ensureSemantics();
      final pages = <int>[];
      final sizes = <int>[];
      await _pumpAt(
        tester,
        360,
        ThPagination(
          page: 5,
          pageSize: 20,
          total: 230,
          onPageChanged: pages.add,
          onPageSizeChanged: sizes.add,
          showJumper: true,
        ),
      );
      expect(find.text('5 / 12'), findsOneWidget);
      expect(find.bySemanticsLabel('Trang 5 / 12'), findsOneWidget);
      await tester.tap(find.text('20 / trang'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('50 / trang'));
      await tester.pumpAndSettle();
      expect(sizes, [50]);
      await tester.enterText(find.bySemanticsLabel('Đến trang'), '99');
      await tester.testTextInput.receiveAction(TextInputAction.go);
      expect(pages, [12]);
      expect(tester.takeException(), isNull);
      handle.dispose();
    });

    testWidgets('loadMore asks for the next page until everything is shown', (tester) async {
      final pages = <int>[];
      await _pumpAt(
        tester,
        360,
        ThPagination(page: 2, pageSize: 20, total: 50, onPageChanged: pages.add, variant: ThPaginationVariant.loadMore),
      );
      expect(find.text('Đã hiện 40 / 50'), findsOneWidget);
      await tester.tap(find.text('Tải thêm'));
      expect(pages, [3]);
      await _pumpAt(
        tester,
        360,
        ThPagination(page: 3, pageSize: 20, total: 50, onPageChanged: pages.add, variant: ThPaginationVariant.loadMore),
      );
      expect(find.text('Tải thêm'), findsNothing);
    });

    goldenTest('pagination', width: 720, () {
      return Samples(gap: 20, [
        ThPagination(page: 5, pageSize: 20, total: 230, onPageChanged: (_) {}),
        ThPagination(
          page: 2,
          pageSize: 20,
          total: 230,
          size: ThPaginationSize.sm,
          showTotal: true,
          showJumper: true,
          onPageChanged: (_) {},
          onPageSizeChanged: (_) {},
        ),
        ThPagination(page: 5, pageSize: 20, total: 230, variant: ThPaginationVariant.simple, onPageChanged: (_) {}),
        ThPagination(page: 2, pageSize: 20, total: 230, variant: ThPaginationVariant.loadMore, onPageChanged: (_) {}),
      ]);
    });
  });

  group('ThSteps', () {
    const items = [
      ThStepItem(title: 'Tài khoản', description: 'Email, mật khẩu'),
      ThStepItem(title: 'Hồ sơ', description: 'Đang điền'),
      ThStepItem(title: 'Thanh toán'),
    ];

    testWidgets('statuses derive from current; each step is named with its status', (tester) async {
      final handle = tester.ensureSemantics();
      final picked = <int>[];
      await _pumpAt(tester, 800, ThSteps(items: items, current: 1, onChanged: picked.add));
      expect(find.bySemanticsLabel('Tài khoản, Email, mật khẩu, Đã xong'), findsOneWidget);
      expect(_selected(tester, 'Hồ sơ, Đang điền, Đang thực hiện'), isTrue);
      expect(find.bySemanticsLabel('Thanh toán, Chưa bắt đầu'), findsOneWidget);
      await tester.tap(find.text('Thanh toán'));
      expect(picked, [2]);
      expect(find.byIcon(ThIcons.check), findsOneWidget);
      handle.dispose();
    });

    testWidgets('horizontal turns vertical below sm', (tester) async {
      await _pumpAt(tester, 360, const SizedBox(width: 340, child: ThSteps(items: items, current: 1)));
      final a = tester.getTopLeft(find.text('Tài khoản'));
      final b = tester.getTopLeft(find.text('Hồ sơ'));
      expect(b.dy, greaterThan(a.dy));
      expect(b.dx, a.dx);
    });

    goldenTest('steps', width: 720, () {
      return const Samples(gap: 24, stretch: true, [
        ThSteps(items: items, current: 1),
        ThSteps(items: items, current: 1, status: ThStepStatus.error),
        ThSteps(items: items, current: 2, variant: ThStepsVariant.dot),
        SizedBox(
          width: 320,
          child: ThSteps(items: items, current: 1, axis: Axis.vertical),
        ),
      ]);
    });
  });

  group('ThAnchor', () {
    testWidgets('spies the scroll position and scrolls to a section on tap', (tester) async {
      final keys = List.generate(3, (_) => GlobalKey());
      final controller = ScrollController();
      addTearDown(controller.dispose);
      final changes = <String?>[];
      final anchorItems = [
        ThAnchorItem(label: 'Giới thiệu', target: keys[0]),
        ThAnchorItem(label: 'Định luật', target: keys[1]),
        ThAnchorItem(label: 'Bài tập', target: keys[2]),
      ];
      final handle = tester.ensureSemantics();
      await _pumpAt(
        tester,
        800,
        height: 600,
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
              width: 200,
              child: ThAnchor(items: anchorItems, controller: controller, onChanged: (i) => changes.add(i?.label)),
            ),
            Expanded(
              child: SizedBox(
                height: 600,
                child: ListView(
                  controller: controller,
                  children: [for (var i = 0; i < 3; i++) SizedBox(key: keys[i], height: 500, child: Text('Mục $i'))],
                ),
              ),
            ),
          ],
        ),
      );
      await tester.pump();
      expect(_selected(tester, 'Giới thiệu'), isTrue);
      controller.jumpTo(520);
      await tester.pump();
      expect(_selected(tester, 'Định luật'), isTrue);
      await tester.tap(find.text('Bài tập'));
      await tester.pumpAndSettle();
      expect(controller.offset, controller.position.maxScrollExtent);
      expect(_selected(tester, 'Bài tập'), isTrue);
      expect(changes, ['Giới thiệu', 'Định luật', 'Bài tập']);
      handle.dispose();
    });

    goldenTest('anchor', width: 320, () {
      final keys = List.generate(4, (_) => GlobalKey());
      return _AnchorSample(keys: keys);
    });
  });

  group('ThFloatButton', () {
    testWidgets('a collapsible group shows its buttons on demand; Esc closes', (tester) async {
      final handle = tester.ensureSemantics();
      await _pumpAt(
        tester,
        400,
        const ThFloatButtonGroup(
          icon: LucideIcons.plus,
          label: 'Tạo mới',
          children: [ThFloatButton(icon: LucideIcons.filePlus, label: 'Bài mới', onPressed: _noop)],
        ),
      );
      expect(find.bySemanticsLabel('Bài mới'), findsNothing);
      await tester.tap(find.bySemanticsLabel('Tạo mới'));
      await tester.pumpAndSettle();
      expect(find.bySemanticsLabel('Bài mới'), findsOneWidget);
      expect(tester.getSemantics(find.bySemanticsLabel('Tạo mới')).flagsCollection.isExpanded.toBoolOrNull(), isTrue);
      // a keyboard user is on the trigger
      Focus.of(tester.element(find.byIcon(ThIcons.close))).requestFocus();
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.bySemanticsLabel('Bài mới'), findsNothing);
      handle.dispose();
    });

    testWidgets('back to top shows after one screen and scrolls up', (tester) async {
      final controller = ScrollController();
      addTearDown(controller.dispose);
      final handle = tester.ensureSemantics();
      await _pumpAt(
        tester,
        400,
        height: 600,
        SizedBox(
          height: 600,
          child: Stack(
            children: [
              ListView(controller: controller, children: const [SizedBox(height: 3000)]),
              Positioned(right: 16, bottom: 16, child: ThBackToTop(controller: controller)),
            ],
          ),
        ),
      );
      expect(find.bySemanticsLabel('Lên đầu trang'), findsNothing);
      controller.jumpTo(800);
      await tester.pumpAndSettle();
      expect(find.bySemanticsLabel('Lên đầu trang'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Lên đầu trang'));
      await tester.pumpAndSettle();
      expect(controller.offset, 0);
      handle.dispose();
    });

    testWidgets('in AppShell it sits above the bottom nav', (tester) async {
      await _pumpAt(
        tester,
        360,
        height: 640,
        const SizedBox(
          height: 640,
          child: ThAppShell(
            nav: [
              ThAppShellNavItem(label: 'Trang chủ', icon: LucideIcons.house, onPressed: _noop, current: true),
              ThAppShellNavItem(label: 'Lớp', icon: LucideIcons.users, onPressed: _noop, badge: 2),
            ],
            floatButton: ThFloatButton(icon: LucideIcons.plus, label: 'Tạo', onPressed: _noop),
            body: Text('Nội dung'),
          ),
        ),
      );
      final fab = tester.getRect(find.bySemanticsLabel('Tạo'));
      expect(fab.bottom, lessThanOrEqualTo(640 - ThSize.bottomNavHeight - ThSpace.gutter));
      expect(fab.right, 360 - ThSpace.gutter);
      expect(find.text('2'), findsOneWidget);
    });

    goldenTest('float_button', width: 360, () {
      return const Samples(gap: 16, [
        Row(
          spacing: 16,
          children: [
            ThFloatButton(icon: LucideIcons.plus, label: 'Tạo bài mới', onPressed: _noop),
            ThFloatButton(
              icon: LucideIcons.messageCircle,
              label: 'Hỏi đáp',
              variant: ThFloatButtonVariant.secondary,
              onPressed: _noop,
            ),
            ThFloatButton(icon: LucideIcons.plus, label: 'Tắt', onPressed: null),
          ],
        ),
        ThFloatButton(icon: LucideIcons.plus, label: 'Tạo bài mới', extended: true, onPressed: _noop),
        ThFloatButtonGroup(
          icon: LucideIcons.plus,
          label: 'Tạo mới',
          initiallyOpen: true,
          children: [
            ThFloatButton(
              icon: LucideIcons.filePlus,
              label: 'Bài mới',
              variant: ThFloatButtonVariant.secondary,
              onPressed: _noop,
            ),
            ThFloatButton(
              icon: LucideIcons.users,
              label: 'Lớp mới',
              variant: ThFloatButtonVariant.secondary,
              onPressed: _noop,
            ),
          ],
        ),
      ]);
    });
  });

  group('ThBottomNav', () {
    const navItems = [
      ThBottomNavItem(label: 'Trang chủ', icon: LucideIcons.house, onPressed: _noop, current: true),
      ThBottomNavItem(label: 'Lớp học', icon: LucideIcons.users, onPressed: _noop, badge: 3),
      ThBottomNavItem(label: 'Thông báo', icon: LucideIcons.bell, onPressed: _noop, dot: true),
      ThBottomNavItem(label: 'Cài đặt', icon: LucideIcons.settings, onPressed: _noop),
    ];

    testWidgets('items share the width, are named with their badge, current is selected', (tester) async {
      final handle = tester.ensureSemantics();
      await _pumpAt(tester, 320, const ThBottomNav(items: navItems));
      expect(find.bySemanticsLabel('Điều hướng chính'), findsOneWidget);
      expect(_selected(tester, 'Trang chủ'), isTrue);
      expect(find.bySemanticsLabel('Lớp học, 3 mới'), findsOneWidget);
      expect(find.bySemanticsLabel('Thông báo, Có mục mới'), findsOneWidget);
      expect(tester.getSize(find.bySemanticsLabel('Cài đặt')).width, 80);
      expect(tester.takeException(), isNull);
      handle.dispose();
    });

    goldenTest('bottom_nav', width: 360, () => const ThBottomNav(items: navItems));
  });

  group('ThTabs (extended)', () {
    testWidgets('closable and addable tabs; Delete closes the focused tab', (tester) async {
      final handle = tester.ensureSemantics();
      final closed = <int>[];
      var added = 0;
      await _pumpAt(
        tester,
        600,
        ThTabs<int>(
          items: const [
            ThTabItem(value: 0, label: 'Bài 1', closable: true),
            ThTabItem(value: 1, label: 'Bài 2', closable: true),
          ],
          value: 0,
          onChanged: (_) {},
          onClose: closed.add,
          onAdd: () => added++,
        ),
      );
      await tester.tap(find.byIcon(ThIcons.close).last);
      expect(closed, [1]);
      await tester.tap(find.bySemanticsLabel('Thêm thẻ'));
      expect(added, 1);
      final node = tester.getSemantics(find.bySemanticsLabel('Bài 1'));
      expect(node.getSemanticsData().hasAction(SemanticsAction.dismiss), isTrue);
      FocusManager.instance.highlightStrategy = FocusHighlightStrategy.alwaysTraditional;
      Focus.of(tester.element(find.text('Bài 1'))).requestFocus();
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.delete);
      expect(closed, [1, 0]);
      handle.dispose();
    });

    testWidgets('panels: selected drops state, visited keeps it, all mounts everything', (tester) async {
      Widget tabs(int value, ThTabsPanelMount mount) => ThTabs<int>(
        items: const [
          ThTabItem(value: 0, label: 'A', content: Text('Panel A')),
          ThTabItem(value: 1, label: 'B', content: Text('Panel B')),
          ThTabItem(value: 2, label: 'C', content: Text('Panel C')),
        ],
        value: value,
        onChanged: (_) {},
        panelMount: mount,
      );
      int mounted() => find.textContaining('Panel', skipOffstage: false).evaluate().length;
      await _pumpAt(tester, 400, tabs(0, ThTabsPanelMount.selected));
      expect(mounted(), 1);
      await _pumpAt(tester, 400, tabs(1, ThTabsPanelMount.selected));
      expect(mounted(), 1);
      expect(find.text('Panel B'), findsOneWidget);

      await _pumpAt(tester, 400, tabs(0, ThTabsPanelMount.visited));
      await _pumpAt(tester, 400, tabs(1, ThTabsPanelMount.visited));
      expect(mounted(), 2);
      expect(find.text('Panel A'), findsNothing, reason: 'kept, but offstage');

      await _pumpAt(tester, 400, tabs(0, ThTabsPanelMount.all));
      expect(mounted(), 3);
    });

    testWidgets('overflow: the selected tab scrolls into view; chevrons page the bar', (tester) async {
      Widget tabs(int value) => SizedBox(
        width: 300,
        child: ThTabs<int>(
          items: [for (var i = 0; i < 10; i++) ThTabItem(value: i, label: 'Chương $i')],
          value: value,
          onChanged: (_) {},
        ),
      );
      await _pumpAt(tester, 400, tabs(0));
      await tester.pumpAndSettle();
      expect(find.byIcon(ThIcons.chevronRight), findsOneWidget);
      await _pumpAt(tester, 400, tabs(9));
      await tester.pumpAndSettle();
      final tab = tester.getRect(find.text('Chương 9'));
      expect(tab.right, lessThanOrEqualTo(300));
      expect(tab.left, greaterThanOrEqualTo(0));
    });

    goldenTest('tabs_extended', width: 420, () {
      return Samples(gap: 20, stretch: true, [
        ThTabs<int>(
          items: const [
            ThTabItem(value: 0, label: 'bai-1.md', closable: true, content: Text('Nội dung bài 1')),
            ThTabItem(value: 1, label: 'bai-2.md', closable: true, content: Text('Nội dung bài 2')),
          ],
          value: 0,
          variant: ThTabsVariant.card,
          onChanged: (_) {},
          onClose: (_) {},
          onAdd: () {},
        ),
        ThTabs<int>(
          items: [for (var i = 1; i <= 8; i++) ThTabItem(value: i, label: 'Chương $i')],
          value: 2,
          onChanged: (_) {},
        ),
        ThTabs<int>(
          items: const [
            ThTabItem(value: 0, label: 'Tất cả', closable: true),
            ThTabItem(value: 1, label: 'Chưa làm', closable: true),
          ],
          value: 1,
          variant: ThTabsVariant.pill,
          onChanged: (_) {},
          onClose: (_) {},
        ),
      ]);
    });
  });
}

class _AnchorSample extends StatefulWidget {
  const _AnchorSample({required this.keys});

  final List<GlobalKey> keys;

  @override
  State<_AnchorSample> createState() => _AnchorSampleState();
}

class _AnchorSampleState extends State<_AnchorSample> {
  final _controller = ScrollController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final k = widget.keys;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        ThAnchor(
          controller: _controller,
          items: [
            ThAnchorItem(label: 'Giới thiệu', target: k[0]),
            ThAnchorItem(
              label: 'Định luật',
              target: k[1],
              children: [ThAnchorItem(label: 'Công thức', target: k[2])],
            ),
            ThAnchorItem(label: 'Bài tập', target: k[3]),
          ],
        ),
        SizedBox(
          height: 120,
          child: ListView(
            controller: _controller,
            children: [for (final key in k) SizedBox(key: key, height: 200)],
          ),
        ),
      ],
    );
  }
}
