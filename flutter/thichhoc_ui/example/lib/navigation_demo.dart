import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Navigation (#30): nav menu, dropdown menu, breadcrumb, pagination, steps,
/// anchor, tabs+, float button, bottom nav.
class NavigationDemo extends StatefulWidget {
  const NavigationDemo({super.key});

  @override
  State<NavigationDemo> createState() => _NavigationDemoState();
}

class _NavigationDemoState extends State<NavigationDemo> {
  int _page = 5;
  int _pageSize = 20;
  int _step = 1;
  int _tab = 1;
  final _tabs = [1, 2, 3];
  final _scroll = ScrollController();
  final _sections = List.generate(3, (_) => GlobalKey());

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    void noop() {}
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ThSpace.unit * 6,
      children: [
        ThNavMenu(
          label: 'Menu lớp học',
          items: [
            ThNavMenuItem(label: 'Trang chủ', icon: LucideIcons.house, onPressed: noop),
            ThNavMenuItem(
              label: 'Lớp học',
              icon: LucideIcons.users,
              children: [
                ThNavMenuItem(label: 'Lớp 9A', onPressed: noop, current: true),
                ThNavMenuItem(label: 'Lớp 9B', onPressed: noop, badge: 3),
              ],
            ),
            ThNavMenuItem(label: 'Thông báo', icon: LucideIcons.bell, onPressed: noop, dot: true),
          ],
        ),
        Row(
          spacing: ThSpace.unit * 3,
          children: [
            ThDropdownMenu(
              items: [
                ThDropdownMenuItem(label: 'Đổi tên', icon: LucideIcons.pencil, shortcut: 'F2', onPressed: noop),
                ThDropdownMenuItem(label: 'Nhân bản', icon: LucideIcons.copy, onPressed: noop),
                const ThDropdownMenuDivider(),
                ThDropdownMenuItem(label: 'Xoá lớp', icon: LucideIcons.trash2, danger: true, onPressed: noop),
              ],
              builder: (context, menu) => ThButton(
                label: 'Thao tác',
                variant: ThButtonVariant.secondary,
                trailing: const Icon(LucideIcons.chevronDown),
                onPressed: menu.toggle,
              ),
            ),
            Expanded(
              child: ThBreadcrumb(
                items: [
                  ThBreadcrumbItem(label: 'Trang chủ', onPressed: noop),
                  ThBreadcrumbItem(label: 'Lớp học', onPressed: noop),
                  ThBreadcrumbItem(label: 'Lớp 9A', onPressed: noop),
                  const ThBreadcrumbItem(label: 'Toán'),
                ],
              ),
            ),
          ],
        ),
        ThPagination(
          page: _page,
          pageSize: _pageSize,
          total: 230,
          onPageChanged: (p) => setState(() => _page = p),
          onPageSizeChanged: (s) => setState(() {
            _pageSize = s;
            _page = 1;
          }),
        ),
        ThSteps(
          current: _step,
          onChanged: (i) => setState(() => _step = i),
          items: const [
            ThStepItem(title: 'Tài khoản', description: 'Email, mật khẩu'),
            ThStepItem(title: 'Hồ sơ'),
            ThStepItem(title: 'Thanh toán'),
          ],
        ),
        ThTabs<int>(
          variant: ThTabsVariant.card,
          value: _tab,
          panelMount: ThTabsPanelMount.visited,
          onChanged: (v) => setState(() => _tab = v),
          onClose: (v) => setState(() {
            _tabs.remove(v);
            if (_tab == v && _tabs.isNotEmpty) _tab = _tabs.first;
          }),
          onAdd: () => setState(() => _tabs.add((_tabs.isEmpty ? 0 : _tabs.last) + 1)),
          items: [
            for (final n in _tabs)
              ThTabItem(
                value: n,
                label: 'bai-$n.md',
                closable: true,
                content: Text('Nội dung bài $n', style: th.text.body),
              ),
          ],
        ),
        SizedBox(
          height: ThSpace.unit * 40,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: ThSpace.unit * 4,
            children: [
              SizedBox(
                width: ThSpace.unit * 32,
                child: ThAnchor(
                  controller: _scroll,
                  items: [
                    ThAnchorItem(label: 'Giới thiệu', target: _sections[0]),
                    ThAnchorItem(label: 'Định luật', target: _sections[1]),
                    ThAnchorItem(label: 'Bài tập', target: _sections[2]),
                  ],
                ),
              ),
              Expanded(
                child: Stack(
                  children: [
                    ListView(
                      controller: _scroll,
                      children: [
                        for (final (i, key) in _sections.indexed)
                          SizedBox(
                            key: key,
                            height: ThSpace.unit * 50,
                            child: Text('Mục ${i + 1}', style: th.text.title),
                          ),
                      ],
                    ),
                    PositionedDirectional(
                      end: ThSpace.unit * 2,
                      bottom: ThSpace.unit * 2,
                      child: ThBackToTop(controller: _scroll),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Wrap(
          spacing: ThSpace.unit * 3,
          runSpacing: ThSpace.unit * 3,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            ThFloatButton(icon: LucideIcons.plus, label: 'Tạo bài mới', onPressed: noop),
            ThFloatButton(icon: LucideIcons.plus, label: 'Tạo bài mới', extended: true, onPressed: noop),
          ],
        ),
        ThBottomNav(
          items: [
            ThBottomNavItem(label: 'Trang chủ', icon: LucideIcons.house, onPressed: noop, current: true),
            ThBottomNavItem(label: 'Lớp học', icon: LucideIcons.users, onPressed: noop, badge: 3),
            ThBottomNavItem(label: 'Cài đặt', icon: LucideIcons.settings, onPressed: noop),
          ],
        ),
      ],
    );
  }
}
