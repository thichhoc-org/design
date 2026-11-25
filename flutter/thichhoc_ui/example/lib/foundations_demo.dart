import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Foundations (#28): icons, typography, divider, watermark, density and
/// locale scopes, confirm/alert dialogs.
class FoundationsDemo extends StatelessWidget {
  const FoundationsDemo({super.key});

  @override
  Widget build(BuildContext context) {
    void noop() {}
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ThSpace.unit * 3,
      children: [
        const Wrap(
          spacing: ThSpace.unit * 3,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            ThIcon(LucideIcons.bookOpen, size: ThIconSize.sm),
            ThIcon(LucideIcons.bookOpen),
            ThIcon(LucideIcons.bookOpen, size: ThIconSize.lg, tone: ThIconTone.accent, label: 'Bài học'),
            ThIcon(LucideIcons.circleCheck, size: ThIconSize.lg, tone: ThIconTone.success),
          ],
        ),
        const ThHeading('Tiêu đề mục', level: 3),
        ThParagraph.rich([
          const TextSpan(text: 'Nhấn '),
          const ThTextRun('Ctrl', kbd: true).span(context),
          const TextSpan(text: ' + '),
          const ThTextRun('K', kbd: true).span(context),
          const TextSpan(text: ' để tìm '),
          const ThTextRun('bài học', mark: true).span(context),
          const TextSpan(text: '.'),
        ]),
        const ThTextRun('Mã lớp: 7A-2026', copyable: true),
        const ThParagraph(
          'Đoạn văn dài bị cắt sau hai dòng: học sinh đọc kỹ đề bài, gạch chân dữ kiện, rồi mới bắt đầu tính '
          'từng bước một cho đến khi ra đáp số cuối cùng.',
          maxLines: 2,
          expandable: true,
        ),
        const ThDivider(label: 'hoặc'),
        ThWatermark(
          child: ThCard(child: Text('Câu 1. Tính 12 × 8.', style: context.th.text.body)),
        ),
        ThThemeScope(
          density: ThDensity.compact,
          locale: ThLocale.en,
          child: Wrap(
            spacing: ThSpace.unit * 2,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              ThButton(label: 'Compact', onPressed: noop),
              const ThSpinner(),
            ],
          ),
        ),
        Builder(
          builder: (context) => Wrap(
            spacing: ThSpace.unit * 2,
            children: [
              ThButton(
                label: 'Xác nhận',
                variant: ThButtonVariant.secondary,
                onPressed: () => ThDialog.confirm(context, title: 'Xoá lớp 7A?', danger: true),
              ),
              ThButton(
                label: 'Thông báo',
                variant: ThButtonVariant.ghost,
                onPressed: () => ThDialog.alert(context, title: 'Đã lưu bài'),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
