import 'dart:typed_data';

import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Overlays and media (#34): tooltip, popover (click and hover), a tour,
/// carousel, image (error, preview, gallery) and the QR code with the daisy.
class OverlaysMediaDemo extends StatefulWidget {
  const OverlaysMediaDemo({super.key});

  @override
  State<OverlaysMediaDemo> createState() => _OverlaysMediaDemoState();
}

class _OverlaysMediaDemoState extends State<OverlaysMediaDemo> {
  final _copyKey = GlobalKey();
  final _qrKey = GlobalKey();
  bool _expired = false;

  /// Pictures drawn in code (no assets, no network): token colours in bands.
  static final _pictures = [
    for (final (a, b) in [
      (ThColors.light.accent, ThColors.light.accentSoft),
      (ThColors.light.success, ThColors.light.successSoft),
      (ThColors.light.warning, ThColors.light.warningSoft),
      (ThColors.light.leaf, ThColors.light.pollen),
    ])
      MemoryImage(_bands(a, b)),
  ];

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    Widget button(String label, VoidCallback onPressed) =>
        ThButton(label: label, variant: ThButtonVariant.secondary, size: ThButtonSize.sm, onPressed: onPressed);
    return ThStack(
      gap: ThGap.lg,
      children: [
        ThCluster(
          gap: ThGap.xs,
          align: ThClusterAlign.center,
          children: [
            ThIconButton(
              key: _copyKey,
              icon: LucideIcons.copy,
              label: 'Sao chép liên kết',
              variant: ThIconButtonVariant.secondary,
              onPressed: () {},
            ),
            ThPopover(
              title: 'Điểm chuyên cần',
              content: const Text('Tính trên số buổi có mặt, trừ buổi nghỉ có phép.'),
              builder: (context, open) => button('Popover', open),
            ),
            ThPopover(
              label: 'Thẻ học sinh',
              trigger: ThPopoverTrigger.hover,
              content: const Text('Nguyễn Lan Anh · Lớp 7A'),
              builder: (context, open) => button('Hover', open),
            ),
            button(
              'Hướng dẫn',
              () => ThTour.show(
                context,
                steps: [
                  ThTourStep(target: _copyKey, title: 'Chia sẻ lớp', body: 'Sao chép liên kết để mời học sinh.'),
                  ThTourStep(
                    target: _qrKey,
                    title: 'Hoặc quét mã',
                    body: 'Học sinh quét mã này bằng điện thoại.',
                    side: ThPopupSide.top,
                  ),
                  const ThTourStep(title: 'Xong rồi!', body: 'Xem lại hướng dẫn trong phần Trợ giúp.'),
                ],
              ),
            ),
          ],
        ),
        ThCarousel(
          label: 'Hoạt động của lớp',
          children: [
            for (final (i, name) in ['Dã ngoại', 'Hội thi Toán', 'Văn nghệ'].indexed)
              Stack(
                fit: StackFit.expand,
                children: [
                  Image(image: _pictures[i], fit: BoxFit.cover, excludeFromSemantics: true),
                  Align(
                    alignment: AlignmentDirectional.bottomStart,
                    child: Container(
                      margin: const EdgeInsets.all(ThSpace.unit * 3),
                      padding: const EdgeInsets.symmetric(horizontal: ThSpace.unit * 3, vertical: ThSpace.unit),
                      decoration: BoxDecoration(
                        color: th.colors.paperCard,
                        borderRadius: BorderRadius.circular(ThRadius.pill),
                      ),
                      child: Text(name, style: th.text.label),
                    ),
                  ),
                ],
              ),
          ],
        ),
        ThCluster(
          gap: ThGap.sm,
          children: [
            ThImage(image: _pictures[0], alt: 'Lớp 7A đi dã ngoại', width: 160, aspectRatio: 4 / 3, preview: true),
            ThImage(image: MemoryImage(Uint8List(4)), alt: 'Ảnh hỏng', width: 160, aspectRatio: 4 / 3),
          ],
        ),
        ThImageGallery(
          images: [for (final (i, p) in _pictures.indexed) ThImageItem(image: p, alt: 'Ảnh ${i + 1}')],
        ),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: ThQRCode(
            key: _qrKey,
            value: 'https://thichhoc.com/lop/7a',
            status: _expired ? ThQRStatus.expired : ThQRStatus.active,
            onRefresh: () => setState(() => _expired = false),
          ),
        ),
        ThCluster(
          gap: ThGap.xs,
          children: [
            button('Hết hạn', () => setState(() => _expired = true)),
            button('Tải PNG', () async {
              final png = await ThQRCode.png('https://thichhoc.com/lop/7a');
              if (context.mounted) ThToast.show(context, message: 'PNG ${png.length ~/ 1024} KB');
            }),
          ],
        ),
      ],
    );
  }
}

/// A 64 × 48 BMP: [a] on the left half, [b] on the right.
Uint8List _bands(Color a, Color b) {
  const w = 64, h = 48;
  const row = w * 3; // 192, already a multiple of 4
  const size = 54 + row * h;
  final d = ByteData(size)
    ..setUint8(0, 0x42)
    ..setUint8(1, 0x4D)
    ..setUint32(2, size, Endian.little)
    ..setUint32(10, 54, Endian.little)
    ..setUint32(14, 40, Endian.little)
    ..setInt32(18, w, Endian.little)
    ..setInt32(22, h, Endian.little)
    ..setUint16(26, 1, Endian.little)
    ..setUint16(28, 24, Endian.little);
  int ch(double v) => (v * 255).round();
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      final c = x < w / 2 ? a : b;
      final o = 54 + y * row + x * 3;
      d
        ..setUint8(o, ch(c.b))
        ..setUint8(o + 1, ch(c.g))
        ..setUint8(o + 2, ch(c.r));
    }
  }
  return d.buffer.asUint8List();
}
