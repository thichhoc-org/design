import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Feedback (#35): page banner, toast loading → result, notification, dialog
/// helpers, sheets on every side, popconfirm, progress, result, skeleton
/// presets and the spinner overlay.
class FeedbackDemo extends StatefulWidget {
  const FeedbackDemo({super.key});

  @override
  State<FeedbackDemo> createState() => _FeedbackDemoState();
}

class _FeedbackDemoState extends State<FeedbackDemo> {
  bool _loading = false;

  Future<void> _reload() async {
    setState(() => _loading = true);
    await Future<void>.delayed(const Duration(seconds: 2));
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    void noop() {}
    Widget button(String label, VoidCallback onPressed) =>
        ThButton(label: label, variant: ThButtonVariant.secondary, size: ThButtonSize.sm, onPressed: onPressed);
    return ThStack(
      gap: ThGap.lg,
      children: [
        ThBanner(
          fullWidth: true,
          dismissKey: 'gallery-maintenance',
          title: 'Bảo trì 22:00–23:00 tối nay',
          action: ThTextLink(label: 'Chi tiết', onPressed: noop),
        ),
        ThCluster(
          gap: ThGap.xs,
          children: [
            button(
              'Toast tải lên',
              () => ThToast.promise(
                context,
                Future<int>.delayed(const Duration(seconds: 2), () => 3),
                loading: 'Đang tải lên…',
                success: (n) => 'Đã tải lên $n tệp',
                error: (_) => 'Không tải lên được',
              ),
            ),
            button(
              'Notification',
              () => ThNotification.show(
                context,
                title: 'Bài nộp mới',
                body: 'Lan Anh vừa nộp bài Hình học chương 3.',
                tone: ThNotificationTone.info,
                actions: [ThNotificationAction(label: 'Xem bài', onPressed: noop)],
              ),
            ),
            button(
              'Xác nhận (async)',
              () => ThDialog.confirm(
                context,
                title: 'Xoá lớp 9A?',
                body: 'Học sinh sẽ không còn thấy lớp này.',
                confirmLabel: 'Xoá lớp',
                danger: true,
                onConfirm: () => Future<void>.delayed(const Duration(seconds: 1)),
              ),
            ),
            button('Thành công', () => ThDialog.success(context, title: 'Đã nộp bài')),
            button('Lỗi', () => ThDialog.error(context, title: 'Không nộp được bài', body: 'Kiểm tra mạng rồi thử lại.')),
            for (final side in ThSheetSide.values)
              button(
                'Sheet ${side.name}',
                () => ThSheet.show<void>(
                  context,
                  side: side,
                  title: 'Bộ lọc',
                  builder: (c) => ThButton(
                    label: 'Mở sheet con',
                    variant: ThButtonVariant.ghost,
                    onPressed: () => ThSheet.show<void>(
                      c,
                      side: side,
                      title: 'Sheet con',
                      builder: (_) => const Text('Sheet cha lùi lại phía sau.'),
                    ),
                  ),
                  actions: (c) => [ThButton(label: 'Áp dụng', onPressed: () => Navigator.pop(c))],
                ),
              ),
            ThPopconfirm(
              title: 'Xoá thẻ này?',
              body: 'Thẻ sẽ vào thùng rác.',
              confirmLabel: 'Xoá',
              danger: true,
              onConfirm: noop,
              builder: (context, open) =>
                  ThButton(label: 'Popconfirm', size: ThButtonSize.sm, variant: ThButtonVariant.danger, onPressed: open),
            ),
          ],
        ),
        const ThProgress(value: 45, label: 'Tiến độ khoá học'),
        const ThProgress(value: 3, max: 5, steps: 5, valueText: '3/5 bài'),
        const Row(
          spacing: ThSpace.unit * 4,
          children: [
            ThProgress(value: 72, type: ThProgressType.circle),
            ThProgress(value: 100, type: ThProgressType.circle, status: ThProgressStatus.success),
            ThProgress(value: 64, type: ThProgressType.dashboard),
          ],
        ),
        ThSpinner.overlay(
          spinning: _loading,
          delay: ThMotion.durationSlow,
          child: ThCard(
            child: Row(
              spacing: ThSpace.unit * 3,
              children: [
                const Icon(LucideIcons.bookOpen),
                Expanded(child: Text('Danh sách bài học', style: th.text.title)),
                ThButton(label: 'Tải lại', size: ThButtonSize.sm, onPressed: _reload),
              ],
            ),
          ),
        ),
        const ThSkeleton.preset(ThSkeletonPreset.avatar),
        ThResult(
          status: ThResultStatus.notFound,
          actions: [ThButton(label: 'Về trang chủ', onPressed: noop)],
        ),
      ],
    );
  }
}
