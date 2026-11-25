import 'package:material_ui/material_ui.dart';

import 'foundation/metrics.dart';
import 'licenses.dart';
import 'strings.dart';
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

/// Density: the size of controls, rows and insets (tokens.json `density`).
enum ThDensity {
  /// The default.
  comfortable,

  /// Smaller controls, rows and insets for dense, pointer-first views
  /// (admin tables, toolbars, desktop settings). Hit targets stay 44.
  compact;

  /// The sizes for this density.
  ThDensityValues get sizes => switch (this) {
    ThDensity.comfortable => ThDensityValues.comfortable,
    ThDensity.compact => ThDensityValues.compact,
  };
}

/// The colour scheme: React's `scheme` prop. `auto` follows the platform.
enum ThScheme {
  /// The default.
  light,

  /// Opt-in: docs/architecture.md, "Dark mode is opt-in".
  dark,

  /// Follows the platform brightness.
  auto;

  /// The matching [ThemeMode] for `MaterialApp.themeMode`.
  ThemeMode get themeMode => switch (this) {
    ThScheme.light => ThemeMode.light,
    ThScheme.dark => ThemeMode.dark,
    ThScheme.auto => ThemeMode.system,
  };
}

/// Registers [ThColors] — and the density, strings and motion setting — on
/// a [ThemeData] so widgets read them with `context.th`, and animates the
/// colours when the theme changes.
@immutable
class ThThemeExtension extends ThemeExtension<ThThemeExtension> {
  /// Wraps [colors]; the other settings default to comfortable, Vietnamese
  /// and the platform's motion setting.
  const ThThemeExtension(
    this.colors, {
    this.density = ThDensity.comfortable,
    this.locale = ThLocale.vi,
    this.strings = ThStrings.vi,
    this.reduceMotion = false,
  });

  /// The colour scheme in use.
  final ThColors colors;

  /// Size of controls, rows and insets.
  final ThDensity density;

  /// The language of [strings].
  final ThLocale locale;

  /// The built-in strings (the [locale] table plus any overrides).
  final ThStrings strings;

  /// Force reduced motion (an in-app setting). False follows the platform;
  /// the platform asking for it always wins.
  final bool reduceMotion;

  @override
  ThThemeExtension copyWith({
    ThColors? colors,
    ThDensity? density,
    ThLocale? locale,
    ThStrings? strings,
    bool? reduceMotion,
  }) => ThThemeExtension(
    colors ?? this.colors,
    density: density ?? this.density,
    locale: locale ?? this.locale,
    strings: strings ?? this.strings,
    reduceMotion: reduceMotion ?? this.reduceMotion,
  );

  @override
  ThThemeExtension lerp(covariant ThThemeExtension? other, double t) {
    if (other == null) return this;
    // Only colours animate; the other settings switch halfway.
    final to = t < .5 ? this : other;
    return to.copyWith(colors: ThColors.lerp(colors, other.colors, t));
  }
}

/// Everything a widget reads from the theme: `context.th`.
@immutable
class ThThemeData {
  /// Built by `context.th`; tests may build one by hand.
  const ThThemeData({
    required this.colors,
    required this.brightness,
    required this.reduceMotion,
    this.density = ThDensity.comfortable,
    this.locale = ThLocale.vi,
    this.strings = ThStrings.vi,
  });

  /// The colour scheme in use.
  final ThColors colors;

  /// Light or dark.
  final Brightness brightness;

  /// True when the platform asks for reduced motion
  /// (`MediaQuery.disableAnimations`) or the theme forces it. [duration]
  /// already honours it.
  final bool reduceMotion;

  /// Size of controls, rows and insets.
  final ThDensity density;

  /// The language of [strings].
  final ThLocale locale;

  /// The built-in strings: close, loading, copy…
  final ThStrings strings;

  /// The sizes that follow [density]: control heights, row height, inset.
  ThDensityValues get sizes => density.sizes;

  /// Whether this is the dark scheme.
  bool get isDark => brightness == Brightness.dark;

  /// The type scale in this scheme's colours.
  ThTextStyles get text => ThTextStyles.of(colors);

  /// [d] (a [ThMotion] duration), or zero under reduced motion.
  Duration duration(Duration d) => reduceMotion ? Duration.zero : d;
}

/// `context.th` — colours, text styles, density, strings and motion for the
/// current theme.
extension ThContext on BuildContext {
  /// The thichhoc theme. Falls back to the light or dark token scheme (by
  /// [ThemeData.brightness]) when the app did not use [ThTheme].
  ThThemeData get th {
    final theme = Theme.of(this);
    final ext = theme.extension<ThThemeExtension>();
    final colors = ext?.colors ?? (theme.brightness == Brightness.dark ? ThColors.dark : ThColors.light);
    return ThThemeData(
      colors: colors,
      brightness: theme.brightness,
      reduceMotion: (ext?.reduceMotion ?? false) || (MediaQuery.maybeDisableAnimationsOf(this) ?? false),
      density: ext?.density ?? ThDensity.comfortable,
      locale: ext?.locale ?? ThLocale.vi,
      strings: ext?.strings ?? ThStrings.vi,
    );
  }
}

/// The [ThemeData] for thichhoc apps — React's `ThemeProvider` at the root:
///
/// ```dart
/// MaterialApp(
///   theme: ThTheme.light(density: ThDensity.compact, locale: ThLocale.en),
///   darkTheme: ThTheme.dark(),
///   themeMode: ThScheme.auto.themeMode,
/// );
/// ```
///
/// Material stays the plumbing (text input, scrolling, navigation); the `Th*`
/// widgets draw themselves from tokens. Ripples and scroll tints are off so a
/// stray Material widget does not look foreign next to them. Change the
/// settings for one subtree with [ThThemeScope].
abstract final class ThTheme {
  /// The light scheme (the default for every app).
  static ThemeData light({
    ThColors colors = ThColors.light,
    ThDensity density = ThDensity.comfortable,
    ThLocale locale = ThLocale.vi,
    ThStrings? strings,
    bool reduceMotion = false,
  }) => build(Brightness.light, colors, density: density, locale: locale, strings: strings, reduceMotion: reduceMotion);

  /// The dark scheme. Pass it as `darkTheme` only once the app was checked in
  /// dark (see docs/architecture.md, "Dark mode is opt-in").
  static ThemeData dark({
    ThColors colors = ThColors.dark,
    ThDensity density = ThDensity.comfortable,
    ThLocale locale = ThLocale.vi,
    ThStrings? strings,
    bool reduceMotion = false,
  }) => build(Brightness.dark, colors, density: density, locale: locale, strings: strings, reduceMotion: reduceMotion);

  /// A theme for [brightness] from any [colors] (e.g. a `copyWith` of a token
  /// scheme). [strings] defaults to the [locale] table.
  static ThemeData build(
    Brightness brightness,
    ThColors colors, {
    ThDensity density = ThDensity.comfortable,
    ThLocale locale = ThLocale.vi,
    ThStrings? strings,
    bool reduceMotion = false,
  }) {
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
      extensions: [
        ThThemeExtension(
          c,
          density: density,
          locale: locale,
          strings: strings ?? ThStrings.of(locale),
          reduceMotion: reduceMotion,
        ),
      ],
    );
  }
}

/// Changes the thichhoc settings for one subtree — React's nested
/// `ThemeProvider`. Every setting left null is inherited. Unlike the web, a
/// [scheme] works on a subtree too (a dark preview card): the theme is
/// rebuilt for it.
class ThThemeScope extends StatelessWidget {
  const ThThemeScope({
    required this.child,
    this.scheme,
    this.density,
    this.locale,
    this.strings,
    this.reduceMotion,
    super.key,
  });

  final ThScheme? scheme;
  final ThDensity? density;

  /// Switches the built-in strings to this locale's table (then [strings]).
  final ThLocale? locale;

  /// Replace single strings: `ThStrings.vi.copyWith(preview: 'Đề minh hoạ')`.
  final ThStrings? strings;

  /// True forces reduced motion below this scope.
  final bool? reduceMotion;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final th = context.th;
    final ext = theme.extension<ThThemeExtension>() ?? ThThemeExtension(th.colors);
    final nextLocale = locale ?? ext.locale;
    final nextStrings = strings ?? (nextLocale == ext.locale ? ext.strings : ThStrings.of(nextLocale));
    final brightness = switch (scheme) {
      null => theme.brightness,
      ThScheme.light => Brightness.light,
      ThScheme.dark => Brightness.dark,
      ThScheme.auto => MediaQuery.platformBrightnessOf(context),
    };
    final colors = brightness == theme.brightness
        ? ext.colors
        : (brightness == Brightness.dark ? ThColors.dark : ThColors.light);
    final base = brightness == theme.brightness ? theme : ThTheme.build(brightness, colors);
    final next = ext.copyWith(
      colors: colors,
      density: density,
      locale: nextLocale,
      strings: nextStrings,
      reduceMotion: reduceMotion,
    );
    return Theme(
      data: base.copyWith(extensions: [...theme.extensions.values.where((e) => e is! ThThemeExtension), next]),
      child: child,
    );
  }
}
