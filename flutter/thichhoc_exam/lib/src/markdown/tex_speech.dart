/// TeX → Vietnamese words, the Semantics label of a formula: Flutter has no
/// MathML, so a screen reader reads `y = x^3 - 3x` as "y bằng x lập phương
/// trừ 3x". Covers the notation of the school curriculum (fractions, roots,
/// powers, indices, relations, sets, intervals, Greek letters, vectors,
/// angles, limits, integrals); any other command is read by its name.
library;

const _symbols = <String, String>{
  // Relations and arrows.
  'le': 'nhỏ hơn hoặc bằng', 'leq': 'nhỏ hơn hoặc bằng', 'leqslant': 'nhỏ hơn hoặc bằng',
  'ge': 'lớn hơn hoặc bằng', 'geq': 'lớn hơn hoặc bằng', 'geqslant': 'lớn hơn hoặc bằng',
  'ne': 'khác', 'neq': 'khác', 'approx': 'xấp xỉ', 'equiv': 'đồng dư', 'sim': 'đồng dạng',
  'iff': 'khi và chỉ khi', 'Leftrightarrow': 'tương đương', 'Rightarrow': 'suy ra', 'implies': 'suy ra',
  'to': 'tiến tới', 'rightarrow': 'tiến tới', 'mapsto': 'ứng với',
  // Sets.
  'in': 'thuộc', 'notin': 'không thuộc', 'subset': 'là tập con của', 'subseteq': 'là tập con của',
  'cup': 'hợp', 'cap': 'giao', 'setminus': 'trừ', 'emptyset': 'tập rỗng', 'varnothing': 'tập rỗng',
  'forall': 'với mọi', 'exists': 'tồn tại',
  // Operators.
  'cdot': 'nhân', 'times': 'nhân', 'div': 'chia', 'pm': 'cộng trừ', 'mp': 'trừ cộng',
  'infty': 'vô cực', 'circ': 'độ', 'degree': 'độ', 'prime': 'phẩy', '%': 'phần trăm',
  'perp': 'vuông góc với', 'parallel': 'song song với', 'angle': 'góc', 'triangle': 'tam giác', 'Delta': 'đen ta',
  'sum': 'tổng', 'prod': 'tích', 'int': 'tích phân', 'lim': 'giới hạn', 'log': 'lôgarit', 'ln': 'l n',
  'sin': 'sin', 'cos': 'cos', 'tan': 'tan', 'cot': 'cot', 'max': 'max', 'min': 'min',
  'dots': '…', 'ldots': '…', 'cdots': '…',
  // Greek.
  'alpha': 'anpha', 'beta': 'bêta', 'gamma': 'gamma', 'delta': 'đen ta', 'epsilon': 'epxilon',
  'varepsilon': 'epxilon', 'lambda': 'lamđa', 'mu': 'muy', 'pi': 'pi', 'rho': 'rô', 'sigma': 'xích ma',
  'tau': 'tô', 'varphi': 'phi', 'phi': 'phi', 'omega': 'ômêga', 'Omega': 'ômêga', 'theta': 'têta',
};

/// Commands that print their argument as it is.
const _plain = {
  'text',
  'textrm',
  'textbf',
  'textit',
  'mathrm',
  'mathbf',
  'mathit',
  'mathbb',
  'mathcal',
  'operatorname',
  'mbox',
  'boxed',
};

/// Commands with no sound.
const _silent = {'left', 'right', 'displaystyle', 'textstyle', 'limits', 'nolimits', 'big', 'Big', 'bigg', 'Bigg'};

/// Spaces.
const _spaces = {',', ';', ':', '!', ' ', 'quad', 'qquad', 'enspace', 'thinspace'};

/// [tex] in words, e.g. `\dfrac{2x+1}{x-1}` → "phân số 2x cộng 1 trên x trừ 1".
String texToSpeech(String tex) {
  final out = _Speaker(tex).run();
  return out
      .replaceAll(RegExp(r'\s+'), ' ')
      .replaceAllMapped(RegExp(r' ([,;)])'), (m) => m[1]!)
      .replaceAllMapped(RegExp(r'([(\[{]) '), (m) => m[1]!)
      .trim();
}

class _Speaker {
  _Speaker(this.src);

  final String src;
  int pos = 0;

  /// Whether the last thing read was a value (so `-` is "trừ", not "âm").
  bool _afterValue = false;

  bool get done => pos >= src.length;

  String run() {
    final b = StringBuffer();
    while (!done) {
      b.write(_next());
    }
    return b.toString();
  }

  /// One argument: a `{…}` group or a single token.
  String arg() {
    _skipSpace();
    if (done) return '';
    if (src[pos] == '{') {
      pos++;
      final inner = _group();
      return inner;
    }
    return _next();
  }

  String _rawArg() {
    _skipSpace();
    if (done) return '';
    if (src[pos] != '{') return src[pos++];
    final start = ++pos;
    var depth = 1;
    while (!done && depth > 0) {
      if (src[pos] == '{') depth++;
      if (src[pos] == '}') depth--;
      pos++;
    }
    return src.substring(start, pos - 1);
  }

  /// Reads up to the matching `}` (the `{` is consumed).
  String _group() {
    final b = StringBuffer();
    final saved = _afterValue;
    _afterValue = false;
    while (!done && src[pos] != '}') {
      b.write(_next());
    }
    if (!done) pos++;
    _afterValue = saved || b.isNotEmpty;
    return b.toString();
  }

  void _skipSpace() {
    while (!done && src[pos].trim().isEmpty) {
      pos++;
    }
  }

  String _value(String s) {
    _afterValue = true;
    return s;
  }

  String _op(String s) {
    _afterValue = false;
    return ' $s ';
  }

  String _next() {
    final c = src[pos++];
    switch (c) {
      case '\\':
        return _command();
      case '{':
        return ' ${_group()} ';
      case '}':
        return '';
      case '^':
        final a = arg().trim();
        _afterValue = true;
        return switch (a) {
          '2' => ' bình phương ',
          '3' => ' lập phương ',
          'độ' => ' độ ',
          'phẩy' || "'" => ' phẩy ',
          _ => ' mũ $a ',
        };
      case '_':
        final a = arg().trim();
        _afterValue = true;
        return ' $a ';
      case '-' || '−':
        return _op(_afterValue ? 'trừ' : 'âm');
      case '+':
        return _op('cộng');
      case '=':
        return _op('bằng');
      case '<':
        return _op('nhỏ hơn');
      case '>':
        return _op('lớn hơn');
      case "'":
        return _value(' phẩy ');
      case '(' || '[':
        _afterValue = false;
        return ' $c';
      case ';' || ',':
        _afterValue = false;
        return '$c ';
      case '&':
        return ' ';
      case '~':
        return ' ';
      default:
        if (c.trim().isEmpty) return ' ';
        return _value(c);
    }
  }

  String _command() {
    if (done) return '';
    final m = RegExp('[A-Za-z]+').matchAsPrefix(src, pos);
    if (m == null) {
      final c = src[pos++];
      if (c == '\\') return ', ';
      if (_spaces.contains(c)) return ' ';
      if (c == '{' || c == '}') return _value(c == '{' ? ' {' : '} ');
      if (_symbols[c] case final s?) return _value(' $s ');
      return _value(c);
    }
    final name = m[0]!;
    pos = m.end;
    if (_spaces.contains(name)) return ' ';
    if (_silent.contains(name)) return '';
    switch (name) {
      case 'frac' || 'dfrac' || 'tfrac' || 'cfrac':
        final a = arg().trim();
        final b = arg().trim();
        return _value(' phân số $a trên $b ');
      case 'sqrt':
        String? index;
        _skipSpace();
        if (!done && src[pos] == '[') {
          final end = src.indexOf(']', pos);
          index = texToSpeech(src.substring(pos + 1, end < 0 ? src.length : end));
          pos = end < 0 ? src.length : end + 1;
        }
        final a = arg().trim();
        return _value(' căn bậc ${index ?? 'hai'} của $a ');
      case 'vec' || 'overrightarrow':
        return _value(' vectơ ${arg().trim()} ');
      case 'widehat' || 'hat':
        return _value(' góc ${arg().trim()} ');
      case 'overline' || 'bar':
        return _value(' ${arg().trim()} ');
      case 'begin' || 'end':
        _rawArg();
        return ' ';
      default:
        if (_plain.contains(name)) return _value(' ${name.startsWith('text') || name == 'mbox' ? _rawArg() : arg()} ');
        if (_symbols[name] case final s?) {
          final value =
              !{'le', 'leq', 'ge', 'geq', 'ne', 'neq', 'in', 'notin', 'cup', 'cap', 'setminus'}.contains(name) &&
              !_symbols[name]!.contains(' ');
          _afterValue = value;
          return ' $s ';
        }
        return _value(' $name ');
    }
  }
}
