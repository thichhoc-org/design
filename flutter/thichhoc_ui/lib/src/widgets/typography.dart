import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'icon_button.dart';
import 'toast.dart';

/// A step of the type scale for headings.
enum ThHeadingSize {
  /// Hero headline, one per page.
  display,

  /// Page title.
  h1,

  /// Section title.
  h2,

  /// Sub-section.
  h3,

  /// Card, dialog and deep-outline titles.
  title,
}

/// A body step of the type scale.
enum ThTextSize {
  /// The paragraph under a page title.
  lead,

  /// Default UI text.
  body,

  /// Long-form text in a reading column.
  reading,

  /// Labels.
  label,

  /// Helper text, metadata.
  small,

  /// Captions, timestamps.
  caption,
}

/// Text colours. React's `"default"` is [normal] here (`default` is a Dart
/// keyword).
enum ThTextTone {
  /// [ThTextRun]: the ambient colour; [ThParagraph]: ink-soft.
  normal,

  /// ink-faint: secondary text.
  muted,

  /// accent.
  accent,

  /// success.
  success,

  /// warning.
  warning,

  /// danger.
  danger,
}

/// Inline code and keycaps are set a notch under the text around them.
const double _codeScale = .9;

TextStyle _sizeStyle(ThTextStyles t, ThTextSize size) => switch (size) {
  ThTextSize.lead => t.lead,
  ThTextSize.body => t.body,
  ThTextSize.reading => t.reading,
  ThTextSize.label => t.label,
  ThTextSize.small => t.small,
  ThTextSize.caption => t.caption,
};

Color? _toneColor(ThColors c, ThTextTone tone) => switch (tone) {
  ThTextTone.normal => null,
  ThTextTone.muted => c.inkFaint,
  ThTextTone.accent => c.accent,
  ThTextTone.success => c.success,
  ThTextTone.warning => c.warning,
  ThTextTone.danger => c.danger,
};

/// A heading on the type scale, marked as a header for screen readers.
///
/// [level] is the outline level (1–6); the look follows it (h4–h6 use
/// `title`) unless [size] says otherwise.
class ThHeading extends StatelessWidget {
  const ThHeading(this.text, {this.level = 2, this.size, this.maxLines, super.key})
    : assert(level >= 1 && level <= 6, 'level is 1–6');

  final String text;
  final int level;
  final ThHeadingSize? size;

  /// Cut with an ellipsis after this many lines.
  final int? maxLines;

  @override
  Widget build(BuildContext context) {
    final t = context.th.text;
    final s =
        size ??
        switch (level) {
          1 => ThHeadingSize.h1,
          2 => ThHeadingSize.h2,
          3 => ThHeadingSize.h3,
          _ => ThHeadingSize.title,
        };
    final style = switch (s) {
      ThHeadingSize.display => t.display,
      ThHeadingSize.h1 => t.h1,
      ThHeadingSize.h2 => t.h2,
      ThHeadingSize.h3 => t.h3,
      ThHeadingSize.title => t.title,
    };
    return Semantics(
      header: true,
      headingLevel: level,
      child: Text(text, style: style, maxLines: maxLines, overflow: maxLines == null ? null : TextOverflow.ellipsis),
    );
  }
}

/// A run of styled text: tone, weight, mark, code, keycap, one-line
/// ellipsis, copy — React's `Text`. (`ThText` is the generated type scale,
/// hence the name.) Use [span] to place runs inside [ThParagraph.rich].
class ThTextRun extends StatelessWidget {
  const ThTextRun(
    this.text, {
    this.size,
    this.tone = ThTextTone.normal,
    this.strong = false,
    this.mark = false,
    this.code = false,
    this.kbd = false,
    this.ellipsis = false,
    this.copyable = false,
    this.copyText,
    this.onCopy,
    super.key,
  });

  final String text;

  /// A step of the type scale; null takes the ambient text style.
  final ThTextSize? size;
  final ThTextTone tone;

  /// Semibold; in the normal tone also `ink`.
  final bool strong;

  /// Highlighted: warning-soft behind ink.
  final bool mark;

  /// Inline code: monospace on a shaded chip.
  final bool code;

  /// A key to press: monospace keycap.
  final bool kbd;

  /// One line, cut with an ellipsis.
  final bool ellipsis;

  /// A copy button after the text.
  final bool copyable;

  /// What [copyable] copies, when it differs from [text].
  final String? copyText;
  final ValueChanged<String>? onCopy;

  TextStyle _style(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final base = size == null ? DefaultTextStyle.of(context).style : _sizeStyle(th.text, size!);
    var style = base.copyWith(
      color: _toneColor(c, tone) ?? (strong || mark || code || kbd ? c.ink : null),
      fontWeight: strong ? FontWeight.w600 : null,
    );
    if (mark) style = style.copyWith(backgroundColor: c.warningSoft);
    if (code || kbd) {
      style = style.copyWith(
        fontFamily: ThFonts.mono,
        package: ThFonts.package,
        fontSize: (style.fontSize ?? ThText.body.size) * _codeScale,
      );
    }
    return style;
  }

  /// This run as an [InlineSpan] for [ThParagraph.rich] (no copy button).
  InlineSpan span(BuildContext context) {
    final style = _style(context);
    if (!code && !kbd) return TextSpan(text: text, style: style);
    return WidgetSpan(
      alignment: PlaceholderAlignment.baseline,
      baseline: TextBaseline.alphabetic,
      child: _Chip(text: text, style: style, kbd: kbd),
    );
  }

  @override
  Widget build(BuildContext context) {
    final style = _style(context);
    Widget run = code || kbd
        ? _Chip(text: text, style: style, kbd: kbd)
        : Text(
            text,
            style: style,
            maxLines: ellipsis ? 1 : null,
            overflow: ellipsis ? TextOverflow.ellipsis : null,
            softWrap: !ellipsis,
          );
    if (!copyable) return run;
    if (ellipsis) run = Flexible(child: run);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        run,
        _CopyButton(value: copyText ?? text, onCopy: onCopy),
      ],
    );
  }
}

/// The code chip and the keycap.
class _Chip extends StatelessWidget {
  const _Chip({required this.text, required this.style, required this.kbd});

  final String text;
  final TextStyle style;
  final bool kbd;

  @override
  Widget build(BuildContext context) {
    final c = context.th.colors;
    return Container(
      padding: EdgeInsets.symmetric(horizontal: kbd ? Sp.x1 + Sp.x1 / 2 : Sp.x1),
      decoration: BoxDecoration(
        color: kbd ? c.paperCard : c.paperShade,
        borderRadius: BorderRadius.circular(ThRadius.sm),
        border: kbd
            ? Border(
                top: BorderSide(color: c.ruleStrong, width: Th.border),
                left: BorderSide(color: c.ruleStrong, width: Th.border),
                right: BorderSide(color: c.ruleStrong, width: Th.border),
                bottom: BorderSide(color: c.ruleStrong, width: Th.borderStrong),
              )
            : null,
      ),
      child: Text(text, style: style),
    );
  }
}

/// The copy button: a copy glyph that turns into a tick, named "Đã sao
/// chép", for as long as a plain toast stays.
class _CopyButton extends StatefulWidget {
  const _CopyButton({required this.value, this.onCopy});

  final String value;
  final ValueChanged<String>? onCopy;

  @override
  State<_CopyButton> createState() => _CopyButtonState();
}

class _CopyButtonState extends State<_CopyButton> {
  bool _copied = false;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _copy() async {
    await Clipboard.setData(ClipboardData(text: widget.value));
    if (!mounted) return;
    setState(() => _copied = true);
    widget.onCopy?.call(widget.value);
    _timer?.cancel();
    _timer = Timer(ThToast.defaultDuration, () {
      if (mounted) setState(() => _copied = false);
    });
  }

  @override
  Widget build(BuildContext context) {
    final t = context.th.strings;
    return ThIconButton(
      icon: _copied ? ThIcons.check : ThIcons.copy,
      label: _copied ? t.copied : t.copy,
      size: ThIconButtonSize.sm,
      tooltip: false,
      onPressed: _copy,
    );
  }
}

/// A paragraph on the type scale, with line clamping, expand and copy —
/// React's `Paragraph`.
///
/// [maxLines] cuts it with an ellipsis; [expandable] adds a "Xem thêm" /
/// "Thu gọn" toggle, shown only when the text is actually cut.
class ThParagraph extends StatefulWidget {
  const ThParagraph(
    String this.text, {
    this.size = ThTextSize.body,
    this.tone = ThTextTone.normal,
    this.strong = false,
    this.maxLines,
    this.expandable = false,
    this.copyable = false,
    this.copyText,
    this.onCopy,
    super.key,
  }) : spans = null;

  /// Mixed runs: `ThParagraph.rich([TextSpan(text: 'Nhấn '), ThTextRun('Ctrl', kbd: true).span(context)])`.
  const ThParagraph.rich(
    List<InlineSpan> this.spans, {
    this.size = ThTextSize.body,
    this.tone = ThTextTone.normal,
    this.strong = false,
    this.maxLines,
    this.expandable = false,
    this.copyable = false,
    this.copyText,
    this.onCopy,
    super.key,
  }) : text = null;

  final String? text;
  final List<InlineSpan>? spans;
  final ThTextSize size;
  final ThTextTone tone;
  final bool strong;
  final int? maxLines;
  final bool expandable;
  final bool copyable;

  /// What [copyable] copies; defaults to the plain text.
  final String? copyText;
  final ValueChanged<String>? onCopy;

  @override
  State<ThParagraph> createState() => _ThParagraphState();
}

class _ThParagraphState extends State<ThParagraph> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final w = widget;
    final style = _sizeStyle(th.text, w.size).copyWith(
      color: _toneColor(c, w.tone) ?? (w.strong ? c.ink : c.inkSoft),
      fontWeight: w.strong ? FontWeight.w600 : null,
    );
    final span = TextSpan(text: w.text, children: w.spans, style: style);
    final lines = _expanded ? null : w.maxLines;

    Widget body = LayoutBuilder(
      builder: (context, constraints) {
        final rich = Text.rich(span, maxLines: lines, overflow: lines == null ? null : TextOverflow.ellipsis);
        if (!w.expandable || w.maxLines == null) return rich;
        final painter = TextPainter(
          text: span,
          maxLines: w.maxLines,
          textDirection: Directionality.of(context),
          textScaler: MediaQuery.textScalerOf(context),
        )..layout(maxWidth: constraints.maxWidth);
        final cut = painter.didExceedMaxLines;
        painter.dispose();
        if (!cut) return rich;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            rich,
            _Toggle(
              label: _expanded ? th.strings.collapse : th.strings.expand,
              onPressed: () => setState(() => _expanded = !_expanded),
            ),
          ],
        );
      },
    );
    if (!w.copyable) return body;
    body = Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(child: body),
        _CopyButton(value: w.copyText ?? span.toPlainText(includeSemanticsLabels: false), onCopy: w.onCopy),
      ],
    );
    return body;
  }
}

/// "Xem thêm" / "Thu gọn": accent label text in a 44 tall target.
class _Toggle extends StatelessWidget {
  const _Toggle({required this.label, required this.onPressed});

  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    return Pressable(
      onPressed: onPressed,
      // The label itself says the state: "Xem thêm" ↔ "Thu gọn".
      label: label,
      builder: (context, s) => ConstrainedBox(
        constraints: const BoxConstraints(minHeight: ThSize.hit),
        child: Align(
          alignment: AlignmentDirectional.centerStart,
          widthFactor: 1,
          child: FocusRing(
            visible: s.focused,
            radius: ThRadius.sm,
            child: Text(
              label,
              style: th.text.label.copyWith(
                color: th.colors.accent,
                decoration: s.hovered || s.pressed ? TextDecoration.underline : null,
                decorationColor: th.colors.accent,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
