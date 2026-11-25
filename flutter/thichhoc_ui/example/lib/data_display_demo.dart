import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Data display II (#34): count badges, tags, card sections, avatar group,
/// accordion, description list, list, statistic and countdown, timeline and
/// the EmptyState drawings.
class DataDisplayDemo extends StatefulWidget {
  const DataDisplayDemo({super.key});

  @override
  State<DataDisplayDemo> createState() => _DataDisplayDemoState();
}

class _DataDisplayDemoState extends State<DataDisplayDemo> {
  final _tags = ['Hình học', 'Đại số', 'Số học'];
  final _filters = {'Miễn phí'};
  String _tab = 'tasks';
  int _shown = 3;
  bool _loadingMore = false;

  /// Before "Bắt đầu" the countdown rests at zero (a fixed past date), so the
  /// gallery screenshot stays the same.
  DateTime _deadline = DateTime(2026);

  static const _lessons = ['Tập hợp', 'Phép cộng', 'Phép trừ', 'Phép nhân', 'Phép chia', 'Luỹ thừa'];

  Future<void> _loadMore() async {
    setState(() => _loadingMore = true);
    await Future<void>.delayed(ThMotion.durationSlow * 3);
    if (mounted) {
      setState(() {
        _loadingMore = false;
        _shown += 2;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return ThStack(
      gap: ThGap.lg,
      children: [
        Wrap(
          spacing: ThSpace.unit * 6,
          runSpacing: ThSpace.unit * 4,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            ThCountBadge(
              count: 3,
              label: '3 thông báo mới',
              child: ThIconButton(icon: LucideIcons.bell, label: 'Thông báo', onPressed: () {}),
            ),
            const ThCountBadge(count: 128, child: Icon(LucideIcons.mail)),
            const ThCountBadge(dot: true, child: Icon(LucideIcons.messageCircle)),
            const ThCountBadge(
              count: 2,
              tone: ThCountBadgeTone.accent,
              overlap: ThCountBadgeOverlap.circle,
              child: ThAvatar(name: 'Nguyễn Lan Anh'),
            ),
          ],
        ),
        Wrap(
          spacing: ThSpace.unit * 2,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            const ThTag('Toán'),
            const ThTag('Lớp 6', tone: ThBadgeTone.accent),
            const ThTag('Đã duyệt', tone: ThBadgeTone.success, icon: LucideIcons.check),
            for (final t in _tags) ThTag(t, onClose: () => setState(() => _tags.remove(t))),
          ],
        ),
        Wrap(
          spacing: ThSpace.unit * 2,
          children: [
            for (final f in const ['Miễn phí', 'Có phí', 'Mới nhất'])
              ThTag(
                f,
                checked: _filters.contains(f),
                onChanged: (on) => setState(() => on ? _filters.add(f) : _filters.remove(f)),
              ),
          ],
        ),
        ThCard(
          cover: Container(
            height: ThSpace.unit * 24,
            color: th.colors.accentSoft,
            alignment: Alignment.center,
            child: Icon(LucideIcons.calculator, size: ThSize.iconLg, color: th.colors.accent),
          ),
          title: 'Toán lớp 6',
          extra: const ThBadge('Mới', tone: ThBadgeTone.accent),
          actions: [
            ThButton(label: 'Xem', variant: ThButtonVariant.ghost, size: ThButtonSize.sm, onPressed: () {}),
            ThButton(label: 'Học tiếp', size: ThButtonSize.sm, onPressed: () {}),
          ],
          child: const ThAvatarGroup(
            label: 'Bạn cùng lớp',
            items: [
              ThAvatarGroupItem(name: 'Nguyễn Lan Anh'),
              ThAvatarGroupItem(name: 'Trần Thu Hà'),
              ThAvatarGroupItem(name: 'Lê Minh Đức'),
              ThAvatarGroupItem(name: 'Phạm Quốc Bảo'),
              ThAvatarGroupItem(name: 'Võ Hoài Nam'),
              ThAvatarGroupItem(name: 'Đỗ Mai'),
              ThAvatarGroupItem(name: 'Hồ Thanh Tâm'),
            ],
            size: ThAvatarSize.sm,
          ),
        ),
        ThCard(
          title: 'Tuần này',
          tabs: ThTabs<String>(
            items: const [
              ThTabItem(value: 'tasks', label: 'Bài tập'),
              ThTabItem(value: 'scores', label: 'Điểm'),
            ],
            value: _tab,
            onChanged: (v) => setState(() => _tab = v),
          ),
          child: Text(_tab == 'tasks' ? '3 bài cần nộp trước Chủ nhật.' : 'Điểm trung bình 8,4.'),
        ),
        const ThAccordion(
          items: [
            ThAccordionItem(
              value: 'fee',
              title: 'Học phí gồm những gì?',
              child: Text('Toàn bộ bài học, bài tập và bài kiểm tra của khoá.'),
            ),
            ThAccordionItem(
              value: 'outline',
              title: 'Chương trình học',
              child: ThAccordion(
                variant: ThAccordionVariant.borderless,
                items: [
                  ThAccordionItem(value: 'c1', title: 'Chương 1: Số tự nhiên', child: Text('8 bài')),
                  ThAccordionItem(value: 'c2', title: 'Chương 2: Phân số', child: Text('6 bài')),
                ],
              ),
            ),
            ThAccordionItem(value: 'refund', title: 'Hoàn tiền thế nào?', child: Text('Trong 7 ngày đầu.')),
          ],
          initialValue: {'fee'},
        ),
        const ThDescriptionList(
          title: 'Thông tin học sinh',
          bordered: true,
          items: [
            ThDescriptionItem(label: 'Họ tên', value: 'Nguyễn Lan Anh'),
            ThDescriptionItem(label: 'Lớp', value: '6A'),
            ThDescriptionItem(label: 'Ngày sinh', value: '12/03/2014'),
            ThDescriptionItem(label: 'Địa chỉ', value: '12 Lê Lợi, Huế', span: 2),
          ],
        ),
        ThList<String>(
          label: 'Bài học',
          header: const Text('Bài học'),
          footer: Text('${_lessons.length} bài'),
          items: _lessons.take(_shown).toList(),
          itemBuilder: (context, s, i) => ThListRow(
            title: s,
            subtitle: '${12 + i * 3} phút',
            description: i == 0 ? 'Làm quen với tập hợp và cách viết một tập hợp.' : null,
            meta: i == 0 ? const [ThTag('Lý thuyết')] : const [],
            leading: const Icon(LucideIcons.bookOpen),
            chevron: true,
            onPressed: () {},
          ),
          onLoadMore: _loadMore,
          loadingMore: _loadingMore,
          hasMore: _shown < _lessons.length,
        ),
        Wrap(
          spacing: ThSpace.unit * 10,
          runSpacing: ThSpace.unit * 6,
          children: [
            const ThStatistic(
              label: 'Học sinh đang học',
              value: 1248,
              delta: 12,
              deltaSuffix: '%',
              deltaLabel: 'so với tháng trước',
            ),
            const ThStatistic(
              label: 'Bài nộp trễ',
              value: 18,
              delta: -4,
              positive: ThStatisticPositive.down,
              deltaLabel: 'so với tuần trước',
            ),
            ThCountdown(label: 'Còn lại', target: _deadline),
          ],
        ),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: ThButton(
            label: 'Bắt đầu đếm ngược',
            variant: ThButtonVariant.secondary,
            size: ThButtonSize.sm,
            onPressed: () => setState(() => _deadline = DateTime.now().add(const Duration(minutes: 10))),
          ),
        ),
        const ThTimeline(
          pending: true,
          items: [
            ThTimelineItem(
              time: '08:30 · Hôm nay',
              title: 'Nộp bài tập 3',
              body: 'Trễ 10 phút.',
              tone: ThTimelineTone.warning,
            ),
            ThTimelineItem(time: '09:10', title: 'Đã chấm điểm', body: '8,5 điểm', tone: ThTimelineTone.success),
            ThTimelineItem(time: '10:00', title: 'Thầy cô nhận xét', dot: LucideIcons.messageCircle),
          ],
        ),
        const ThEmptyState(
          title: 'Không có kết quả',
          body: 'Thử từ khoá khác hoặc bỏ bớt bộ lọc.',
          illustration: ThEmptyStateIllustration.search,
        ),
      ],
    );
  }
}
