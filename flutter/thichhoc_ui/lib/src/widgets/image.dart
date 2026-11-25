import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'icon_button.dart';
import 'skeleton.dart';

/// How a [ThImage] fills its box.
enum ThImageFit {
  /// Fills the box, cropping what does not fit (the default).
  cover,

  /// Shows the whole picture, letterboxed on the ground.
  contain;

  BoxFit get _box => this == cover ? BoxFit.cover : BoxFit.contain;
}

/// One picture of a [ThImageGallery] or [ThImagePreview].
@immutable
class ThImageItem {
  const ThImageItem({required this.image, required this.alt});

  final ImageProvider image;

  /// The text alternative; it also names the viewer.
  final String alt;
}

/// A picture with a placeholder while it loads, a fallback when it fails,
/// and an optional viewer with zoom and rotate. React's `Image`. Spec:
/// docs/components/image.md.
class ThImage extends StatelessWidget {
  const ThImage({
    required this.image,
    required this.alt,
    this.width,
    this.height,
    this.aspectRatio,
    this.fit = ThImageFit.cover,
    this.shimmer = true,
    this.placeholder,
    this.fallback,
    this.preview = false,
    super.key,
  }) : _gallery = null,
       _galleryIndex = 0;

  const ThImage._inGallery(List<ThImageItem> this._gallery, this._galleryIndex, {required double size})
    : image = null,
      alt = '',
      width = size,
      height = size,
      aspectRatio = null,
      fit = ThImageFit.cover,
      shimmer = true,
      placeholder = null,
      fallback = null,
      preview = true;

  final ImageProvider? image;

  /// The text alternative. `''` marks a decorative picture (not with [preview]).
  final String alt;
  final double? width;
  final double? height;

  /// Reserves the box before the picture arrives (no layout jump).
  final double? aspectRatio;
  final ThImageFit fit;

  /// The ground shimmers while loading (a [ThSkeleton] block). React's
  /// `placeholder={true}`.
  final bool shimmer;

  /// A low-resolution picture shown while loading. React's `placeholder="…"`.
  final ImageProvider? placeholder;

  /// Shown when [image] fails; without it, an icon and "Không tải được ảnh".
  final ImageProvider? fallback;

  /// Opens [ThImagePreview] on tap, click or Enter.
  final bool preview;

  final List<ThImageItem>? _gallery;
  final int _galleryIndex;

  ImageProvider get _image => image ?? _gallery![_galleryIndex].image;
  String get _alt => _gallery?[_galleryIndex].alt ?? alt;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final alt = _alt;
    final picture = Image(
      image: _image,
      fit: fit._box,
      width: double.infinity,
      height: double.infinity,
      semanticLabel: alt.isEmpty || preview ? null : alt,
      excludeFromSemantics: alt.isEmpty || preview,
      frameBuilder: (context, child, frame, sync) {
        if (frame != null || sync) return child;
        if (placeholder case final p?) {
          return Image(
            image: p,
            fit: fit._box,
            width: double.infinity,
            height: double.infinity,
            excludeFromSemantics: true,
          );
        }
        return shimmer ? const _Shimmer() : const SizedBox.expand();
      },
      errorBuilder: (context, _, _) => fallback == null
          ? const _ErrorBox()
          : Image(
              image: fallback!,
              fit: fit._box,
              width: double.infinity,
              height: double.infinity,
              semanticLabel: alt.isEmpty || preview ? null : alt,
              excludeFromSemantics: alt.isEmpty || preview,
              errorBuilder: (context, _, _) => const _ErrorBox(),
            ),
    );
    Widget box = ClipRRect(
      borderRadius: BorderRadius.circular(ThRadius.md),
      child: ColoredBox(color: c.paperShade, child: picture),
    );
    if (preview) {
      final items = _gallery ?? [ThImageItem(image: _image, alt: alt)];
      final inner = box;
      box = Pressable(
        onPressed: () => ThImagePreview.show(context, images: items, index: _galleryIndex),
        label: thFormat(th.strings.openPreview, {'alt': alt}),
        mouseCursor: SystemMouseCursors.zoomIn,
        builder: (context, s) => FocusRing(
          visible: s.focused,
          radius: ThRadius.md,
          child: Stack(
            fit: StackFit.expand,
            children: [
              inner,
              if (s.hovered || s.focused)
                PositionedDirectional(
                  end: Sp.x2,
                  bottom: Sp.x2,
                  child: Container(
                    padding: const EdgeInsets.all(Sp.x1 * 1.5),
                    decoration: BoxDecoration(
                      color: c.paperCard,
                      shape: BoxShape.circle,
                      border: Border.all(color: c.rule, width: Th.border),
                    ),
                    child: Icon(ThIcons.expand, size: ThSize.iconSm, color: c.ink),
                  ),
                ),
            ],
          ),
        ),
      );
    }
    if (aspectRatio case final r?) box = AspectRatio(aspectRatio: r, child: box);
    if (width != null || height != null || aspectRatio == null) {
      box = SizedBox(
        width: width,
        height: height ?? (aspectRatio == null && width == null ? _defaultHeight : null),
        child: box,
      );
    }
    return box;
  }

  /// The box height when neither a size nor a ratio is given (a skeleton block's).
  static const _defaultHeight = Sp.x8 * 3;
}

class _Shimmer extends StatelessWidget {
  const _Shimmer();

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) =>
        ThSkeleton(shape: ThSkeletonShape.block, height: constraints.hasBoundedHeight ? constraints.maxHeight : null),
  );
}

class _ErrorBox extends StatelessWidget {
  const _ErrorBox();

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(Sp.x2),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          spacing: Sp.x1,
          children: [
            Icon(ThIcons.imageOff, size: ThSize.iconLg, color: th.colors.inkSoft),
            Flexible(
              child: Text(
                th.strings.imageError,
                textAlign: TextAlign.center,
                style: th.text.small.copyWith(color: th.colors.inkSoft),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Several pictures as a wrapping grid of square thumbnails (at least 24
/// units, 96, each); each opens [ThImagePreview] at itself, from where the
/// viewer steps through all of them. React's `ImageGallery`.
class ThImageGallery extends StatelessWidget {
  const ThImageGallery({required this.images, super.key});

  final List<ThImageItem> images;

  /// The smallest thumbnail side.
  static const minThumbnail = Sp.x8 * 3;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      const gap = Sp.x2;
      final width = constraints.maxWidth;
      final columns = ((width + gap) / (minThumbnail + gap)).floor().clamp(1, images.isEmpty ? 1 : images.length);
      final side = ((width - gap * (columns - 1)) / columns).floorToDouble();
      return Wrap(
        spacing: gap,
        runSpacing: gap,
        children: [for (var i = 0; i < images.length; i++) ThImage._inGallery(images, i, size: side)],
      );
    },
  );
}

/// The full-screen viewer: the picture fitted on a dark scrim; zoom (×1.5
/// between 1 and 4, pinch and trackpad too), rotate, reset; in a gallery,
/// previous / next and a counter. Keyboard: + / − zoom, R rotates, 0 resets,
/// ← / → step, Esc closes. React's `ImagePreview`.
abstract final class ThImagePreview {
  /// The largest zoom.
  static const maxScale = 4.0;

  /// One zoom step.
  static const zoomStep = 1.5;

  /// Opens the viewer on [images] at [index]; completes when it closes.
  static Future<void> show(BuildContext context, {required List<ThImageItem> images, int index = 0}) {
    final th = context.th;
    return showGeneralDialog<void>(
      context: context,
      barrierDismissible: true,
      barrierLabel: th.strings.close,
      barrierColor: th.colors.scrim.withValues(alpha: Th.viewerScrimOpacity),
      transitionDuration: th.duration(ThMotion.durationBase),
      pageBuilder: (context, _, _) => _Viewer(images: images, initial: index.clamp(0, images.length - 1)),
      transitionBuilder: (context, animation, _, child) => FadeTransition(
        opacity: CurvedAnimation(parent: animation, curve: ThMotion.easeStandard),
        child: child,
      ),
    );
  }
}

class _Viewer extends StatefulWidget {
  const _Viewer({required this.images, required this.initial});

  final List<ThImageItem> images;
  final int initial;

  @override
  State<_Viewer> createState() => _ViewerState();
}

class _ViewerState extends State<_Viewer> with SingleTickerProviderStateMixin {
  late int _index = widget.initial;
  int _turns = 0;
  final _transform = TransformationController();
  late final _animation = AnimationController(vsync: this);
  Animation<Matrix4>? _tween;
  final _viewport = GlobalKey();

  @override
  void initState() {
    super.initState();
    _animation.addListener(() {
      if (_tween case final t?) _transform.value = t.value;
    });
    _transform.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _animation.dispose();
    _transform.dispose();
    super.dispose();
  }

  double get _scale => _transform.value.getMaxScaleOnAxis();

  void _animateTo(Matrix4 target) {
    final duration = context.th.duration(ThMotion.durationBase);
    if (duration == Duration.zero) {
      _transform.value = target;
      return;
    }
    _tween = Matrix4Tween(
      begin: _transform.value.clone(),
      end: target,
    ).animate(CurvedAnimation(parent: _animation, curve: ThMotion.easeStandard));
    _animation
      ..duration = duration
      ..forward(from: 0);
  }

  void _zoom(double factor) {
    final target = (_scale * factor).clamp(1.0, ThImagePreview.maxScale);
    if (target == 1.0) {
      _animateTo(Matrix4.identity());
      return;
    }
    final f = target / _scale;
    final box = _viewport.currentContext?.findRenderObject() as RenderBox?;
    final centre = box == null ? Offset.zero : box.size.center(Offset.zero);
    final m = Matrix4.translationValues(centre.dx, centre.dy, 0)
      ..multiply(Matrix4.diagonal3Values(f, f, 1))
      ..multiply(Matrix4.translationValues(-centre.dx, -centre.dy, 0))
      ..multiply(_transform.value);
    _animateTo(m);
  }

  void _rotate(int by) => setState(() => _turns = (_turns + by) % 4);

  void _reset() {
    setState(() => _turns = 0);
    _animateTo(Matrix4.identity());
  }

  void _step(int by) {
    final next = _index + by;
    if (next < 0 || next >= widget.images.length) return;
    _animation.stop();
    setState(() {
      _index = next;
      _turns = 0;
      _transform.value = Matrix4.identity();
    });
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final t = th.strings;
    final item = widget.images[_index];
    final total = widget.images.length;
    final scale = _scale;
    final zoomedIn = scale > 1.001;
    final canZoomIn = scale < ThImagePreview.maxScale - .001;
    final changed = zoomedIn || _turns != 0;
    final safe = MediaQuery.paddingOf(context);
    final pad = EdgeInsets.fromLTRB(
      ThSpace.gutter + safe.left,
      ThSpace.gutter + ThSize.hit + safe.top,
      ThSpace.gutter + safe.right,
      ThSpace.gutter * 2 + ThSize.hit + safe.bottom,
    );
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.equal, shift: true): () => _zoom(ThImagePreview.zoomStep),
        const SingleActivator(LogicalKeyboardKey.equal): () => _zoom(ThImagePreview.zoomStep),
        const SingleActivator(LogicalKeyboardKey.add): () => _zoom(ThImagePreview.zoomStep),
        const SingleActivator(LogicalKeyboardKey.numpadAdd): () => _zoom(ThImagePreview.zoomStep),
        const SingleActivator(LogicalKeyboardKey.minus): () => _zoom(1 / ThImagePreview.zoomStep),
        const SingleActivator(LogicalKeyboardKey.numpadSubtract): () => _zoom(1 / ThImagePreview.zoomStep),
        const SingleActivator(LogicalKeyboardKey.keyR): () => _rotate(1),
        const SingleActivator(LogicalKeyboardKey.digit0): _reset,
        const SingleActivator(LogicalKeyboardKey.arrowLeft): () => _step(-1),
        const SingleActivator(LogicalKeyboardKey.arrowRight): () => _step(1),
        const SingleActivator(LogicalKeyboardKey.escape): () => Navigator.of(context).maybePop(),
      },
      child: FocusScope(
        autofocus: true,
        child: m.Material(
          type: m.MaterialType.transparency,
          child: Semantics(
            scopesRoute: true,
            namesRoute: true,
            explicitChildNodes: true,
            label: item.alt,
            child: Stack(
              children: [
                Positioned.fill(
                  key: _viewport,
                  child: InteractiveViewer(
                    transformationController: _transform,
                    maxScale: ThImagePreview.maxScale,
                    child: Padding(
                      padding: pad,
                      child: Center(
                        child: RotatedBox(
                          quarterTurns: _turns,
                          child: Image(image: item.image, fit: BoxFit.contain, semanticLabel: item.alt),
                        ),
                      ),
                    ),
                  ),
                ),
                PositionedDirectional(
                  top: Sp.x2 + safe.top,
                  end: Sp.x2,
                  child: ThIconButton(
                    icon: ThIcons.close,
                    label: t.close,
                    variant: ThIconButtonVariant.secondary,
                    onPressed: () => Navigator.of(context).maybePop(),
                  ),
                ),
                if (total > 1) ...[
                  PositionedDirectional(
                    start: Sp.x2,
                    top: 0,
                    bottom: 0,
                    child: Center(
                      child: ThIconButton(
                        icon: ThIcons.chevronLeft,
                        label: t.previousImage,
                        variant: ThIconButtonVariant.secondary,
                        onPressed: _index > 0 ? () => _step(-1) : null,
                      ),
                    ),
                  ),
                  PositionedDirectional(
                    end: Sp.x2,
                    top: 0,
                    bottom: 0,
                    child: Center(
                      child: ThIconButton(
                        icon: ThIcons.chevronRight,
                        label: t.nextImage,
                        variant: ThIconButtonVariant.secondary,
                        onPressed: _index < total - 1 ? () => _step(1) : null,
                      ),
                    ),
                  ),
                ],
                Positioned(
                  left: 0,
                  right: 0,
                  bottom: ThSpace.gutter + safe.bottom,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    spacing: Sp.x2,
                    children: [
                      if (total > 1)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x1),
                          decoration: BoxDecoration(
                            color: th.colors.paperCard,
                            borderRadius: BorderRadius.circular(ThRadius.pill),
                          ),
                          child: Text(
                            thFormat(t.imagePosition, {'index': _index + 1, 'total': total}),
                            style: th.text.small.copyWith(color: th.colors.ink),
                          ),
                        ),
                      Wrap(
                        alignment: WrapAlignment.center,
                        spacing: Sp.x2,
                        children: [
                          ThIconButton(
                            icon: ThIcons.zoomOut,
                            label: t.zoomOut,
                            variant: ThIconButtonVariant.secondary,
                            onPressed: zoomedIn ? () => _zoom(1 / ThImagePreview.zoomStep) : null,
                          ),
                          ThIconButton(
                            icon: ThIcons.zoomIn,
                            label: t.zoomIn,
                            variant: ThIconButtonVariant.secondary,
                            onPressed: canZoomIn ? () => _zoom(ThImagePreview.zoomStep) : null,
                          ),
                          ThIconButton(
                            icon: ThIcons.rotateLeft,
                            label: t.rotateLeft,
                            variant: ThIconButtonVariant.secondary,
                            onPressed: () => _rotate(3),
                          ),
                          ThIconButton(
                            icon: ThIcons.rotateRight,
                            label: t.rotateRight,
                            variant: ThIconButtonVariant.secondary,
                            onPressed: () => _rotate(1),
                          ),
                          ThIconButton(
                            icon: ThIcons.resetView,
                            label: t.resetView,
                            variant: ThIconButtonVariant.secondary,
                            onPressed: changed ? _reset : null,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
