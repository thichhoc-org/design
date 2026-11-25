/// Accent-insensitive text matching for Vietnamese, shared by
/// [ThAutocomplete] and [ThMentions] and free for apps to use (a list
/// filter, a search over names). React has the same rules in
/// `text-match.ts` (`foldText`, `textMatches`, `matchRanges`) with the same
/// test table.
///
/// Folding: lower case, accents and tone marks stripped (Vietnamese and the
/// common Latin-1 letters), `đ` → `d`, combining marks dropped — so composed
/// (NFC) and decomposed (NFD) text fold alike. "Lê Lợi" → "le loi".
abstract final class ThTextMatch {
  /// [text] folded for comparison: `fold('Nguyễn Đặng') == 'nguyen dang'`.
  static String fold(String text) => _Folded(text).text;

  /// Whether every whitespace-separated word of [query] occurs in [text],
  /// in any order, ignoring case and accents. An empty query matches.
  static bool matches(String text, String query) {
    final folded = _Folded(text).text;
    return _words(query).every(folded.contains);
  }

  /// Where the words of [query] occur in [text], as `(start, end)` code-unit
  /// ranges of the ORIGINAL string (end exclusive), sorted and merged — ready
  /// to mark "Lê Lợi" for the query "le loi". Empty when [query] has no words.
  static List<(int, int)> ranges(String text, String query) {
    final f = _Folded(text);
    final found = <(int, int)>[];
    for (final word in _words(query)) {
      var from = 0;
      while (true) {
        final at = f.text.indexOf(word, from);
        if (at < 0) break;
        found.add((f.starts[at], f.ends[at + word.length - 1]));
        from = at + word.length;
      }
    }
    found.sort((a, b) => a.$1 != b.$1 ? a.$1 - b.$1 : a.$2 - b.$2);
    final merged = <(int, int)>[];
    for (final r in found) {
      if (merged.isNotEmpty && r.$1 <= merged.last.$2) {
        final last = merged.removeLast();
        merged.add((last.$1, r.$2 > last.$2 ? r.$2 : last.$2));
      } else {
        merged.add(r);
      }
    }
    return merged;
  }

  static Iterable<String> _words(String query) => _Folded(query).text.split(_space).where((w) => w.isNotEmpty);

  static final _space = RegExp(r'\s+');
}

/// Base letter of each accented lower-case letter.
const _bases = {
  'a': 'àáạảãâầấậẩẫăằắặẳẵäåāą',
  'c': 'çćč',
  'd': 'đð',
  'e': 'èéẹẻẽêềếệểễëēęě',
  'i': 'ìíịỉĩîïī',
  'n': 'ñńň',
  'o': 'òóọỏõôồốộổỗơờớợởỡöøō',
  'u': 'ùúụủũưừứựửữûüūů',
  'y': 'ỳýỵỷỹÿ',
};

final Map<int, int> _fold = {
  for (final MapEntry(key: base, value: accented) in _bases.entries)
    for (final r in accented.runes) r: base.codeUnitAt(0),
};

bool _combining(int rune) => rune >= 0x0300 && rune <= 0x036F;

/// A folded string and, for each of its code units, the range of the
/// original string it came from (extended over trailing combining marks).
class _Folded {
  _Folded(String source) {
    final out = StringBuffer();
    var at = 0;
    var lastStart = -1;
    for (final rune in source.runes) {
      final width = rune > 0xFFFF ? 2 : 1;
      if (_combining(rune)) {
        // A mark belongs to the letter before it.
        for (var j = lastStart < 0 ? ends.length : lastStart; j < ends.length; j++) {
          ends[j] = at + width;
        }
      } else {
        lastStart = starts.length;
        final lower = String.fromCharCode(rune).toLowerCase();
        for (final r in lower.runes) {
          if (_combining(r)) continue;
          final folded = String.fromCharCode(_fold[r] ?? r);
          out.write(folded);
          for (var k = 0; k < folded.length; k++) {
            starts.add(at);
            ends.add(at + width);
          }
        }
      }
      at += width;
    }
    text = out.toString();
  }

  late final String text;
  final starts = <int>[];
  final ends = <int>[];
}
