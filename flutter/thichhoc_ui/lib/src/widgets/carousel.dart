import 'dart:async';

import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'icon_button.dart';

/// A row of slides shown one at a time, swiped through (a [PageView]).
/// React's `Carousel`. Spec: docs/components/carousel.md.
///
/// Autoplay pauses while a mouse is over it, while focus is inside it, after
/// the pause button, and never runs under reduced motion.
class ThCarousel extends StatefulWidget {
  const ThCarousel({
    required this.children,
    this.label,
    this.aspectRatio = 16 / 9,
    this.autoplay = false,
    this.interval = defaultInterval,
    bool? loop,
    this.dots = true,
    this.arrows = true,
    this.index,
    this.onChanged,
    super.key,
  }) : loop = loop ?? autoplay;

  /// One widget per slide.
  final List<Widget> children;

  /// Names the carousel; null = the theme's "Trình chiếu".
  final String? label;

  /// Width / height of the slides' track.
  final double aspectRatio;

  /// Advance every [interval].
  final bool autoplay;
  final Duration interval;

  /// Next on the last slide goes to the first. Defaults to [autoplay].
  final bool loop;

  /// The dots under the slides.
  final bool dots;

  /// The previous / next buttons over the slides' edges.
  final bool arrows;

  /// The slide shown; changing it moves the carousel.
  final int? index;

  /// The slide shown changed (swipe, arrows, dots, keyboard, autoplay).
  final ValueChanged<int>? onChanged;

  /// The contract's autoplay interval, the same as the web's `CAROUSEL_INTERVAL`.
  static const defaultInterval = Duration(seconds: 5);

  @override
  State<ThCarousel> createState() => _ThCarouselState();
}

class _ThCarouselState extends State<ThCarousel> {
  late int _current = _clamp(widget.index ?? 0);
  late final PageController _pages = PageController(initialPage: _current);
  Timer? _timer;
  bool _hovered = false;
  bool _focused = false;
  bool _paused = false;
  bool _reduceMotion = false;

  int get _count => widget.children.length;
  int _clamp(int i) => widget.children.isEmpty ? 0 : i.clamp(0, widget.children.length - 1);

  bool get _playing => widget.autoplay && !_paused && !_hovered && !_focused && !_reduceMotion && _count > 1;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduceMotion = context.th.reduceMotion;
    _schedule();
  }

  @override
  void didUpdateWidget(ThCarousel old) {
    super.didUpdateWidget(old);
    if (widget.index != null && widget.index != old.index && _clamp(widget.index!) != _current) {
      _go(_clamp(widget.index!));
    }
    _schedule();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _pages.dispose();
    super.dispose();
  }

  void _schedule() {
    _timer?.cancel();
    _timer = _playing ? Timer(widget.interval, _advance) : null;
  }

  void _advance() {
    if (!mounted) return;
    final next = _current + 1;
    if (next < _count) {
      _go(next);
    } else if (widget.loop) {
      _go(0);
    }
  }

  void _go(int index) {
    if (!_pages.hasClients) return;
    final duration = context.th.duration(ThMotion.durationSlow);
    if (duration == Duration.zero) {
      _pages.jumpToPage(index);
    } else {
      _pages.animateToPage(index, duration: duration, curve: ThMotion.easeStandard);
    }
  }

  void _previous() => _current > 0 ? _go(_current - 1) : (widget.loop ? _go(_count - 1) : null);
  void _next() => _current < _count - 1 ? _go(_current + 1) : (widget.loop ? _go(0) : null);

  void _set(VoidCallback change) {
    setState(change);
    _schedule();
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    if (key == LogicalKeyboardKey.arrowRight) {
      rtl ? _previous() : _next();
    } else if (key == LogicalKeyboardKey.arrowLeft) {
      rtl ? _next() : _previous();
    } else if (key == LogicalKeyboardKey.home) {
      _go(0);
    } else if (key == LogicalKeyboardKey.end) {
      _go(_count - 1);
    } else {
      return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final t = th.strings;
    final showPrevious = widget.arrows && _count > 1 && (widget.loop || _current > 0);
    final showNext = widget.arrows && _count > 1 && (widget.loop || _current < _count - 1);
    final track = AspectRatio(
      aspectRatio: widget.aspectRatio,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(ThRadius.lg),
        child: Stack(
          children: [
            Positioned.fill(
              child: Semantics(
                // Announced politely when moved by hand; quiet while autoplaying.
                liveRegion: !_playing,
                child: PageView.builder(
                  controller: _pages,
                  itemCount: _count,
                  onPageChanged: (i) {
                    _set(() => _current = i);
                    widget.onChanged?.call(i);
                  },
                  itemBuilder: (context, i) {
                    final hidden = i != _current;
                    return ExcludeFocus(
                      excluding: hidden,
                      child: ExcludeSemantics(
                        excluding: hidden,
                        child: Semantics(
                          container: true,
                          label: thFormat(t.slidePosition, {'index': i + 1, 'total': _count}),
                          child: widget.children[i],
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
            if (showPrevious)
              PositionedDirectional(
                start: Sp.x1,
                top: 0,
                bottom: 0,
                child: Center(
                  child: ThIconButton(
                    icon: ThIcons.chevronLeft,
                    label: t.previousSlide,
                    variant: ThIconButtonVariant.secondary,
                    size: ThIconButtonSize.sm,
                    onPressed: _previous,
                  ),
                ),
              ),
            if (showNext)
              PositionedDirectional(
                end: Sp.x1,
                top: 0,
                bottom: 0,
                child: Center(
                  child: ThIconButton(
                    icon: ThIcons.chevronRight,
                    label: t.nextSlide,
                    variant: ThIconButtonVariant.secondary,
                    size: ThIconButtonSize.sm,
                    onPressed: _next,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
    final controls = Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (widget.autoplay)
          ThIconButton(
            icon: _paused ? ThIcons.play : ThIcons.pause,
            label: _paused ? t.playAutoplay : t.pauseAutoplay,
            size: ThIconButtonSize.sm,
            onPressed: () => _set(() => _paused = !_paused),
          ),
        if (widget.dots && _count > 1)
          for (var i = 0; i < _count; i++)
            _Dot(current: i == _current, label: thFormat(t.goToSlide, {'index': i + 1}), onPressed: () => _go(i)),
      ],
    );
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: widget.label ?? t.carousel,
      child: MouseRegion(
        onEnter: (_) => _set(() => _hovered = true),
        onExit: (_) => _set(() => _hovered = false),
        child: Focus(
          canRequestFocus: false,
          skipTraversal: true,
          includeSemantics: false,
          onFocusChange: (f) => _set(() => _focused = f),
          onKeyEvent: _onKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [track, if (widget.autoplay || (widget.dots && _count > 1)) controls],
          ),
        ),
      ),
    );
  }
}

/// One dot: 8 drawn (the current one a 24-wide accent pill), a 44 target.
class _Dot extends StatelessWidget {
  const _Dot({required this.current, required this.label, required this.onPressed});

  final bool current;
  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Pressable(
      onPressed: onPressed,
      semantics: SemanticsProperties(button: true, label: label, selected: current),
      builder: (context, s) => SizedBox.square(
        dimension: ThSize.hit,
        child: Center(
          child: FocusRing(
            visible: s.focused,
            radius: ThRadius.pill,
            child: AnimatedContainer(
              duration: th.duration(ThMotion.durationFast),
              curve: ThMotion.easeStandard,
              width: current ? Sp.x6 : Sp.x2,
              height: Sp.x2,
              decoration: BoxDecoration(
                color: current ? th.colors.accent : (s.hovered ? th.colors.inkSoft : th.colors.ruleStrong),
                borderRadius: BorderRadius.circular(ThRadius.pill),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
