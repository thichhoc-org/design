import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_exam/thichhoc_exam.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// The reference exam, as an app would load it.
const examAsset = '../../../packages/exam/examples/toan-12-giua-ki-1.json';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final exam = Exam.parse(await rootBundle.loadString(examAsset));
  runApp(ExamDemoApp(exam: exam));
}

/// The demo: the reference exam with a mode switch and a light/dark switch.
/// It plays the app's part — it owns the answers, the flags and the start
/// time, and "saves" on every change.
class ExamDemoApp extends StatefulWidget {
  const ExamDemoApp({
    required this.exam,
    super.key,
    this.initialDark = false,
    this.initialMode = ExamMode.exam,
    this.initialAnswers = const {},
    this.startedAt,
    this.clock,
  });

  final Exam exam;
  final bool initialDark;
  final ExamMode initialMode;
  final Map<String, ExamAnswer> initialAnswers;

  /// Defaults to when the demo opened.
  final DateTime? startedAt;

  /// "Now" for the timer (tests).
  final DateTime Function()? clock;

  @override
  State<ExamDemoApp> createState() => _ExamDemoAppState();
}

class _ExamDemoAppState extends State<ExamDemoApp> {
  late bool _dark = widget.initialDark;
  late ExamMode _mode = widget.initialMode;
  late DateTime _startedAt = widget.startedAt ?? DateTime.now();
  late final _answers = <String, ExamAnswer>{...widget.initialAnswers};
  final _flagged = <String>{};
  ExamSaveState? _save;

  void _answer(String id, ExamAnswer? a) => setState(() {
    a == null ? _answers.remove(id) : _answers[id] = a;
    _save = ExamSaveState.saved;
  });

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'thichhoc_exam',
      debugShowCheckedModeBanner: false,
      theme: ThTheme.light(),
      darkTheme: ThTheme.dark(),
      themeMode: _dark ? ThemeMode.dark : ThemeMode.light,
      home: Scaffold(
        body: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(ThSpace.gutter, ThSpace.unit * 2, ThSpace.gutter, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: ThSpace.unit,
                  children: [
                    ThSegmentedControl<ExamMode>(
                      label: 'Chế độ',
                      expand: true,
                      size: ThSegmentedControlSize.sm,
                      value: _mode,
                      onChanged: (m) => setState(() {
                        _mode = m;
                        if (m != ExamMode.review) _startedAt = widget.startedAt ?? DateTime.now();
                      }),
                      options: const [
                        ThSegmentedOption(value: ExamMode.practice, label: 'Luyện tập'),
                        ThSegmentedOption(value: ExamMode.exam, label: 'Thi thử'),
                        ThSegmentedOption(value: ExamMode.review, label: 'Xem lại'),
                      ],
                    ),
                    ThSwitch(label: 'Giao diện tối', value: _dark, onChanged: (v) => setState(() => _dark = v)),
                  ],
                ),
              ),
              Expanded(
                child: ExamView(
                  key: ValueKey(_mode),
                  exam: widget.exam,
                  mode: _mode,
                  answers: Map.unmodifiable(_answers),
                  onAnswer: _answer,
                  onSubmit: (_) => setState(() => _mode = ExamMode.review),
                  startedAt: _startedAt,
                  clock: widget.clock,
                  flagged: _flagged,
                  onFlagChange: (id, on) => setState(() => on ? _flagged.add(id) : _flagged.remove(id)),
                  saveState: _save,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
