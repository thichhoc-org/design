import 'dart:convert';
import 'dart:ui' as ui;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:qr/qr.dart';

import '../foundation/metrics.dart';
import '../icons.dart';
import '../strings.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'button.dart';
import 'spinner.dart';

/// [ThQRCode] states.
enum ThQRStatus {
  /// The code, ready to scan (the default).
  active,

  /// A veil and a spinner while a new code is fetched.
  loading,

  /// A veil, "Mã QR đã hết hạn" and, with `onRefresh`, a "Làm mới" button.
  expired,
}

/// A QR code with the thichhoc daisy in the centre, error correction H.
/// React's `QRCode`; both draw the same matrix for the same text. Spec:
/// docs/components/qr-code.md.
///
/// Always dark modules on a light plate (light `ink` on light `paper-card`),
/// in both schemes: scanners expect it. [png] and [svg] export the same
/// drawing; saving or sharing the bytes is the app's job.
class ThQRCode extends StatelessWidget {
  const ThQRCode({
    required this.value,
    this.size = defaultSize,
    this.logo = true,
    this.status = ThQRStatus.active,
    this.onRefresh,
    this.label,
    super.key,
  });

  /// The text encoded (UTF-8, byte mode).
  final String value;

  /// Side of the plate.
  final double size;

  /// Draw the daisy in the centre (clearing the modules under it).
  final bool logo;

  final ThQRStatus status;

  /// Shows "Làm mới" on an expired code.
  final VoidCallback? onRefresh;

  /// Accessible name; null = "Mã QR: [value]".
  final String? label;

  /// 40 units.
  static const defaultSize = Sp.x10 * 4;

  /// Light modules around the code, in modules (the standard's 4).
  static const quietZone = 4;

  /// The daisy's width as a share of the code (rounded to an odd number of
  /// modules, so it centres): about 6 % of the modules.
  static const logoShare = 0.24;

  /// The bundled daisy tile, generated from @thichhoc-org/brand.
  static const logoAsset = 'assets/brand/qr_logo.svg';

  /// The modules of [value] at ECC H, `true` = dark, without the quiet zone:
  /// the `qr` package's encoding with the mask the web's uqr picks (the
  /// standard's lowest penalty), so both platforms draw the same code.
  static List<List<bool>> matrix(String value) {
    final code = QrCode(payload: QrPayload.fromString(value), errorCorrectLevel: QrErrorCorrectLevel.high);
    List<List<bool>>? best;
    var lowest = 1 << 30;
    for (var mask = 0; mask < 8; mask++) {
      final image = QrImage.withMaskPattern(code, mask);
      final n = image.moduleCount;
      final grid = [
        for (var y = 0; y < n; y++) [for (var x = 0; x < n; x++) image.isDark(y, x)],
      ];
      final p = _penalty(grid);
      if (p < lowest) {
        lowest = p;
        best = grid;
      }
    }
    return best!;
  }

  /// Side, in modules, of the square cleared for the daisy in an [n]-module code.
  static int logoModules(int n) => 2 * ((n * logoShare - 1) / 2).round() + 1;

  /// The code as a standalone SVG string (the daisy embedded as a data URI).
  static Future<String> svg(String value, {bool logo = true}) async {
    final m = matrix(value);
    final n = m.length;
    final total = n + 2 * quietZone;
    final k = logo ? logoModules(n) : 0;
    final o = (n - k) ~/ 2;
    final d = StringBuffer();
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        if (!_dark(m, x, y, o, k) || (x > 0 && _dark(m, x - 1, y, o, k))) continue;
        var w = 1;
        while (x + w < n && _dark(m, x + w, y, o, k)) {
          w++;
        }
        d.write('M${x + quietZone} ${y + quietZone}h${w}v1h-${w}z');
      }
    }
    final image = logo
        ? '<image x="${o + quietZone + .5}" y="${o + quietZone + .5}" width="${k - 1}" height="${k - 1}" '
              'href="data:image/svg+xml;base64,${base64Encode(utf8.encode(await _logoSvg()))}"/>'
        : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 $total $total" shape-rendering="crispEdges">'
        '<rect width="$total" height="$total" fill="${_hex(ThColors.light.paperCard)}"/>'
        '<path fill="${_hex(ThColors.light.ink)}" d="$d"/>$image</svg>';
  }

  /// The code as a PNG, [size] pixels square, quiet zone included.
  static Future<Uint8List> png(String value, {int size = 1024, bool logo = true}) async {
    final m = matrix(value);
    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder);
    final side = size.toDouble();
    _paintCode(canvas, side, m, logo: logo);
    if (logo) {
      final info = await vg.loadPicture(SvgStringLoader(await _logoSvg()), null);
      final tile = _logoRect(side, m.length);
      canvas
        ..save()
        ..translate(tile.left, tile.top)
        ..scale(tile.width / info.size.width, tile.height / info.size.height)
        ..drawPicture(info.picture)
        ..restore();
      info.picture.dispose();
    }
    final picture = recorder.endRecording();
    final image = await picture.toImage(size, size);
    picture.dispose();
    final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
    image.dispose();
    return bytes!.buffer.asUint8List();
  }

  static Future<String> _logoSvg() => rootBundle.loadString('packages/${ThFonts.package}/$logoAsset');

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final m = matrix(value);
    final name = label ?? thFormat(th.strings.qrCode, {'value': value});
    final inner = size - 2 * Th.border;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        border: Border.all(color: th.colors.rule, width: Th.border),
        borderRadius: BorderRadius.circular(ThRadius.md),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(ThRadius.md - Th.border),
        child: ThThemeScope(
          scheme: ThScheme.light,
          child: Stack(
            fit: StackFit.expand,
            children: [
              Semantics(
                image: true,
                label: name,
                child: CustomPaint(
                  painter: _QRPainter(m, logo: logo),
                  child: logo
                      ? CustomSingleChildLayout(
                          delegate: _LogoLayout(_logoRect(inner, m.length)),
                          child: SvgPicture.asset(logoAsset, package: ThFonts.package, excludeFromSemantics: true),
                        )
                      : null,
                ),
              ),
              if (status != ThQRStatus.active) _Veil(status: status, onRefresh: onRefresh),
            ],
          ),
        ),
      ),
    );
  }
}

/// Whether module (x, y) is dark once the daisy's k×k square at (o, o) is cleared.
bool _dark(List<List<bool>> m, int x, int y, int o, int k) => m[y][x] && !(x >= o && x < o + k && y >= o && y < o + k);

/// Where the daisy tile goes on a [side]-wide plate of an [n]-module code:
/// k − 1 modules wide, half a module of ground around it.
Rect _logoRect(double side, int n) {
  final unit = side / (n + 2 * ThQRCode.quietZone);
  final k = ThQRCode.logoModules(n);
  final o = (n - k) ~/ 2 + ThQRCode.quietZone;
  return Rect.fromLTWH((o + .5) * unit, (o + .5) * unit, (k - 1) * unit, (k - 1) * unit);
}

void _paintCode(Canvas canvas, double side, List<List<bool>> m, {required bool logo}) {
  final n = m.length;
  final unit = side / (n + 2 * ThQRCode.quietZone);
  final k = logo ? ThQRCode.logoModules(n) : 0;
  final o = (n - k) ~/ 2;
  canvas.drawRect(Offset.zero & Size.square(side), Paint()..color = ThColors.light.paperCard);
  final ink = Paint()
    ..color = ThColors.light.ink
    ..isAntiAlias = false;
  final path = Path();
  for (var y = 0; y < n; y++) {
    for (var x = 0; x < n; x++) {
      if (!_dark(m, x, y, o, k) || (x > 0 && _dark(m, x - 1, y, o, k))) continue;
      var w = 1;
      while (x + w < n && _dark(m, x + w, y, o, k)) {
        w++;
      }
      path.addRect(Rect.fromLTWH((x + ThQRCode.quietZone) * unit, (y + ThQRCode.quietZone) * unit, w * unit, unit));
    }
  }
  canvas.drawPath(path, ink);
}

String _hex(Color c) => '#${(c.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';

class _QRPainter extends CustomPainter {
  _QRPainter(this.matrix, {required this.logo});

  final List<List<bool>> matrix;
  final bool logo;

  @override
  void paint(Canvas canvas, Size size) => _paintCode(canvas, size.width, matrix, logo: logo);

  @override
  bool shouldRepaint(_QRPainter old) => old.logo != logo || !identical(old.matrix, matrix);
}

class _LogoLayout extends SingleChildLayoutDelegate {
  _LogoLayout(this.rect);

  final Rect rect;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) => BoxConstraints.tight(rect.size);

  @override
  Offset getPositionForChild(Size size, Size childSize) => rect.topLeft;

  @override
  bool shouldRelayout(_LogoLayout old) => old.rect != rect;
}

class _Veil extends StatelessWidget {
  const _Veil({required this.status, required this.onRefresh});

  final ThQRStatus status;
  final VoidCallback? onRefresh;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return ColoredBox(
      color: c.paperCard.withValues(alpha: Th.veilOpacity),
      child: Center(
        child: status == ThQRStatus.loading
            ? const ThSpinner()
            : Container(
                margin: const EdgeInsets.all(Sp.x2),
                padding: const EdgeInsets.all(Sp.x2),
                decoration: BoxDecoration(color: c.paperCard, borderRadius: BorderRadius.circular(ThRadius.sm)),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  spacing: Sp.x2,
                  children: [
                    Text(
                      th.strings.qrExpired,
                      textAlign: TextAlign.center,
                      style: th.text.small.copyWith(color: c.ink),
                    ),
                    if (onRefresh case final refresh?)
                      ThButton(
                        label: th.strings.refresh,
                        size: ThButtonSize.sm,
                        variant: ThButtonVariant.secondary,
                        leading: const Icon(ThIcons.refresh),
                        onPressed: refresh,
                      ),
                  ],
                ),
              ),
      ),
    );
  }
}

// ---- mask choice: the standard's penalty, as uqr (Nayuki) computes it ----

const _n1 = 3;
const _n2 = 3;
const _n3 = 40;
const _n4 = 10;

int _penalty(List<List<bool>> m) {
  final size = m.length;
  var result = 0;
  for (var pass = 0; pass < 2; pass++) {
    for (var a = 0; a < size; a++) {
      var runColor = false;
      var run = 0;
      final history = List<int>.filled(7, 0);
      for (var b = 0; b < size; b++) {
        final dark = pass == 0 ? m[a][b] : m[b][a];
        if (dark == runColor) {
          run++;
          if (run == 5) {
            result += _n1;
          } else if (run > 5) {
            result++;
          }
        } else {
          _addHistory(run, history, size);
          if (!runColor) result += _countPatterns(history) * _n3;
          runColor = dark;
          run = 1;
        }
      }
      result += _terminateAndCount(runColor, run, history, size) * _n3;
    }
  }
  for (var y = 0; y < size - 1; y++) {
    for (var x = 0; x < size - 1; x++) {
      final c = m[y][x];
      if (c == m[y][x + 1] && c == m[y + 1][x] && c == m[y + 1][x + 1]) result += _n2;
    }
  }
  var dark = 0;
  for (final row in m) {
    for (final d in row) {
      if (d) dark++;
    }
  }
  final total = size * size;
  final k = ((dark * 20 - total * 10).abs() / total).ceil() - 1;
  return result + k * _n4;
}

int _countPatterns(List<int> h) {
  final n = h[1];
  final core = n > 0 && h[2] == n && h[3] == n * 3 && h[4] == n && h[5] == n;
  return (core && h[0] >= n * 4 && h[6] >= n ? 1 : 0) + (core && h[6] >= n * 4 && h[0] >= n ? 1 : 0);
}

int _terminateAndCount(bool runColor, int run, List<int> history, int size) {
  var length = run;
  if (runColor) {
    _addHistory(length, history, size);
    length = 0;
  }
  length += size;
  _addHistory(length, history, size);
  return _countPatterns(history);
}

void _addHistory(int run, List<int> history, int size) {
  final length = history[0] == 0 ? run + size : run;
  for (var i = history.length - 1; i > 0; i--) {
    history[i] = history[i - 1];
  }
  history[0] = length;
}
