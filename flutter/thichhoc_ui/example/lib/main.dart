import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

import 'gallery.dart';

void main() => runApp(const GalleryApp());

/// The thichhoc_ui gallery: every widget, with a light/dark switch.
class GalleryApp extends StatefulWidget {
  const GalleryApp({super.key, this.initialDark = false});

  /// Start in dark (the switch still works).
  final bool initialDark;

  @override
  State<GalleryApp> createState() => _GalleryAppState();
}

class _GalleryAppState extends State<GalleryApp> {
  late bool _dark = widget.initialDark;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'thichhoc_ui',
      debugShowCheckedModeBanner: false,
      theme: ThTheme.light(),
      darkTheme: ThTheme.dark(),
      themeMode: _dark ? ThemeMode.dark : ThemeMode.light,
      home: GalleryPage(dark: _dark, onDarkChanged: (v) => setState(() => _dark = v)),
    );
  }
}
