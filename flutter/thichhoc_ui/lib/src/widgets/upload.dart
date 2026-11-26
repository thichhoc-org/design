import 'dart:math' as math;

import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'button.dart';
import 'progress.dart';

/// How a [ThUpload] offers to choose files.
enum ThUploadVariant {
  /// A button (and a camera button), the file list under it.
  button,

  /// A large dashed zone, the file list under it.
  dropzone,

  /// A grid of square picture tiles ending in an add tile.
  pictureCard,
}

/// Where a [ThUploadFile] stands. The app sets it as its upload runs.
enum ThUploadStatus {
  /// Still sending; [ThUploadFile.progress] shows how far.
  uploading,

  /// Sent.
  done,

  /// Failed; [ThUploadFile.error] says why, retry is offered.
  error,
}

/// One file in a [ThUpload]'s list — React's `UploadFile`.
@immutable
class ThUploadFile {
  const ThUploadFile({
    required this.id,
    required this.name,
    this.size,
    this.status = ThUploadStatus.done,
    this.progress,
    this.error,
    this.url,
    this.thumbnail,
  });

  final String id;
  final String name;

  /// Bytes.
  final int? size;
  final ThUploadStatus status;

  /// 0–100 while uploading; null = unknown (an indeterminate bar).
  final double? progress;

  /// Why it failed (shown instead of strings `uploadFailed`).
  final String? error;

  /// Where the uploaded file lives (the app opens it).
  final String? url;

  /// The picture shown on a picture card.
  final ImageProvider? thumbnail;

  ThUploadFile copyWith({ThUploadStatus? status, double? progress, String? error, String? url}) => ThUploadFile(
    id: id,
    name: name,
    size: size,
    status: status ?? this.status,
    progress: progress ?? this.progress,
    error: error ?? this.error,
    url: url ?? this.url,
    thumbnail: thumbnail,
  );

  @override
  bool operator ==(Object other) =>
      other is ThUploadFile &&
      other.id == id &&
      other.name == name &&
      other.size == size &&
      other.status == status &&
      other.progress == progress &&
      other.error == error &&
      other.url == url &&
      other.thumbnail == thumbnail;

  @override
  int get hashCode => Object.hash(id, name, size, status, progress, error, url, thumbnail);
}

/// Choosing files to send and the list of chosen files — React's `Upload`.
/// Spec: docs/components/upload.md.
///
/// **Uploading stays in the app.** Flutter has no file picker of its own:
/// [onPick] opens the app's (`file_picker`, `image_picker`), checks each file
/// with [ThUpload.validate], adds it to [files] as uploading and updates its
/// status and progress; [onCamera] opens the camera. [accept], [maxSize] and
/// [maxCount] describe the limits: the add controls hide at [maxCount].
class ThUpload extends StatelessWidget {
  const ThUpload({
    required this.label,
    required this.files,
    required this.onPick,
    this.variant = ThUploadVariant.button,
    this.onCamera,
    this.onRetry,
    this.onRemove,
    this.accept,
    this.maxSize,
    this.maxCount,
    this.hideLabel = false,
    this.hint,
    this.error,
    this.enabled = true,
    super.key,
  });

  final String label;
  final List<ThUploadFile> files;

  /// Opens the app's file picker; null hides the add controls.
  final VoidCallback? onPick;
  final ThUploadVariant variant;

  /// Opens the camera (phones); null hides the camera button.
  final VoidCallback? onCamera;
  final ValueChanged<ThUploadFile>? onRetry;
  final ValueChanged<ThUploadFile>? onRemove;

  /// As the web's `accept`: `"image/*,.pdf"`. Used by [validate].
  final String? accept;

  /// Bytes.
  final int? maxSize;
  final int? maxCount;
  final bool hideLabel;
  final String? hint;
  final String? error;
  final bool enabled;

  /// [bytes] as people read it: "512 B", "1,2 MB" ([ThLocale.vi]) or
  /// "1.2 MB" (en) — one decimal under 10, none from 10 up. The same rules
  /// as the web's `formatFileSize`.
  static String formatSize(int bytes, ThLocale locale) {
    if (bytes < 1024) return '$bytes B';
    const units = ['KB', 'MB', 'GB', 'TB'];
    var value = bytes / 1024;
    var unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit++;
    }
    // One decimal under 10 (a trailing ",0" dropped), none from 10; no
    // digit grouping ("1023 KB").
    var text = double.parse(value.toStringAsFixed(1)) < 10 ? value.toStringAsFixed(1) : value.toStringAsFixed(0);
    if (text.endsWith('.0')) text = text.substring(0, text.length - 2);
    if (locale == ThLocale.vi) text = text.replaceAll('.', ',');
    return '$text ${units[unit]}';
  }

  /// Why a file [name] of [size] bytes cannot be added — null when it can.
  /// [count] is how many files the list would hold with it. Checks
  /// [maxCount] (strings `tooManyFiles`), [accept] (`fileTypeRejected`) and
  /// [maxSize] (`fileTooLarge`), in that order.
  static String? validate({
    required String name,
    required int size,
    required ThStrings strings,
    ThLocale locale = ThLocale.vi,
    String? accept,
    int? maxSize,
    int count = 1,
    int? maxCount,
  }) {
    if (maxCount != null && count > maxCount) return thFormat(strings.tooManyFiles, {'max': maxCount});
    if (accept != null && accept.trim().isNotEmpty && !accepts(accept, name)) {
      return thFormat(strings.fileTypeRejected, {'name': name});
    }
    if (maxSize != null && size > maxSize) {
      return thFormat(strings.fileTooLarge, {'name': name, 'max': formatSize(maxSize, locale)});
    }
    return null;
  }

  /// Whether a file called [name] matches [accept] (extensions `.pdf`,
  /// wildcards `image/*`, or types `application/pdf`), judged by its
  /// extension.
  static bool accepts(String accept, String name) {
    final dot = name.lastIndexOf('.');
    final ext = dot < 0 ? '' : name.substring(dot + 1).toLowerCase();
    for (final raw in accept.split(',')) {
      final token = raw.trim().toLowerCase();
      if (token.isEmpty) continue;
      if (token.startsWith('.')) {
        if (token.substring(1) == ext) return true;
      } else if (token.endsWith('/*')) {
        if (_families[token.substring(0, token.length - 2)]?.contains(ext) ?? false) return true;
      } else if (token.contains('/')) {
        final sub = token.substring(token.indexOf('/') + 1);
        if (sub == ext || (_types[token]?.contains(ext) ?? false)) return true;
      }
    }
    return false;
  }

  static const _families = {
    'image': {'png', 'jpg', 'jpeg', 'gif', 'webp', 'heic', 'heif', 'svg', 'avif', 'bmp'},
    'video': {'mp4', 'mov', 'webm', 'mkv', 'avi', 'm4v'},
    'audio': {'mp3', 'wav', 'm4a', 'ogg', 'aac', 'flac'},
  };

  static const _types = {
    'image/jpeg': {'jpg', 'jpeg'},
    'image/svg+xml': {'svg'},
    'text/plain': {'txt'},
    'application/msword': {'doc'},
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {'docx'},
    'application/vnd.ms-excel': {'xls'},
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {'xlsx'},
    'application/vnd.ms-powerpoint': {'ppt'},
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': {'pptx'},
  };

  bool get _full => maxCount != null && files.length >= maxCount!;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final s = th.strings;
    final pick = enabled && !_full ? onPick : null;
    final camera = enabled && !_full ? onCamera : null;
    final cameraButton = camera == null
        ? null
        : ThButton(
            label: s.takePhoto,
            variant: ThButtonVariant.ghost,
            leading: const Icon(ThIcons.camera),
            onPressed: camera,
          );

    final Widget body = switch (variant) {
      ThUploadVariant.button => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x3,
        children: [
          if (onPick != null && !_full)
            Wrap(
              spacing: Sp.x2,
              runSpacing: Sp.x2,
              children: [
                ThButton(
                  label: s.upload,
                  variant: ThButtonVariant.secondary,
                  leading: const Icon(ThIcons.upload),
                  onPressed: pick,
                ),
                ?cameraButton,
              ],
            ),
          if (files.isNotEmpty) _FileList(files: files, onRetry: onRetry, onRemove: enabled ? onRemove : null),
        ],
      ),
      ThUploadVariant.dropzone => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: Sp.x3,
        children: [
          if (onPick != null && !_full) _DropZone(label: label, hint: hint, onPressed: pick),
          if (cameraButton != null) Align(alignment: AlignmentDirectional.centerStart, child: cameraButton),
          if (files.isNotEmpty) _FileList(files: files, onRetry: onRetry, onRemove: enabled ? onRemove : null),
        ],
      ),
      ThUploadVariant.pictureCard => Wrap(
        spacing: Sp.x2,
        runSpacing: Sp.x2,
        children: [
          for (final f in files) _PictureTile(file: f, onRetry: onRetry, onRemove: enabled ? onRemove : null),
          if (onPick != null && !_full) _AddTile(label: s.addFile, onPressed: pick),
          if (camera != null) _AddTile(label: s.takePhoto, icon: ThIcons.camera, onPressed: camera),
        ],
      ),
    };

    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: hideLabel ? label : null,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (!hideLabel) FieldLabel(label),
          body,
          FieldBelow(hint: variant == ThUploadVariant.dropzone ? null : hint, error: error),
        ],
      ),
    );
  }
}

/// The status line of a file, as read and shown.
String _statusText(ThStrings s, ThUploadFile f) => switch (f.status) {
  ThUploadStatus.uploading => s.uploading,
  ThUploadStatus.done => s.uploaded,
  ThUploadStatus.error => f.error ?? s.uploadFailed,
};

class _FileList extends StatelessWidget {
  const _FileList({required this.files, required this.onRetry, required this.onRemove});

  final List<ThUploadFile> files;
  final ValueChanged<ThUploadFile>? onRetry;
  final ValueChanged<ThUploadFile>? onRemove;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    mainAxisSize: MainAxisSize.min,
    children: [for (final f in files) _FileRow(file: f, onRetry: onRetry, onRemove: onRemove)],
  );
}

class _FileRow extends StatelessWidget {
  const _FileRow({required this.file, required this.onRetry, required this.onRemove});

  final ThUploadFile file;
  final ValueChanged<ThUploadFile>? onRetry;
  final ValueChanged<ThUploadFile>? onRemove;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final f = file;
    final failed = f.status == ThUploadStatus.error;
    final size = f.size == null ? null : ThUpload.formatSize(f.size!, th.locale);
    final retry = onRetry;
    final remove = onRemove;
    return ConstrainedBox(
      constraints: const BoxConstraints(minHeight: ThSize.hit),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: Sp.x1),
        child: Row(
          spacing: Sp.x3,
          children: [
            Icon(ThIcons.file, size: ThSize.icon, color: failed ? c.danger : c.inkSoft),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                spacing: Sp.x1,
                children: [
                  Row(
                    spacing: Sp.x2,
                    children: [
                      Expanded(
                        child: Text(
                          f.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: th.text.body.copyWith(color: failed ? c.danger : c.ink),
                        ),
                      ),
                      if (size != null && !failed) Text(size, style: th.text.small.copyWith(color: c.inkFaint)),
                    ],
                  ),
                  Semantics(
                    liveRegion: true,
                    child: switch (f.status) {
                      ThUploadStatus.uploading => ThProgress(
                        value: f.progress,
                        size: ThProgressSize.sm,
                        label: '${s.uploading} ${f.name}',
                      ),
                      ThUploadStatus.error => Text(
                        _statusText(s, f),
                        style: th.text.small.copyWith(color: c.danger),
                      ),
                      ThUploadStatus.done => Semantics(label: s.uploaded, child: const SizedBox.shrink()),
                    },
                  ),
                ],
              ),
            ),
            if (failed && retry != null)
              FieldIconButton(icon: ThIcons.retry, label: s.retry, onPressed: () => retry(f)),
            if (remove != null)
              FieldIconButton(
                icon: ThIcons.close,
                label: thFormat(s.removeFile, {'name': f.name}),
                onPressed: () => remove(f),
              ),
          ],
        ),
      ),
    );
  }
}

/// The dashed zone: one button opening the picker.
class _DropZone extends StatelessWidget {
  const _DropZone({required this.label, required this.hint, required this.onPressed});

  final String label;
  final String? hint;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    return Pressable(
      onPressed: onPressed,
      semantics: SemanticsProperties(button: true, label: '${s.dropFiles}, ${s.orChooseFile}', hint: hint),
      builder: (context, st) {
        final hot = st.enabled && (st.hovered || st.pressed);
        return Opacity(
          opacity: st.enabled ? 1 : Th.disabledOpacity,
          child: FocusRing(
            visible: st.focused,
            radius: ThRadius.lg,
            child: CustomPaint(
              foregroundPainter: _DashedBorder(color: hot ? c.accent : c.ruleStrong, radius: ThRadius.lg),
              child: AnimatedContainer(
                duration: th.duration(ThMotion.durationFast),
                padding: const EdgeInsets.symmetric(horizontal: Sp.x4, vertical: Sp.x6),
                decoration: BoxDecoration(
                  color: hot ? c.accentSoft : c.paperCard,
                  borderRadius: BorderRadius.circular(ThRadius.lg),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  spacing: Sp.x1,
                  children: [
                    Icon(ThIcons.cloudUpload, size: ThSize.iconLg, color: c.accent),
                    Text(s.dropFiles, textAlign: TextAlign.center, style: th.text.label.copyWith(color: c.ink)),
                    Text(
                      s.orChooseFile,
                      textAlign: TextAlign.center,
                      style: th.text.small.copyWith(color: c.inkSoft),
                    ),
                    if (hint case final h?)
                      Text(h, textAlign: TextAlign.center, style: th.text.small.copyWith(color: c.inkFaint)),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

/// Side of a picture tile: 24 space units (96).
const double _tile = ThSpace.unit * 24;

class _PictureTile extends StatelessWidget {
  const _PictureTile({required this.file, required this.onRetry, required this.onRemove});

  final ThUploadFile file;
  final ValueChanged<ThUploadFile>? onRetry;
  final ValueChanged<ThUploadFile>? onRemove;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final f = file;
    final retry = onRetry;
    final remove = onRemove;
    final thumb = f.thumbnail;
    final Widget picture = thumb != null
        ? Image(image: thumb, fit: BoxFit.cover, semanticLabel: f.name, width: _tile, height: _tile)
        : Padding(
            padding: const EdgeInsets.all(Sp.x2),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              spacing: Sp.x1,
              children: [
                Icon(ThIcons.file, size: ThSize.iconLg, color: c.inkSoft),
                Text(
                  f.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: th.text.caption.copyWith(color: c.inkSoft),
                ),
              ],
            ),
          );
    final veil = c.paper.withValues(alpha: Th.veilOpacity);
    return Semantics(
      container: true,
      label: '${f.name}, ${_statusText(s, f)}',
      liveRegion: f.status != ThUploadStatus.done,
      child: SizedBox.square(
        dimension: _tile,
        child: Stack(
          children: [
            Positioned.fill(
              child: Container(
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: c.paperShade,
                  borderRadius: BorderRadius.circular(ThRadius.md),
                  border: Border.all(color: f.status == ThUploadStatus.error ? c.danger : c.rule, width: Th.border),
                ),
                child: ExcludeSemantics(child: picture),
              ),
            ),
            if (f.status == ThUploadStatus.uploading)
              Positioned.fill(
                child: DecoratedBox(
                  decoration: BoxDecoration(color: veil, borderRadius: BorderRadius.circular(ThRadius.md)),
                  child: Center(
                    child: ThProgress(
                      type: ThProgressType.circle,
                      size: ThProgressSize.sm,
                      value: f.progress,
                      label: '${s.uploading} ${f.name}',
                    ),
                  ),
                ),
              ),
            if (f.status == ThUploadStatus.error)
              Positioned.fill(
                child: DecoratedBox(
                  decoration: BoxDecoration(color: veil, borderRadius: BorderRadius.circular(ThRadius.md)),
                  child: Center(
                    child: retry == null
                        ? Icon(ThIcons.danger, size: ThSize.iconLg, color: c.danger)
                        : FieldIconButton(icon: ThIcons.retry, label: s.retry, onPressed: () => retry(f)),
                  ),
                ),
              ),
            if (remove != null)
              PositionedDirectional(
                top: Sp.x1,
                end: Sp.x1,
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: c.paperCard,
                    borderRadius: BorderRadius.circular(ThRadius.sm),
                    boxShadow: thShadow(1, dark: th.isDark),
                  ),
                  child: FieldIconButton(
                    icon: ThIcons.close,
                    label: thFormat(s.removeFile, {'name': f.name}),
                    onPressed: () => remove(f),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// The add tile of a picture-card upload (and its camera tile).
class _AddTile extends StatelessWidget {
  const _AddTile({required this.label, required this.onPressed, this.icon = ThIcons.imagePlus});

  final String label;
  final IconData icon;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Pressable(
      onPressed: onPressed,
      label: label,
      builder: (context, s) {
        final hot = s.enabled && (s.hovered || s.pressed);
        return Opacity(
          opacity: s.enabled ? 1 : Th.disabledOpacity,
          child: FocusRing(
            visible: s.focused,
            radius: ThRadius.md,
            child: CustomPaint(
              foregroundPainter: _DashedBorder(color: hot ? c.accent : c.ruleStrong, radius: ThRadius.md),
              child: Container(
                width: _tile,
                height: _tile,
                decoration: BoxDecoration(
                  color: hot ? c.accentSoft : c.paperCard,
                  borderRadius: BorderRadius.circular(ThRadius.md),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  spacing: Sp.x1,
                  children: [
                    Icon(icon, size: ThSize.iconLg, color: c.accent),
                    Text(label, textAlign: TextAlign.center, style: th.text.small.copyWith(color: c.inkSoft)),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

/// A dashed rounded border (the drop zone and the add tile).
class _DashedBorder extends CustomPainter {
  _DashedBorder({required this.color, required this.radius});

  final Color color;
  final double radius;

  /// Dash and gap lengths, in space units.
  static const _dash = ThSpace.unit * 1.5;
  static const _gap = ThSpace.unit;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = (Offset.zero & size).deflate(Th.border / 2);
    final path = Path()..addRRect(RRect.fromRectAndRadius(rect, Radius.circular(radius)));
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = Th.border;
    for (final metric in path.computeMetrics()) {
      var at = 0.0;
      while (at < metric.length) {
        canvas.drawPath(metric.extractPath(at, math.min(at + _dash, metric.length)), paint);
        at += _dash + _gap;
      }
    }
  }

  @override
  bool shouldRepaint(_DashedBorder old) => old.color != color || old.radius != radius;
}
