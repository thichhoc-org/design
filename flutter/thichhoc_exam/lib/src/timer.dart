/// The exam clock as pure functions of the start time and "now" — the same
/// rules as React's `logic/timer.ts`. The app persists `startedAt`; a
/// reload resumes from it.
library;

/// Minutes left at which the countdown warns (and announces), largest first.
const timerWarnings = [10, 1];

/// Where a countdown stands.
enum TimerPhase {
  /// More than 10 minutes left.
  normal,

  /// 10 minutes or less.
  warning,

  /// The last minute: the clock turns `danger` and reads "Còn 1 phút".
  last,

  /// Time is up.
  over,
}

const _minute = Duration(minutes: 1);

/// Time left of an exam that started at [startedAt] and lasts [duration],
/// never below zero.
Duration remainingTime(DateTime startedAt, Duration duration, DateTime now) {
  final left = startedAt.add(duration).difference(now);
  return left.isNegative ? Duration.zero : left;
}

/// The phase for [remaining].
TimerPhase timerPhase(Duration remaining) {
  if (remaining <= Duration.zero) return TimerPhase.over;
  if (remaining <= _minute) return TimerPhase.last;
  if (remaining <= _minute * 10) return TimerPhase.warning;
  return TimerPhase.normal;
}

/// The warning (in minutes) crossed between two readings of the remaining
/// time, or null. When one gap crosses both (the app slept), the smaller —
/// more urgent — one is returned. A first reading ([before] null) crosses
/// nothing: resuming with 5 minutes left does not announce "Còn 10 phút".
int? crossedWarning(Duration? before, Duration after) {
  if (before == null) return null;
  int? crossed;
  for (final m in timerWarnings) {
    if (before > _minute * m && after <= _minute * m && after > Duration.zero) crossed = m;
  }
  return crossed;
}

/// The clock face: `m:ss` under an hour, `h:mm:ss` from an hour. A countdown
/// rounds up (`0:01` until it reaches 0); a count-up ([down] false) rounds
/// down.
String formatClock(Duration d, {bool down = true}) {
  final ms = d.inMilliseconds < 0 ? 0 : d.inMilliseconds;
  final total = down ? (ms / 1000).ceil() : ms ~/ 1000;
  final h = total ~/ 3600;
  final m = (total % 3600) ~/ 60;
  final ss = (total % 60).toString().padLeft(2, '0');
  return h > 0 ? '$h:${m.toString().padLeft(2, '0')}:$ss' : '$m:$ss';
}

/// Minutes for the spoken / written "Còn n phút" (rounded up).
int minutesLeft(Duration remaining) => (remaining.inMilliseconds / 60000).ceil();
