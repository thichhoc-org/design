import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'data_display_demo.dart';
import 'data_entry_choice_demo.dart';
import 'data_entry_text_demo.dart';
import 'date_time_demo.dart';
import 'feedback_demo.dart';
import 'form_demo.dart';
import 'foundations_demo.dart';
import 'navigation_demo.dart';
import 'overlays_media_demo.dart';
import 'select_cascader_demo.dart';
import 'table_demo.dart';
import 'tree_upload_demo.dart';

/// One scrolling page with a section per widget.
class GalleryPage extends StatelessWidget {
  const GalleryPage({required this.dark, required this.onDarkChanged, super.key});

  final bool dark;
  final ValueChanged<bool> onDarkChanged;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: ThSize.appWidth),
            child: ListView(
              padding: const EdgeInsets.symmetric(horizontal: ThSpace.gutter, vertical: ThSpace.gutter),
              children: [
                Text('thichhoc_ui', style: th.text.h1),
                Text('Mọi thành phần giao diện, sáng và tối.', style: th.text.lead),
                const SizedBox(height: ThSpace.gutter),
                ThSwitch(label: 'Giao diện tối', value: dark, onChanged: onDarkChanged),
                const _Section('Chữ', _TypeDemo()),
                const _Section('Button', _ButtonDemo()),
                const _Section('IconButton · TextLink · Spinner', _SmallActionsDemo()),
                const _Section('TextField', _TextFieldDemo()),
                const _Section('Select', _SelectDemo()),
                const _Section('Checkbox · Switch', _TogglesDemo()),
                const _Section('RadioGroup', _RadioDemo()),
                const _Section('SegmentedControl · Tabs', _SegmentsDemo()),
                const _Section('Badge · Avatar', _BadgeAvatarDemo()),
                const _Section('Card · ListRow', _CardListDemo()),
                const _Section('Banner', _BannerDemo()),
                const _Section('Toast · Dialog · Sheet', _OverlayDemo()),
                const _Section('EmptyState · Skeleton', _StatesDemo()),
                // Layout (#25)
                const _Section('Stack · Space · Grid · Masonry', _LayoutDemo()),
                const _Section('Splitter · PageHeader · AppShell', _FrameDemo()),
                const _Section('Icon · Typography · Divider · Watermark', FoundationsDemo()),
                // Data entry I (#31)
                const _Section('Password · Search · Code · Number · Autocomplete · Mentions', DataEntryTextDemo()),
                const _Section('CheckboxGroup · Rating · Slider · ColorPicker', DataEntryChoiceDemo()),
                // Navigation (#30)
                const _Section(
                  'NavMenu · DropdownMenu · Breadcrumb · Pagination · Steps · Anchor · FloatButton · BottomNav',
                  NavigationDemo(),
                ),
                const _Section('Feedback: Notification · Progress · Result · Popconfirm', FeedbackDemo()),
                // Data display I (#26)
                const _Section('Table', TableDemo()),
                // Data display II (#34)
                const _Section('Tag · Card · Accordion · List · Statistic · Timeline', DataDisplayDemo()),
                // Overlays and media (#34)
                const _Section('Tooltip · Popover · Tour · Carousel · Image · QRCode', OverlaysMediaDemo()),
                // Form (#33)
                const _Section('Form · FormField · FormList', FormDemo()),
                // Data entry II (#36): tree, tree select, upload
                const _Section('Tree · TreeSelect · Upload', TreeUploadDemo()),
                // Data entry II (#36): select, cascader, transfer
                const _Section('Select+ · Cascader · Transfer', SelectCascaderDemo()),
                // Data entry II (#36): dates & times
                const _Section('DatePicker · TimePicker · Calendar', DateTimeDemo()),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Section extends StatelessWidget {
  const _Section(this.title, this.child);

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Padding(
      padding: const EdgeInsets.only(top: ThSpace.unit * 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(header: true, child: Text(title, style: th.text.h3)),
          Divider(height: ThSpace.unit * 6, color: th.colors.rule),
          child,
        ],
      ),
    );
  }
}

const _gap = SizedBox(height: ThSpace.unit * 3, width: ThSpace.unit * 3);

class _TypeDemo extends StatelessWidget {
  const _TypeDemo();

  @override
  Widget build(BuildContext context) {
    final t = context.th.text;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Học mà vui', style: t.display),
        Text('Tiêu đề trang', style: t.h1),
        Text('Mục của bài', style: t.h2),
        Text('Nhóm thẻ', style: t.h3),
        Text('Tiêu đề thẻ', style: t.title),
        Text('Chữ thân với dấu chồng: ệ, ở, ữ, ặ, ỗ.', style: t.body),
        Text('Chữ phụ · 12:30 · Thứ Hai', style: t.small),
        Text('Chú thích', style: t.caption),
      ],
    );
  }
}

class _ButtonDemo extends StatefulWidget {
  const _ButtonDemo();

  @override
  State<_ButtonDemo> createState() => _ButtonDemoState();
}

class _ButtonDemoState extends State<_ButtonDemo> {
  bool _loading = false;

  Future<void> _save() async {
    setState(() => _loading = true);
    await Future<void>.delayed(const Duration(seconds: 2));
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    void noop() {}
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: ThSpace.unit * 3,
      children: [
        Wrap(
          spacing: ThSpace.unit * 2,
          runSpacing: ThSpace.unit * 2,
          children: [
            ThButton(label: 'Bắt đầu', onPressed: noop),
            ThButton(label: 'Để sau', variant: ThButtonVariant.secondary, onPressed: noop),
            ThButton(label: 'Bỏ qua', variant: ThButtonVariant.ghost, onPressed: noop),
            ThButton(label: 'Xoá', variant: ThButtonVariant.danger, onPressed: noop),
          ],
        ),
        Wrap(
          spacing: ThSpace.unit * 2,
          runSpacing: ThSpace.unit * 2,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            ThButton(label: 'Nhỏ', size: ThButtonSize.sm, onPressed: noop),
            ThButton(label: 'Vừa', onPressed: noop),
            ThButton(label: 'Lớn', size: ThButtonSize.lg, onPressed: noop),
            const ThButton(label: 'Đã khoá', onPressed: null),
          ],
        ),
        ThButton(
          label: _loading ? 'Đang lưu' : 'Lưu (bấm thử)',
          leading: const Icon(LucideIcons.save),
          loading: _loading,
          onPressed: _save,
        ),
        ThButton(
          label: 'Đăng ký học thử',
          size: ThButtonSize.lg,
          expand: true,
          trailing: const Icon(LucideIcons.arrowRight),
          onPressed: noop,
        ),
      ],
    );
  }
}

class _SmallActionsDemo extends StatelessWidget {
  const _SmallActionsDemo();

  @override
  Widget build(BuildContext context) {
    void noop() {}
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            ThIconButton(icon: LucideIcons.bell, label: 'Thông báo', onPressed: noop),
            ThIconButton(
              icon: LucideIcons.search,
              label: 'Tìm',
              variant: ThIconButtonVariant.secondary,
              onPressed: noop,
            ),
            ThIconButton(icon: LucideIcons.plus, label: 'Thêm', variant: ThIconButtonVariant.primary, onPressed: noop),
            ThIconButton(icon: LucideIcons.x, label: 'Đóng', size: ThIconButtonSize.sm, onPressed: noop),
          ],
        ),
        Wrap(
          spacing: ThSpace.unit * 4,
          children: [
            ThTextLink(label: 'Xem tất cả', onPressed: noop),
            ThTextLink(label: 'Đổi', tone: ThTextLinkTone.ink, onPressed: noop),
            ThTextLink(label: 'Điều khoản', external: true, onPressed: noop),
          ],
        ),
        const Row(
          spacing: ThSpace.unit * 4,
          children: [
            ThSpinner(size: ThSpinnerSize.sm),
            ThSpinner(),
          ],
        ),
      ],
    );
  }
}

class _TextFieldDemo extends StatefulWidget {
  const _TextFieldDemo();

  @override
  State<_TextFieldDemo> createState() => _TextFieldDemoState();
}

class _TextFieldDemoState extends State<_TextFieldDemo> {
  String _email = '';

  @override
  Widget build(BuildContext context) {
    final bad = _email.isNotEmpty && !_email.contains('@');
    return Column(
      spacing: ThSpace.unit * 4,
      children: [
        const ThTextField(label: 'Họ và tên', placeholder: 'Nguyễn Lan Anh', hint: 'Như trên giấy khai sinh'),
        ThTextField(
          label: 'Email',
          type: ThTextFieldType.email,
          placeholder: 'ten@vidu.com',
          error: bad ? 'Email cần có dấu @' : null,
          onChanged: (v) => setState(() => _email = v),
        ),
        const ThTextField(label: 'Số điện thoại', type: ThTextFieldType.tel, prefix: Text('+84')),
        const ThTextField(label: 'Mật khẩu', type: ThTextFieldType.password),
        const ThTextField(label: 'Mã lớp', initialValue: 'TOAN-9A', readOnly: true),
        const ThTextField(label: 'Nhận xét', multiline: true, placeholder: 'Vài dòng về buổi học…'),
      ],
    );
  }
}

class _SelectDemo extends StatefulWidget {
  const _SelectDemo();

  @override
  State<_SelectDemo> createState() => _SelectDemoState();
}

class _SelectDemoState extends State<_SelectDemo> {
  String? _subject;

  @override
  Widget build(BuildContext context) {
    return ThSelect<String>(
      label: 'Môn học',
      placeholder: 'Chọn môn',
      hint: 'Có thể đổi sau trong Cài đặt',
      value: _subject,
      options: const [
        ThSelectOption(value: 'toan', label: 'Toán'),
        ThSelectOption(value: 'van', label: 'Ngữ văn'),
        ThSelectOption(value: 'anh', label: 'Tiếng Anh'),
        ThSelectOption(value: 'ly', label: 'Vật lý (sắp có)', enabled: false),
      ],
      onChanged: (v) => setState(() => _subject = v),
    );
  }
}

class _TogglesDemo extends StatefulWidget {
  const _TogglesDemo();

  @override
  State<_TogglesDemo> createState() => _TogglesDemoState();
}

class _TogglesDemoState extends State<_TogglesDemo> {
  final _days = [true, false, true];
  bool _sound = true;

  @override
  Widget build(BuildContext context) {
    final all = _days.every((d) => d);
    final some = _days.any((d) => d) && !all;
    const names = ['Thứ Hai', 'Thứ Tư', 'Thứ Sáu'];
    return Column(
      children: [
        ThCheckbox(
          label: 'Cả tuần',
          value: all,
          indeterminate: some,
          onChanged: (v) => setState(() => _days.fillRange(0, _days.length, v)),
        ),
        for (var i = 0; i < _days.length; i++)
          Padding(
            padding: const EdgeInsetsDirectional.only(start: ThSpace.unit * 8),
            child: ThCheckbox(label: names[i], value: _days[i], onChanged: (v) => setState(() => _days[i] = v)),
          ),
        ThSwitch(
          label: 'Âm thanh',
          description: 'Phát âm khi lật thẻ từ vựng',
          value: _sound,
          onChanged: (v) => setState(() => _sound = v),
        ),
        const ThSwitch(label: 'Đồng bộ (cần đăng nhập)', value: false, onChanged: null),
      ],
    );
  }
}

class _RadioDemo extends StatefulWidget {
  const _RadioDemo();

  @override
  State<_RadioDemo> createState() => _RadioDemoState();
}

class _RadioDemoState extends State<_RadioDemo> {
  int? _pace;
  int? _plan;

  @override
  Widget build(BuildContext context) {
    return Column(
      spacing: ThSpace.unit * 4,
      children: [
        ThRadioGroup<int>(
          label: 'Nhịp học',
          value: _pace,
          options: const [
            ThRadioOption(value: 1, label: 'Nhẹ nhàng', description: '10 phút mỗi ngày'),
            ThRadioOption(value: 2, label: 'Đều đặn', description: '20 phút mỗi ngày'),
            ThRadioOption(value: 3, label: 'Tăng tốc', description: '40 phút mỗi ngày'),
          ],
          onChanged: (v) => setState(() => _pace = v),
        ),
        ThRadioGroup<int>(
          label: 'Gói học',
          layout: ThRadioLayout.cards,
          value: _plan,
          options: const [
            ThRadioOption(value: 1, label: 'Tháng', description: '99.000 đ / tháng'),
            ThRadioOption(value: 2, label: 'Năm', description: '799.000 đ / năm — tiết kiệm 33%'),
          ],
          onChanged: (v) => setState(() => _plan = v),
        ),
      ],
    );
  }
}

class _SegmentsDemo extends StatefulWidget {
  const _SegmentsDemo();

  @override
  State<_SegmentsDemo> createState() => _SegmentsDemoState();
}

class _SegmentsDemoState extends State<_SegmentsDemo> {
  String _range = 'w';
  int _tab = 0;
  int _pill = 1;

  @override
  Widget build(BuildContext context) {
    const tabs = [
      ThTabItem(value: 0, label: 'Bài học'),
      ThTabItem(value: 1, label: 'Bài tập'),
      ThTabItem(value: 2, label: 'Thảo luận'),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: ThSpace.unit * 4,
      children: [
        ThSegmentedControl<String>(
          label: 'Khoảng thời gian',
          value: _range,
          options: const [
            ThSegmentedOption(value: 'd', label: 'Ngày'),
            ThSegmentedOption(value: 'w', label: 'Tuần'),
            ThSegmentedOption(value: 'm', label: 'Tháng'),
          ],
          onChanged: (v) => setState(() => _range = v),
        ),
        ThTabs<int>(items: tabs, value: _tab, onChanged: (v) => setState(() => _tab = v)),
        ThTabs<int>(
          items: tabs,
          value: _pill,
          variant: ThTabsVariant.pill,
          onChanged: (v) => setState(() => _pill = v),
        ),
      ],
    );
  }
}

class _BadgeAvatarDemo extends StatelessWidget {
  const _BadgeAvatarDemo();

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: ThSpace.unit * 3,
      children: [
        const Wrap(
          spacing: ThSpace.unit * 2,
          runSpacing: ThSpace.unit * 2,
          children: [
            ThBadge('Mới', tone: ThBadgeTone.accent),
            ThBadge('Đã nộp', tone: ThBadgeTone.success, icon: LucideIcons.check),
            ThBadge('Sắp hết hạn', tone: ThBadgeTone.warning),
            ThBadge('Quá hạn', tone: ThBadgeTone.danger),
            ThBadge('Nháp'),
            ThBadge('Nổi bật', tone: ThBadgeTone.accent, emphasis: ThBadgeEmphasis.solid),
          ],
        ),
        Row(
          spacing: ThSpace.unit * 2,
          children: [
            for (final s in ThAvatarSize.values) ThAvatar(name: 'Nguyễn Lan Anh', size: s),
            const ThAvatar(name: 'Trần Minh Khoa'),
            const ThAvatar(name: 'Lê Hoa', src: 'https://invalid.example/anh.png'),
          ],
        ),
      ],
    );
  }
}

class _CardListDemo extends StatelessWidget {
  const _CardListDemo();

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    void noop() {}
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ThSpace.unit * 3,
      children: [
        ThCard(
          onPressed: noop,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Toán 9 — Chương 2', style: th.text.title),
              Text('Phương trình bậc hai · 8 bài', style: th.text.small),
            ],
          ),
        ),
        ThCard(
          tone: ThCardTone.shade,
          child: Text('Mẹo: học 10 phút mỗi ngày nhớ lâu hơn học dồn.', style: th.text.body),
        ),
        ThCard(
          padding: ThCardPadding.md,
          child: Column(
            children: [
              ThListRow(
                leading: const ThAvatar(name: 'Nguyễn Lan Anh', decorative: true),
                title: 'Nguyễn Lan Anh',
                subtitle: 'Lớp 9A · 12/14 bài',
                chevron: true,
                onPressed: noop,
              ),
              ThListRow(
                leading: const Icon(LucideIcons.bell),
                title: 'Thông báo',
                trailing: const ThBadge('3 mới', tone: ThBadgeTone.accent),
                chevron: true,
                onPressed: noop,
              ),
              const ThListRow(leading: Icon(LucideIcons.info), title: 'Phiên bản', trailing: Text('0.1.0')),
            ],
          ),
        ),
      ],
    );
  }
}

class _BannerDemo extends StatefulWidget {
  const _BannerDemo();

  @override
  State<_BannerDemo> createState() => _BannerDemoState();
}

class _BannerDemoState extends State<_BannerDemo> {
  bool _show = true;

  @override
  Widget build(BuildContext context) {
    return Column(
      spacing: ThSpace.unit * 3,
      children: [
        if (_show)
          ThBanner(
            title: 'Có bài mới',
            body: 'Thầy Minh vừa giao bài Hình học chương 3.',
            action: ThTextLink(label: 'Mở bài', onPressed: () {}),
            onDismiss: () => setState(() => _show = false),
          )
        else
          ThButton(
            label: 'Hiện lại banner',
            variant: ThButtonVariant.ghost,
            onPressed: () => setState(() => _show = true),
          ),
        const ThBanner(tone: ThBannerTone.success, body: 'Đã lưu tiến độ học hôm nay.'),
        const ThBanner(tone: ThBannerTone.warning, title: 'Gói học sắp hết hạn', body: 'Còn 3 ngày.'),
        const ThBanner(tone: ThBannerTone.danger, title: 'Không tải được bài học'),
      ],
    );
  }
}

class _OverlayDemo extends StatelessWidget {
  const _OverlayDemo();

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: ThSpace.unit * 2,
      runSpacing: ThSpace.unit * 2,
      children: [
        ThButton(
          label: 'Toast',
          variant: ThButtonVariant.secondary,
          onPressed: () => ThToast.show(
            context,
            message: 'Đã xoá 3 thẻ',
            action: ThToastAction(label: 'Hoàn tác', onPressed: () {}),
          ),
        ),
        ThButton(
          label: 'Toast lỗi',
          variant: ThButtonVariant.secondary,
          onPressed: () => ThToast.show(context, message: 'Không gửi được', tone: ThToastTone.danger),
        ),
        ThButton(
          label: 'Dialog',
          variant: ThButtonVariant.secondary,
          onPressed: () async {
            final ok = await ThDialog.show<bool>(
              context,
              title: 'Xoá lớp Toán 9A?',
              body: 'Học sinh sẽ không còn thấy lớp này. Không hoàn tác được.',
              actions: (context) => [
                ThButton(label: 'Huỷ', variant: ThButtonVariant.ghost, onPressed: () => Navigator.pop(context, false)),
                ThButton(
                  label: 'Xoá lớp',
                  variant: ThButtonVariant.danger,
                  onPressed: () => Navigator.pop(context, true),
                ),
              ],
            );
            if (ok == true && context.mounted) {
              ThToast.show(context, message: 'Đã xoá lớp', tone: ThToastTone.success);
            }
          },
        ),
        ThButton(
          label: 'Sheet',
          variant: ThButtonVariant.secondary,
          onPressed: () => ThSheet.show<void>(
            context,
            title: 'Sắp xếp',
            builder: (context) => ThRadioGroup<int>(
              label: 'Sắp xếp theo',
              value: 0,
              options: const [
                ThRadioOption(value: 0, label: 'Mới nhất'),
                ThRadioOption(value: 1, label: 'Tên A–Z'),
              ],
              onChanged: (_) => Navigator.pop(context),
            ),
          ),
        ),
        ThButton(
          label: 'Sheet bên',
          variant: ThButtonVariant.secondary,
          onPressed: () => ThSheet.show<void>(
            context,
            side: ThSheetSide.end,
            title: 'Bộ lọc',
            builder: (context) => ThCheckbox(label: 'Chỉ bài chưa nộp', value: true, onChanged: (_) {}),
          ),
        ),
      ],
    );
  }
}

class _StatesDemo extends StatelessWidget {
  const _StatesDemo();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        ThEmptyState(
          title: 'Chưa có lớp nào',
          body: 'Nhập mã lớp thầy cô gửi để học cùng cả lớp.',
          action: ThButton(label: 'Nhập mã lớp', onPressed: () {}),
        ),
        const Row(
          spacing: ThSpace.unit * 3,
          children: [
            ThSkeleton(shape: ThSkeletonShape.circle),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: ThSpace.unit * 2,
                children: [
                  ThSkeleton(width: 180),
                  ThSkeleton(width: 120, height: ThSpace.unit * 3),
                ],
              ),
            ),
          ],
        ),
        _gap,
        const ThSkeleton(shape: ThSkeletonShape.block),
      ],
    );
  }
}

// ---- Layout (#25) ----

class _LayoutDemo extends StatelessWidget {
  const _LayoutDemo();

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    Widget cell(String label, {double height = ThSize.controlMd}) => Container(
      height: height,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: th.colors.paperShade, borderRadius: BorderRadius.circular(ThRadius.sm)),
      child: Text(label, style: th.text.small),
    );
    return ThStack(
      gap: ThGap.lg,
      children: [
        ThCluster(
          gap: ThGap.xs,
          children: [
            for (final t in ['Đại số', 'Hình học', 'Xác suất', 'Thống kê', 'Hàm số']) ThBadge(t),
          ],
        ),
        ThSpaceGroup(
          compact: true,
          label: 'Chế độ xem',
          children: [
            for (final l in ['Ngày', 'Tuần', 'Tháng'])
              ThButton(label: l, onPressed: () {}, variant: ThButtonVariant.secondary),
          ],
        ),
        ThSpaceGroup(
          compact: true,
          label: 'Tìm bài học',
          children: [
            const Expanded(
              child: ThTextField(label: 'Tìm bài học', placeholder: 'Ví dụ: phân số'),
            ),
            ThButton(label: 'Tìm', onPressed: () {}, leading: const Icon(LucideIcons.search)),
          ],
        ),
        ThGrid(
          children: [
            for (var i = 1; i <= 4; i++) ThGridItem(span: const ThGridSpan(base: 3), child: cell('3')),
            ThGridItem(span: const ThGridSpan(base: 8), child: cell('8')),
            ThGridItem(span: const ThGridSpan(base: 4), child: cell('4')),
          ],
        ),
        ThMasonry(
          minColumnWidth: ThSpace.unit * 40,
          gap: ThGap.sm,
          children: [
            for (final (t, h) in [('Toán', 2.0), ('Văn', 1.0), ('Anh', 1.5), ('Lý', 1.0), ('Hoá', 2.5)])
              cell(t, height: ThSize.controlMd * h),
          ],
        ),
      ],
    );
  }
}

class _FrameDemo extends StatelessWidget {
  const _FrameDemo();

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    Widget pane(String label) => ColoredBox(
      color: th.colors.paperCard,
      child: Center(child: Text(label, style: th.text.small)),
    );
    return ThStack(
      gap: ThGap.lg,
      children: [
        SizedBox(
          height: ThSpace.unit * 32,
          child: DecoratedBox(
            decoration: BoxDecoration(border: Border.all(color: th.colors.rule)),
            child: ThSplitter(start: pane('Soạn'), end: pane('Xem trước')),
          ),
        ),
        ThPageHeader(
          title: 'Lớp 9A',
          description: '32 học sinh',
          onBack: () {},
          actions: [ThButton(label: 'Thêm học sinh', onPressed: () {})],
        ),
        SizedBox(
          height: ThSpace.unit * 90,
          child: DecoratedBox(
            decoration: BoxDecoration(border: Border.all(color: th.colors.rule)),
            child: ThAppShell(
              brand: Text('thichhoc', style: th.text.title),
              nav: [
                ThAppShellNavItem(label: 'Trang chủ', icon: LucideIcons.house, onPressed: () {}, current: true),
                ThAppShellNavItem(label: 'Lớp học', icon: LucideIcons.users, onPressed: () {}),
                ThAppShellNavItem(label: 'Cài đặt', icon: LucideIcons.settings, onPressed: () {}),
              ],
              body: const ThPageHeader(title: 'Lớp học'),
            ),
          ),
        ),
      ],
    );
  }
}
