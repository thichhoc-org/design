import 'package:material_ui/material_ui.dart';

import 'foundation/metrics.dart';
import 'licenses.dart';
import 'tokens.g.dart';

/// The text styles of the type scale ([ThText]) resolved for one colour
/// scheme, so `context.th.text.body` is ready to use.
///
/// Default colours follow the token docs: headings, titles and labels in
/// `ink`; running text in `inkSoft`; captions in `inkFaint`. Recolour with
/// `.copyWith(color: …)`.
@immutable
class ThTextStyles {
  /// Builds every style of the scale for [colors].
  ThTextStyles(ThColors colors)
    : display = ThText.display.style(color: colors.ink),
      h1 = ThText.h1.style(color: colors.ink),
      h2 = ThText.h2.style(color: colors.ink),
      h3 = ThText.h3.style(color: colors.ink),
      title = ThText.title.style(color: colors.ink),
      lead = ThText.lead.style(color: colors.inkSoft),
      body = ThText.body.style(color: colors.inkSoft),
      reading = ThText.reading.style(color: colors.inkSoft),
      label = ThText.label.style(color: colors.ink),
      small = ThText.small.style(color: colors.inkSoft),
      caption = ThText.caption.style(color: colors.inkFaint),
      mono = ThText.small.style(color: colors.ink).copyWith(fontFamily: ThFonts.mono, package: ThFonts.package);

  /// Hero headline, one per page.
  final TextStyle display;

  /// Page title.
  final TextStyle h1;

  /// Section title.
  final TextStyle h2;

  /// Sub-section, card group title.
  final TextStyle h3;

  /// Card title, dialog title, app bar title.
  final TextStyle title;

  /// The paragraph under a page title.
  final TextStyle lead;

  /// Default UI and app body text.
  final TextStyle body;

  /// Long-form text in a reading column.
  final TextStyle reading;

  /// Buttons, form labels, tabs.
  final TextStyle label;

  /// Helper text, metadata.
  final TextStyle small;

  /// Captions, badges, timestamps. The smallest size allowed.
  final TextStyle caption;

  /// Code and numbers that must align: JetBrains Mono at the `small` size.
  final TextStyle mono;

  static final Map<ThColors, ThTextStyles> _cache = {};

  /// Cached styles for [colors] (a theme rebuild does not reallocate them).
  static ThTextStyles of(ThColors colors) => _cache.putIfAbsent(colors, () => ThTextStyles(colors));
}

/// Registers [ThColors] on a [ThemeData] so widgets read the scheme with
/// `context.th.colors`, and animates it when the theme changes.
@immutable
class ThThemeExtension extends ThemeExtension<ThThemeExtension> {
  /// Wraps [colors].
  const ThThemeExtension(this.colors);

  /// The colour scheme in use.
  final ThColors colors;

  @override
  ThThemeExtension copyWith({ThColors? colors}) => ThThemeExtension(colors ?? this.colors);

  @override
  ThThemeExtension lerp(covariant ThThemeExtension? other, double t) =>
      other == null ? this : ThThemeExtension(ThColors.lerp(colors, other.colors, t));
}

/// Everything a widget reads from the theme: `context.th`.
@immutable
class ThThemeData {
  /// Built by `context.th`; tests may build one by hand.
  const ThThemeData({required this.colors, required this.brightness, required this.reduceMotion});

  /// The colour scheme in use.
  final ThColors colors;

  /// Light or dark.
  final Brightness brightness;

  /// True when the platform asks for reduced motion
  /// (`MediaQuery.disableAnimations`). [duration] already honours it.
  final bool reduceMotion;

  /// Whether this is the dark scheme.
  bool get isDark => brightness == Brightness.dark;

  /// The type scale in this scheme's colours.
  ThTextStyles get text => ThTextStyles.of(colors);

  /// [d] (a [ThMotion] duration), or zero under reduced motion.
  Duration duration(Duration d) => reduceMotion ? Duration.zero : d;
}

/// `context.th` — colours, text styles and motion for the current theme.
extension ThContext on BuildContext {
  /// The thichhoc theme. Falls back to the light or dark token scheme (by
  /// [ThemeData.brightness]) when the app did not use [ThTheme].
  ThThemeData get th {
    final theme = Theme.of(this);
    final colors =
        theme.extension<ThThemeExtension>()?.colors ??
        (theme.brightness == Brightness.dark ? ThColors.dark : ThColors.light);
    return ThThemeData(
      colors: colors,
      brightness: theme.brightness,
      reduceMotion: MediaQuery.maybeDisableAnimationsOf(this) ?? false,
    );
  }
}

/// The [ThemeData] for thichhoc apps:
///
/// ```dart
/// MaterialApp(theme: ThTheme.light(), darkTheme: ThTheme.dark());
/// ```
///
/// Material stays the plumbing (text input, scrolling, navigation); the `Th*`
/// widgets draw themselves from tokens. Ripples and scroll tints are off so a
/// stray Material widget does not look foreign next to them.
abstract final class ThTheme {
  /// The light scheme (the default for every app).
  static ThemeData light({ThColors colors = ThColors.light}) => build(Brightness.light, colors);

  /// The dark scheme. Pass it as `darkTheme` only once the app was checked in
  /// dark (see docs/architecture.md, "Dark mode is opt-in").
  static ThemeData dark({ThColors colors = ThColors.dark}) => build(Brightness.dark, colors);

  /// A theme for [brightness] from any [colors] (e.g. a `copyWith` of a token
  /// scheme).
  static ThemeData build(Brightness brightness, ThColors colors) {
    ThLicenses.register();
    final c = colors;
    final t = ThTextStyles.of(c);
    final scheme = ColorScheme(
      brightness: brightness,
      primary: c.accent,
      onPrimary: c.onAccent,
      primaryContainer: c.accentSoft,
      onPrimaryContainer: c.accent,
      secondary: c.accent,
      onSecondary: c.onAccent,
      secondaryContainer: c.accentSoft,
      onSecondaryContainer: c.accent,
      tertiary: c.leaf,
      onTertiary: c.onAccent,
      error: c.danger,
      onError: c.onAccent,
      errorContainer: c.dangerSoft,
      onErrorContainer: c.danger,
      surface: c.paper,
      onSurface: c.ink,
      onSurfaceVariant: c.inkSoft,
      surfaceContainerLowest: c.paperCard,
      surfaceContainerLow: c.paperCard,
      surfaceContainer: c.paperCard,
      surfaceContainerHigh: c.paperShade,
      surfaceContainerHighest: c.paperShade,
      outline: c.ruleStrong,
      outlineVariant: c.rule,
      scrim: c.scrim,
      shadow: c.scrim,
      inverseSurface: c.ink,
      onInverseSurface: c.paper,
      inversePrimary: c.accentSoft,
      surfaceTint: Th.transparent,
    );
    final textTheme = TextTheme(
      displayLarge: t.display,
      displayMedium: t.h1,
      displaySmall: t.h2,
      headlineLarge: t.h1,
      headlineMedium: t.h2,
      headlineSmall: t.h3,
      titleLarge: t.h3,
      titleMedium: t.title,
      titleSmall: t.label,
      bodyLarge: t.body,
      bodyMedium: t.body,
      bodySmall: t.small,
      labelLarge: t.label,
      labelMedium: t.caption,
      labelSmall: t.caption,
    );
    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      fontFamily: 'packages/${ThFonts.package}/${ThFonts.body}',
      textTheme: textTheme,
      primaryTextTheme: textTheme,
      scaffoldBackgroundColor: c.paper,
      canvasColor: c.paper,
      cardColor: c.paperCard,
      dividerColor: c.rule,
      focusColor: c.pollen,
      splashFactory: NoSplash.splashFactory,
      splashColor: Th.transparent,
      highlightColor: Th.transparent,
      hoverColor: c.paperShade,
      materialTapTargetSize: MaterialTapTargetSize.padded,
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: c.accent,
        selectionColor: c.accentSoft,
        selectionHandleColor: c.accent,
      ),
      dividerTheme: DividerThemeData(color: c.rule, space: 1, thickness: 1),
      iconTheme: IconThemeData(color: c.inkSoft, size: ThSize.icon),
      appBarTheme: AppBarTheme(
        backgroundColor: c.paper,
        foregroundColor: c.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
        titleTextStyle: t.title,
      ),
      extensions: [ThThemeExtension(c)],
    );
  }
}
