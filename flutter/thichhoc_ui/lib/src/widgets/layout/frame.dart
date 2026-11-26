import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../tokens.g.dart';

/// The gap scale of every layout widget, from the space scale: `xs` 8 ·
/// `sm` 12 · `md` 16 · `lg` 24 · `xl` 40 — the same steps as React's `Gap`
/// and `.th-stack--*` in @thichhoc-org/css.
enum ThGap {
  /// 0.
  none(0),

  /// 8.
  xs(Sp.x2),

  /// 12.
  sm(Sp.x3),

  /// 16.
  md(Sp.x4),

  /// 24.
  lg(Sp.x6),

  /// 40.
  xl(Sp.x10);

  const ThGap(this.value);

  /// The gap in logical pixels.
  final double value;
}

/// The breakpoint ranges of tokens.json, mobile first: [base] is every width
/// below `sm`. React's `GridBreakpoint` has the same names.
enum ThScreen {
  /// Below [ThBreakpoint.sm]: phones.
  base,

  /// From [ThBreakpoint.sm].
  sm,

  /// From [ThBreakpoint.md].
  md,

  /// From [ThBreakpoint.lg].
  lg,

  /// From [ThBreakpoint.xl].
  xl;

  /// The range [width] falls in.
  static ThScreen of(double width) {
    if (width >= ThBreakpoint.xl) return xl;
    if (width >= ThBreakpoint.lg) return lg;
    if (width >= ThBreakpoint.md) return md;
    if (width >= ThBreakpoint.sm) return sm;
    return base;
  }

  /// The range of the window (`MediaQuery` width), as a CSS media query sees it.
  static ThScreen ofContext(BuildContext context) => of(MediaQuery.sizeOf(context).width);
}

/// The one page gutter for a window [width] wide: [ThSpace.gutter] on phones,
/// [ThSpace.gutterWide] from `sm`. The shell header, the content frame and
/// the footer all use it, so every page's content edge lines up with the
/// header logo.
double thPageGutter(double width) => width < ThBreakpoint.sm ? ThSpace.gutter : ThSpace.gutterWide;

/// Content widths of [ThFrame] and [ThAppShell].
enum ThFrameWidth {
  /// [ThSize.pageWidth]: matches the header and footer (hubs, lists, dashboards).
  page(ThSize.pageWidth),

  /// [ThSize.readerWidth]: the measure for one long run of text, centred.
  reader(ThSize.readerWidth),

  /// [ThSize.appWidth]: a phone-first screen on a wide display, centred.
  app(ThSize.appWidth);

  const ThFrameWidth(this.maxWidth);

  /// The frame's max width, gutters included (as CSS `max-width` with
  /// `box-sizing: border-box`).
  final double maxWidth;
}

/// The page frame: centred, capped at [width], padded by the page gutter of
/// the window's width. React: `frameClass(width)`.
class ThFrame extends StatelessWidget {
  const ThFrame({required this.child, this.width = ThFrameWidth.page, super.key});

  final ThFrameWidth width;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final gutter = thPageGutter(MediaQuery.sizeOf(context).width);
    return Align(
      alignment: AlignmentDirectional.topCenter,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: width.maxWidth),
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: gutter),
          child: SizedBox(width: double.infinity, child: child),
        ),
      ),
    );
  }
}
