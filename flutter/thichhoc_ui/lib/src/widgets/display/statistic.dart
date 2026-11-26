import 'dart:async';

import 'package:flutter/widgets.dart';

import '../../foundation/metrics.dart';
import '../../icons.dart';
import '../../number_format.dart';
import '../../strings.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../skeleton.dart';

/// [ThStatistic] and [ThCountdown] sizes.
enum ThStatisticSize {
  /// Value in `h2`. The default.
  md,

  /// Value in `h1`.
  lg,
}

/// Which way a [ThStatistic]'s delta is good.
enum ThStatisticPositive {
  /// Up is good (students, scores). The default.
  up,

  /// Down is good (late submissions, errors).
  down,
}

/// A number that matters, its name and how it moved — React's `Statistic`.
/// Spec: docs/components/statistic.md.
///
/// [value] is formatted for the theme's locale (`1.248`, `2,5` in vi) with
/// [decimals]; [valueText] is shown as is. The [delta] reads as an arrow
/// **and** a word ("↑ Tăng 12 %"), colour only adds to it.
class ThStatistic extends StatelessWidget {
  const ThStatistic({
    required this.label,
    this.value,
    this.valueText,
    this.decimals = 0,
    this.prefix,
    this.suffix,
    this.delta,
    this.deltaSuffix = '',
    this.deltaLabel,
    this.positive = ThStatisticPositive.up,
    this.size = ThStatisticSize.md,
    this.loading = false,
    super.key,
  });

  final String label;
  final num? value;

  /// A preformatted value; wins over [value].
  final String? valueText;

  /// Fraction digits of [value].
  final int decimals;

  /// Before / after the value: "đ", "%", "người".
  final String? prefix;
  final String? suffix;

  /// Signed change.
  final num? delta;

  /// After the delta amount: "%", " điểm".
  final String deltaSuffix;

  /// After the delta: "so với tháng trước".
  final String? deltaLabel;
  final ThStatisticPositive positive;
  final ThStatisticSize size;

  /// A skeleton in place of the value.
  final bool loading;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final valueStyle = (size == ThStatisticSize.md ? th.text.h2 : th.text.h1).copyWith(
      color: c.ink,
      fontFeatures: const [FontFeature.tabularFigures()],
    );
    final affix = th.text.title.copyWith(color: c.inkSoft);
    final shown =
        valueText ?? (value == null ? '' : ThNumberFormat.format(value!, decimals: decimals, locale: th.locale));

    final Widget figure;
    if (loading) {
      final lineHeight = MediaQuery.textScalerOf(context).scale(valueStyle.fontSize!) * valueStyle.height!;
      figure = ThSkeleton(width: ThSpace.unit * 30, height: lineHeight);
    } else {
      figure = Text.rich(
        TextSpan(
          children: [
            if (prefix case final p?) TextSpan(text: '$p ', style: affix),
            TextSpan(text: shown, style: valueStyle),
            if (suffix case final x?) TextSpan(text: ' $x', style: affix),
          ],
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x1,
      children: [
        Text(label, style: th.text.small.copyWith(color: c.inkSoft)),
        figure,
        if (delta case final d? when !loading) _delta(context, d, s),
      ],
    );
  }

  Widget _delta(BuildContext context, num d, ThStrings s) {
    final th = context.th;
    final c = th.colors;
    final up = d > 0;
    final good = positive == ThStatisticPositive.up ? up : d < 0;
    final color = d == 0 ? c.inkSoft : (good ? c.success : c.danger);
    final icon = d == 0 ? ThIcons.minus : (up ? ThIcons.increase : ThIcons.decrease);
    final words = d == 0
        ? s.unchanged
        : '${up ? s.increase : s.decrease} ${ThNumberFormat.format(d.abs(), decimals: 1, locale: th.locale)}$deltaSuffix';
    final style = th.text.small.copyWith(color: color);
    return Text.rich(
      TextSpan(
        style: style,
        children: [
          WidgetSpan(
            alignment: PlaceholderAlignment.middle,
            child: Padding(
              padding: const EdgeInsetsDirectional.only(end: Sp.x1),
              child: ExcludeSemantics(
                child: Icon(icon, size: ThSize.iconSm, color: color),
              ),
            ),
          ),
          TextSpan(text: words),
          if (deltaLabel case final l?)
            TextSpan(
              text: ' $l',
              style: style.copyWith(color: c.inkFaint),
            ),
        ],
      ),
    );
  }
}

/// A live countdown to [target] — React's `Countdown`, on [ThStatistic].
///
/// Shows `HH:MM:SS`, or `{n} ngày HH:MM:SS` with a day or more left; stops at
/// `00:00:00` and calls [onFinish] once when it gets there. Ticks once a
/// second. Its semantics node carries the remaining time as its value (not
/// live: it would announce every second).
class ThCountdown extends StatefulWidget {
  const ThCountdown({
    required this.label,
    required this.target,
    this.onFinish,
    this.size = ThStatisticSize.md,
    super.key,
  });

  final String label;
  final DateTime target;
  final VoidCallback? onFinish;
  final ThStatisticSize size;

  /// The clock; tests replace it.
  @visibleForTesting
  static DateTime Function() now = DateTime.now;

  /// [left] as the countdown shows it, with [strings]' day word.
  static String format(Duration left, ThStrings strings) {
    final d = left.isNegative ? Duration.zero : left;
    String two(int n) => n.toString().padLeft(2, '0');
    final clock = '${two(d.inHours % 24)}:${two(d.inMinutes % 60)}:${two(d.inSeconds % 60)}';
    return d.inDays > 0 ? '${thFormat(strings.days, {'count': d.inDays})} $clock' : clock;
  }

  @override
  State<ThCountdown> createState() => _ThCountdownState();
}

class _ThCountdownState extends State<ThCountdown> {
  Timer? _timer;
  late Duration _left;
  bool _finished = false;

  Duration _remaining() {
    final left = widget.target.difference(ThCountdown.now());
    return left.isNegative ? Duration.zero : left;
  }

  @override
  void initState() {
    super.initState();
    _left = _remaining();
    _finished = _left == Duration.zero;
    if (!_finished) _start();
  }

  void _start() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
  }

  void _tick() {
    final left = _remaining();
    setState(() => _left = left);
    if (left == Duration.zero && !_finished) {
      _finished = true;
      _timer?.cancel();
      widget.onFinish?.call();
    }
  }

  @override
  void didUpdateWidget(ThCountdown old) {
    super.didUpdateWidget(old);
    if (old.target != widget.target) {
      _left = _remaining();
      _finished = _left == Duration.zero;
      if (_finished) {
        _timer?.cancel();
      } else {
        _start();
      }
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final text = ThCountdown.format(_left, context.th.strings);
    return Semantics(
      container: true,
      label: widget.label,
      value: text,
      excludeSemantics: true,
      child: ThStatistic(label: widget.label, valueText: text, size: widget.size),
    );
  }
}
