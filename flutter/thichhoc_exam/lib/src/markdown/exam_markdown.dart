import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_math_fork/flutter_math.dart';
import 'package:markdown/markdown.dart' as md;
import 'package:thichhoc_ui/thichhoc_ui.dart';

import '../model.dart';
import '../ui.dart';
import '../widgets/figure.dart';
import 'tex_speech.dart';
import 'typeset.dart';

/// Exam text — stems, choices, statements, solutions, notes — from Markdown
/// with `$…$` / `$$…$$` TeX, drawn with the thichhoc type scale.
///
/// The same rules as @thichhoc-org/markdown (the web renderer):
/// - CommonMark + GitHub tables and strikethrough. Raw HTML is never
///   interpreted: it shows as the text it is.
/// - Math: `$…$` inline, `$$…$$` display (on its own lines or inside a
///   paragraph). Pandoc's rule keeps prices literal: the opening `$` is not
///   followed by a space, the closing one is not preceded by a space nor
///   followed by a digit; `\$` is a literal `$`. A comma between digits is a
///   decimal comma (`2,5`). A formula that does not parse shows its source
///   in the mono face.
/// - Every formula has a spoken Semantics label ([texToSpeech]); a
///   paragraph is read as one sentence with its formulas in words.
/// - Punctuation right after an inline formula stays on its line.
/// - Vietnamese spacing ([typeset]) on text runs.
/// - Links are drawn but not followed, and images are never loaded: an
///   image alone in a paragraph goes through the exam's figure builder,
///   one inside a sentence shows its alt text.
class ExamMarkdown extends StatelessWidget {
  const ExamMarkdown(this.data, {this.style, super.key});

  /// Markdown + TeX.
  final String data;

  /// The text style; defaults to `body` in `ink`.
  final TextStyle? style;

  /// [data] as plain words, formulas spoken — for a control's label.
  static String speak(String data) {
    // Blocks and table cells are joined with a pause (". " / ", ") unless
    // they already end in punctuation.
    const pause = '\u0001';
    const cell = '\u0002';
    final b = StringBuffer();
    void walk(List<md.Node> nodes) {
      for (final n in nodes) {
        switch (n) {
          case md.Text(:final text):
            b.write(text);
          case md.Element(tag: 'math' || 'math-display' || 'math-block', :final textContent):
            b.write(' ${texToSpeech(decimalCommaTex(textContent))} ');
          case md.Element(tag: 'img', :final attributes):
            b.write(attributes['alt'] ?? '');
          case md.Element(:final children):
            walk(children ?? const []);
            if (const {
              'p',
              'li',
              'tr',
              'h1',
              'h2',
              'h3',
              'h4',
              'h5',
              'h6',
              'blockquote',
              'pre',
              'math-block',
            }.contains(n.tag)) {
              b.write(pause);
            } else if (n.tag == 'td' || n.tag == 'th') {
              b.write(cell);
            }
        }
      }
    }

    walk(_parse(data));
    return b
        .toString()
        .replaceAll(RegExp(r'\s+'), ' ')
        .replaceAll(RegExp('[ $pause$cell]+\$'), '')
        .replaceAllMapped(
          RegExp('([.,;:!?])? *([$pause$cell])[ $pause$cell]*'),
          (m) => m[1] ?? (m[2] == pause ? '. ' : ', '),
        )
        .replaceAllMapped(RegExp(r'\s+([.,;:!?)])'), (m) => m[1]!)
        .trim();
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final base = style ?? th.text.body.copyWith(color: th.colors.ink);
    final blocks = _Renderer(context, base).blocks(_parse(data));
    if (blocks.length == 1) return blocks.single;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x2,
      children: blocks,
    );
  }
}

// ---------------------------------------------------------------- parsing

final _cache = <String, List<md.Node>>{};

List<md.Node> _parse(String data) {
  final hit = _cache.remove(data);
  if (hit != null) return _cache[data] = hit;
  final doc = md.Document(
    encodeHtml: false,
    extensionSet: md.ExtensionSet.none,
    blockSyntaxes: const [_MathBlockSyntax(), md.TableSyntax(), md.FencedCodeBlockSyntax()],
    inlineSyntaxes: [_MathInlineSyntax(), md.StrikethroughSyntax()],
  );
  final nodes = doc.parse(data.replaceAll('\r\n', '\n'));
  if (_cache.length > 400) _cache.remove(_cache.keys.first);
  return _cache[data] = nodes;
}

bool _space(int c) => c == 0x20 || c == 0x09 || c == 0x0A || c == 0x0D;
bool _digit(int c) => c >= 0x30 && c <= 0x39;

/// `$…$` and inline `$$…$$`, Pandoc's rule (see [ExamMarkdown]).
class _MathInlineSyntax extends md.InlineSyntax {
  _MathInlineSyntax() : super(r'\$', startCharacter: 0x24);

  @override
  bool tryMatch(md.InlineParser parser, [int? startMatchPos]) {
    final src = parser.source;
    final pos = startMatchPos ?? parser.pos;
    if (src.codeUnitAt(pos) != 0x24) return false;
    final display = pos + 1 < src.length && src.codeUnitAt(pos + 1) == 0x24;
    final open = display ? 2 : 1;
    final start = pos + open;
    if (start >= src.length) return false;
    if (!display && _space(src.codeUnitAt(start))) return false;
    var end = start;
    for (;;) {
      end = src.indexOf(display ? r'$$' : r'$', end);
      if (end == -1) return false;
      var slashes = 0;
      for (var i = end - 1; i >= start && src.codeUnitAt(i) == 0x5C; i--) {
        slashes++;
      }
      if (slashes.isOdd ||
          (!display &&
              (_space(src.codeUnitAt(end - 1)) || (end + 1 < src.length && _digit(src.codeUnitAt(end + 1)))))) {
        end += 1;
        continue;
      }
      break;
    }
    final content = src.substring(start, end);
    if (content.trim().isEmpty) return false;
    parser.writeText();
    parser.addNode(md.Element.text(display ? 'math-display' : 'math', content));
    parser.consume(end + open - pos);
    return true;
  }

  @override
  bool onMatch(md.InlineParser parser, Match match) => false;
}

/// `$$` on its own line(s), or `$$ … $$` alone on one line.
class _MathBlockSyntax extends md.BlockSyntax {
  const _MathBlockSyntax();

  @override
  RegExp get pattern => RegExp(r'^ {0,3}\$\$');

  @override
  bool canParse(md.BlockParser parser) {
    final line = parser.current.content;
    if (!pattern.hasMatch(line)) return false;
    final rest = line.trim().substring(2);
    // "$$x$$ and more" is a paragraph with display math, not a block.
    final close = rest.indexOf(r'$$');
    return close == -1 || close == rest.trimRight().length - 2;
  }

  @override
  md.Node? parse(md.BlockParser parser) {
    final first = parser.current.content.trim().substring(2);
    parser.advance();
    if (first.trimRight().endsWith(r'$$')) {
      return md.Element.text('math-block', first.trimRight().substring(0, first.trimRight().length - 2));
    }
    final lines = [first];
    while (!parser.isDone) {
      final line = parser.current.content;
      parser.advance();
      if (line.trimRight().endsWith(r'$$')) {
        lines.add(line.trimRight().substring(0, line.trimRight().length - 2));
        break;
      }
      lines.add(line);
    }
    return md.Element.text('math-block', lines.join('\n'));
  }
}

// -------------------------------------------------------------- rendering

const _trailingPunctuation = r'^[.,;:!?)\]…»”’]+';

class _Renderer {
  _Renderer(this.context, this.base) : th = context.th;

  final BuildContext context;
  final TextStyle base;
  final ThThemeData th;

  List<Widget> blocks(List<md.Node> nodes) {
    final out = <Widget>[];
    final loose = <md.Node>[];
    void flush() {
      if (loose.isNotEmpty) out.addAll(_paragraph(List.of(loose)));
      loose.clear();
    }

    for (final n in nodes) {
      if (n is md.Element && _blockTags.contains(n.tag)) {
        flush();
        out.addAll(_block(n));
      } else {
        loose.add(n);
      }
    }
    flush();
    return out;
  }

  static const _blockTags = {
    'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'blockquote', 'pre', 'hr', 'table', 'math-block', //
  };

  List<Widget> _block(md.Element e) {
    final c = th.colors;
    switch (e.tag) {
      case 'p':
        return _paragraph(e.children ?? const []);
      case 'h1' || 'h2' || 'h3' || 'h4' || 'h5' || 'h6':
        return [
          Semantics(
            header: true,
            child: _paragraph(e.children ?? const [], base.merge(th.text.title.copyWith(color: c.ink))).single,
          ),
        ];
      case 'math-block':
        return [_displayMath(e.textContent)];
      case 'hr':
        return [Container(height: Th.border, color: c.rule)];
      case 'pre':
        return [
          Container(
            padding: const EdgeInsets.all(Sp.x3),
            decoration: BoxDecoration(color: c.paperShade, borderRadius: BorderRadius.circular(ThRadius.sm)),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Text(e.textContent.trimRight(), style: th.text.mono.copyWith(color: c.ink)),
            ),
          ),
        ];
      case 'blockquote':
        return [
          Container(
            padding: const EdgeInsets.only(left: Sp.x3),
            decoration: BoxDecoration(
              border: Border(
                left: BorderSide(color: c.ruleStrong, width: Th.borderStrong),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: Sp.x2,
              children: blocks(e.children ?? const []),
            ),
          ),
        ];
      case 'ul' || 'ol':
        final ordered = e.tag == 'ol';
        var i = int.tryParse(e.attributes['start'] ?? '') ?? 1;
        return [
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: Sp.x1,
            children: [
              for (final li in (e.children ?? const <md.Node>[]).whereType<md.Element>())
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ExcludeSemantics(
                      child: SizedBox(
                        width: Sp.x6,
                        child: Text(ordered ? '${i++}.' : '•', style: base),
                      ),
                    ),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        spacing: Sp.x1,
                        children: blocks(li.children ?? const []),
                      ),
                    ),
                  ],
                ),
            ],
          ),
        ];
      case 'table':
        return [_table(e)];
    }
    return _paragraph(e.children ?? const []);
  }

  Widget _table(md.Element e) {
    final c = th.colors;
    final rows = <(bool, List<md.Element>)>[];
    void collect(md.Element el) {
      for (final child in (el.children ?? const <md.Node>[]).whereType<md.Element>()) {
        if (child.tag == 'tr') {
          rows.add((el.tag == 'thead', (child.children ?? const <md.Node>[]).whereType<md.Element>().toList()));
        } else {
          collect(child);
        }
      }
    }

    collect(e);
    final columns = rows.fold(0, (n, r) => r.$2.length > n ? r.$2.length : n);
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Table(
        defaultColumnWidth: const IntrinsicColumnWidth(),
        border: TableBorder.all(color: c.ruleStrong, width: Th.border),
        children: [
          for (final (head, cells) in rows)
            TableRow(
              decoration: head ? BoxDecoration(color: c.paperShade) : null,
              children: [
                for (var i = 0; i < columns; i++)
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: Sp.x2, vertical: Sp.x1),
                    child: i < cells.length
                        ? _paragraph(
                            cells[i].children ?? const [],
                            head ? base.copyWith(fontWeight: FontWeight.w600) : null,
                          ).single
                        : const SizedBox.shrink(),
                  ),
              ],
            ),
        ],
      ),
    );
  }

  /// A paragraph — split around display formulas, which take their own line.
  List<Widget> _paragraph(List<md.Node> nodes, [TextStyle? style]) {
    final out = <Widget>[];
    var run = <md.Node>[];
    void flush() {
      if (run.isNotEmpty && run.any((n) => n is! md.Text || n.text.trim().isNotEmpty)) {
        out.add(_text(run, style ?? base));
      }
      run = [];
    }

    // An image alone in a paragraph is a figure.
    if (nodes case [md.Element(tag: 'img', :final attributes)]) {
      final alt = attributes['alt'] ?? '';
      return [
        ExamFigureView(ExamFigure(src: attributes['src'] ?? '', alt: alt.isEmpty ? (attributes['src'] ?? '') : alt)),
      ];
    }
    for (final n in nodes) {
      if (n is md.Element && n.tag == 'math-display') {
        flush();
        out.add(_displayMath(n.textContent));
      } else {
        run.add(n);
      }
    }
    flush();
    if (out.isEmpty) out.add(const SizedBox.shrink());
    return out;
  }

  Widget _displayMath(String tex) {
    final source = decimalCommaTex(tex.trim());
    return Semantics(
      container: true,
      label: texToSpeech(source),
      child: ExcludeSemantics(
        child: Center(
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: Sp.x1),
              child: Math.tex(
                source,
                mathStyle: MathStyle.display,
                textStyle: _mathStyle(base),
                onErrorFallback: (_) => Text(tex, style: th.text.mono.copyWith(color: base.color)),
              ),
            ),
          ),
        ),
      ),
    );
  }

  TextStyle _mathStyle(TextStyle s) =>
      TextStyle(fontSize: (s.fontSize ?? ThText.body.size) * _mathScale, color: s.color ?? th.colors.ink);

  Widget _text(List<md.Node> nodes, TextStyle style) {
    final spans = <InlineSpan>[];
    final spoken = StringBuffer();
    _inline(nodes, style, spans, spoken);
    return Semantics(
      container: true,
      label: spoken.toString().replaceAll(RegExp(r'\s+'), ' ').trim(),
      child: ExcludeSemantics(
        child: Text.rich(TextSpan(children: spans), style: style),
      ),
    );
  }

  void _inline(List<md.Node> nodes, TextStyle style, List<InlineSpan> spans, StringBuffer spoken) {
    final c = th.colors;
    for (var i = 0; i < nodes.length; i++) {
      final n = nodes[i];
      switch (n) {
        case md.Text(:final text):
          final t = typeset(text.replaceAll('\n', ' '));
          spans.add(TextSpan(text: t, style: style));
          spoken.write(t);
        case md.Element(tag: 'math' || 'math-display', :final textContent):
          // Punctuation right after the formula is drawn with it, so it
          // never wraps alone onto the next line.
          String? after;
          if (nodes.elementAtOrNull(i + 1) case md.Text(:final text)) {
            final m = RegExp(_trailingPunctuation).firstMatch(text);
            if (m != null) {
              after = m[0];
              nodes = [...nodes]..[i + 1] = md.Text(text.substring(m.end));
            }
          }
          final source = decimalCommaTex(textContent);
          spoken.write(' ${texToSpeech(source)}${after ?? ''} ');
          spans.addAll(_inlineMath(source, textContent, style, after));
        case md.Element(tag: 'em'):
          _inline(n.children ?? const [], style.copyWith(fontStyle: FontStyle.italic), spans, spoken);
        case md.Element(tag: 'strong'):
          _inline(n.children ?? const [], style.copyWith(fontWeight: FontWeight.w600), spans, spoken);
        case md.Element(tag: 'del'):
          _inline(n.children ?? const [], style.copyWith(decoration: TextDecoration.lineThrough), spans, spoken);
        case md.Element(tag: 'a'):
          _inline(
            n.children ?? const [],
            style.copyWith(color: c.accent, decoration: TextDecoration.underline, decorationColor: c.accent),
            spans,
            spoken,
          );
        case md.Element(tag: 'code', :final textContent):
          spans.add(
            TextSpan(
              text: textContent,
              style: th.text.mono.copyWith(fontSize: style.fontSize, color: style.color),
            ),
          );
          spoken.write(textContent);
        case md.Element(tag: 'br'):
          spans.add(const TextSpan(text: '\n'));
          spoken.write(' ');
        case md.Element(tag: 'img', :final attributes):
          final alt = attributes['alt'] ?? '';
          spans.add(
            TextSpan(
              text: '[$alt]',
              style: style.copyWith(fontStyle: FontStyle.italic),
            ),
          );
          spoken.write(alt);
        case md.Element(:final children):
          _inline(children ?? const [], style, spans, spoken);
      }
    }
  }

  List<InlineSpan> _inlineMath(String source, String raw, TextStyle style, String? after) {
    final math = Math.tex(source, textStyle: _mathStyle(style), onErrorFallback: (_) => const SizedBox.shrink());
    if (math.parseError != null) {
      return [
        TextSpan(
          text: '$raw${after ?? ''}',
          style: th.text.mono.copyWith(fontSize: style.fontSize, color: style.color),
        ),
      ];
    }
    // A long formula may wrap after a top-level relation (=, <, ⇔ …), as
    // TeX breaks lines; each piece is its own formula, so the spacing inside
    // a piece is TeX's own.
    final pieces = splitAtRelations(source);
    final parts = pieces.length == 1
        ? <Widget>[math]
        : [for (final p in pieces) Math.tex(p, textStyle: _mathStyle(style), onErrorFallback: (_) => Text(p))];
    return [
      for (final (i, part) in parts.indexed) ...[
        // The space after the relation, and where the line may wrap.
        if (i > 0) TextSpan(text: ' ', style: style),
        WidgetSpan(
          alignment: PlaceholderAlignment.baseline,
          baseline: TextBaseline.alphabetic,
          child: _DryBaseline(
            child: i == parts.length - 1 && after != null
                ? Row(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      part,
                      Text(after, style: style),
                    ],
                  )
                : part,
          ),
        ),
      ],
    ];
  }
}

/// Math is set at 1.05 em of the surrounding text (docs/exam.md §2).
const _mathScale = 1.05;

/// flutter_math_fork's render objects have no dry baseline, which a
/// paragraph needs to measure a baseline-aligned formula without laying it
/// out (table columns sized to their content, intrinsic layouts). This
/// answers with the baseline of the last real layout, or — before the
/// first — the share of the height a formula's baseline usually sits at.
class _DryBaseline extends SingleChildRenderObjectWidget {
  const _DryBaseline({required super.child});

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderDryBaseline();
}

class _RenderDryBaseline extends RenderProxyBox {
  /// Baseline / height of the last layout.
  double? _ratio;

  /// A formula's baseline before any layout: about three quarters down.
  static const _defaultRatio = .75;

  @override
  void performLayout() {
    super.performLayout();
    final b = child?.getDistanceToBaseline(TextBaseline.alphabetic, onlyReal: true);
    if (b != null && size.height > 0) _ratio = b / size.height;
  }

  @override
  double? computeDryBaseline(BoxConstraints constraints, TextBaseline baseline) {
    final c = child;
    if (c == null) return null;
    return getDryLayout(constraints).height * (_ratio ?? _defaultRatio);
  }
}

const _relations = {
  '=',
  '<',
  '>',
  r'\le',
  r'\leq',
  r'\ge',
  r'\geq',
  r'\ne',
  r'\neq',
  r'\approx',
  r'\iff',
  r'\Leftrightarrow',
  r'\Rightarrow',
  r'\implies',
  r'\to',
  r'\leqslant',
  r'\geqslant',
};

/// Splits [tex] after each relation at brace depth 0 (outside `{…}` and
/// `\left…\right`), keeping the relation with the piece before it:
/// `y = x^3 - 1` → `y =`, `x^3 - 1`. Nothing is split when a piece would
/// be empty or the formula holds an environment.
@visibleForTesting
List<String> splitAtRelations(String tex) {
  if (tex.contains(r'\begin')) return [tex];
  final pieces = <String>[];
  var depth = 0;
  var start = 0;
  var i = 0;
  while (i < tex.length) {
    final c = tex[i];
    if (c == r'\') {
      final m = RegExp(r'\\([A-Za-z]+|.)').matchAsPrefix(tex, i)!;
      final cmd = m[0]!;
      if (cmd == r'\left') depth++;
      if (cmd == r'\right') depth--;
      i = m.end;
      if (depth == 0 && _relations.contains(cmd) && tex.substring(start, m.start).trim().isNotEmpty) {
        pieces.add(tex.substring(start, i).trim());
        start = i;
      }
      continue;
    }
    if (c == '{') depth++;
    if (c == '}') depth--;
    i++;
    if (depth == 0 && _relations.contains(c) && tex.substring(start, i - 1).trim().isNotEmpty) {
      pieces.add(tex.substring(start, i).trim());
      start = i;
    }
  }
  final rest = tex.substring(start).trim();
  if (rest.isEmpty) {
    // A trailing relation ("x =") stays with what precedes it.
    if (pieces.isEmpty) return [tex];
    return pieces;
  }
  pieces.add(rest);
  return pieces;
}
