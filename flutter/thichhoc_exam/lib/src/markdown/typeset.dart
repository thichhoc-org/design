/// Vietnamese typesetting on plain text — a port of
/// packages/markdown/src/typeset.js, applied to text runs only (never to
/// code or math).
library;

/// U+00A0.
const nbsp = ' ';

const _labels = ['Câu', 'Hình', 'Bảng', 'Bài', 'Ví dụ', 'Phần', 'Chương', 'Mục', 'Trang', 'Đề', 'Mã đề'];

const _units = [
  'km/h', 'm/s', 'm/s²', 'km²', 'cm²', 'mm²', 'dm²', 'm²', 'km³', 'cm³', 'dm³', 'm³', //
  'km', 'dm', 'cm', 'mm', 'nm', 'µm', 'm',
  'kg', 'mg', 'g', 'tấn', 'tạ', 'yến',
  'ml', 'l', 'lít',
  'giờ', 'phút', 'giây', 'ngày', 'tuần', 'tháng', 'năm', 'h', 'min', 's', 'ms',
  '°C', '°F', 'K', '°', '%', '‰',
  'kWh', 'kW', 'MW', 'W', 'kJ', 'J', 'kN', 'N', 'Pa', 'kPa', 'atm', 'V', 'mA', 'A', 'Ω', 'Hz', 'kHz', 'MHz', 'mol',
  'đồng', 'đ', 'VNĐ', 'USD',
];

String _lower(String s) => s[0].toLowerCase() + s.substring(1);

final _labelRe = RegExp(
  '(^|[^\\p{L}])(${{
    for (final l in _labels) ...[l, _lower(l)],
  }.map(RegExp.escape).join('|')}) (?=(?:\\d|[IVXLC]+\\b))',
  unicode: true,
);

final _unitRe = RegExp(
  '(\\d) (${([..._units]..sort((a, b) => b.length - a.length)).map(RegExp.escape).join('|')})(?![\\p{L}\\p{N}])',
  unicode: true,
);

/// Glues a label and its number ("Câu 3", "Hình 1.2") and a number and its
/// unit ("5 cm", "2,5 kg") with a no-break space.
String typeset(String text) => text
    .replaceAllMapped(_labelRe, (m) => '${m[1]}${m[2]}$nbsp')
    .replaceAllMapped(_unitRe, (m) => '${m[1]}$nbsp${m[2]}');

/// Inside TeX a comma between two digits is a decimal comma: `2,5` →
/// `2{,}5`, so it is not spaced like punctuation.
String decimalCommaTex(String tex) => tex.replaceAllMapped(RegExp(r'(\d),(?=\d)'), (m) => '${m[1]}{,}');
