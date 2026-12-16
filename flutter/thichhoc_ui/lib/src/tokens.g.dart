// AUTO-GENERATED from packages/tokens/src/tokens.json by packages/tokens/scripts/build.mjs.
// Do not edit by hand: change tokens.json and run `pnpm tokens`. Token set 0.1.0.
// ignore_for_file: lines_longer_than_80_chars, constant_identifier_names

import 'package:flutter/widgets.dart';

/// Token set version.
const String thTokensVersion = '0.1.0';

/// The daisy logo's own colours. Drawing the mark and large decorative areas only.
abstract final class ThBrand {
  /// The logo tile background — sage-teal.
  static const teal = Color(0xFF4A7D7B);
  /// The daisy's petals.
  static const petal = Color(0xFFFBFBF8);
  /// The gold rim around the daisy's centre.
  static const gold = Color(0xFFEAA41F);
  /// The petals' drop shadow.
  static const shadow = Color(0xFF2F5B59);
  /// Highlight stop of the radial gradient that fills the daisy's centre (inside the gold rim). Drawing the mark only.
  static const centerLight = Color(0xFFFFE14D);
  /// Middle stop of the daisy-centre gradient. Drawing the mark only.
  static const center = Color(0xFFF8CF28);
  /// Outer stop of the daisy-centre gradient, where it meets the gold rim. Drawing the mark only.
  static const centerDeep = Color(0xFFF2BF1C);
}

/// Semantic UI colours for one scheme. Plain values: lib/src/theme.dart wraps
/// them in a ThemeExtension, read them with `context.th.colors`.
@immutable
class ThColors {
  const ThColors({
    required this.paper,
    required this.paperShade,
    required this.paperCard,
    required this.ink,
    required this.inkSoft,
    required this.inkFaint,
    required this.accent,
    required this.accentStrong,
    required this.accentSoft,
    required this.onAccent,
    required this.leaf,
    required this.pollen,
    required this.rule,
    required this.ruleStrong,
    required this.success,
    required this.successSoft,
    required this.warning,
    required this.warningSoft,
    required this.danger,
    required this.dangerSoft,
    required this.level1,
    required this.level1Soft,
    required this.level2,
    required this.level2Soft,
    required this.level3,
    required this.level3Soft,
    required this.level4,
    required this.level4Soft,
    required this.level5,
    required this.level5Soft,
    required this.level6,
    required this.level6Soft,
    required this.level7,
    required this.level7Soft,
    required this.scrim,
  });

  /// Page background: petal white with a breath of teal. Never pure #fff for a whole page.
  final Color paper;
  /// Tinted surface one step from the page: featured blocks, footers, table headers, input wells. Dark: the middle of an evenly spaced ramp paper → paper-shade → paper-card (L* 9.5 → 14.0 → 19.4, about 4.5 and 5.4 apart). With shade at 15.4 and card at 18.1 the two were under 3 L* apart and shade-toned cards and wells vanished on a card.
  final Color paperShade;
  /// Raised surfaces: cards, sheets, dialogs, menus. Dark: the top of the surface ramp (L* 19.4), lifted so a card stands clear of paper-shade; no higher, or rule-strong on it drops under 3:1.
  final Color paperCard;
  /// Headings and strong text.
  final Color ink;
  /// Body text.
  final Color inkSoft;
  /// Secondary text, captions, placeholders — still AA on every surface.
  final Color inkFaint;
  /// Links, primary actions, selected state: the logo teal deepened (light) or lifted (dark) until it passes AA as text.
  final Color accent;
  /// Hover / pressed state of a filled accent action.
  final Color accentStrong;
  /// Pale accent tint: badges, selected rows, soft buttons. Accent text must stay readable on it.
  final Color accentSoft;
  /// Text and icons on a filled accent surface.
  final Color onAccent;
  /// The logo's own teal for large areas only (hero panels, the daisy disc). Not a text colour.
  final Color leaf;
  /// Daisy-centre yellow. Decoration and the keyboard focus ring's outer halo only — never text, never a focus indicator on its own (under 2:1 on every light surface).
  final Color pollen;
  /// Hairlines, dividers, card borders. Dark has no shadows, so this border is a card's edge: lifted with paper-card to keep the same step above it (about 1.4:1).
  final Color rule;
  /// Borders that must be seen: text-field outlines, checkbox boxes (WCAG 1.4.11 needs 3:1). Dark: lifted with paper-card to keep a margin above 3:1 on it.
  final Color ruleStrong;
  /// Correct answer, completed, paid.
  final Color success;
  /// Background of a success banner or badge.
  final Color successSoft;
  /// Needs attention but nothing is broken: expiring, pending.
  final Color warning;
  /// Background of a warning banner or badge.
  final Color warningSoft;
  /// Wrong answer, destructive action, error.
  final Color danger;
  /// Background of an error banner or badge.
  final Color dangerSoft;
  /// Difficulty level 1 of 7 (grey): periodic tests: mid-term, end-of-term. Seven steps in the order of the Codeforces rating colours (grey, green, cyan, blue, violet, orange, red), darkened until each passes AA as text; harder is further along. Rank, not status: always show the step number or a meter next to the colour.
  final Color level1;
  /// Tint behind level-1 text: exam covers, level chips, legend rows.
  final Color level1Soft;
  /// Difficulty level 2 of 7 (green): graduation exam, mass grade-10 entrance.
  final Color level2;
  /// Tint behind level-2 text: exam covers, level chips, legend rows.
  final Color level2Soft;
  /// Difficulty level 3 of 7 (cyan): aptitude tests, common papers of specialised-school entrance. Same values as accent / accent-soft on purpose: the brand teal sits on the ladder's cyan step.
  final Color level3;
  /// Tint behind level-3 text: exam covers, level chips, legend rows.
  final Color level3Soft;
  /// Difficulty level 4 of 7 (blue): district contests, the major paper of specialised-school entrance.
  final Color level4;
  /// Tint behind level-4 text: exam covers, level chips, legend rows.
  final Color level4Soft;
  /// Difficulty level 5 of 7 (violet): provincial gifted-student contests.
  final Color level5;
  /// Tint behind level-5 text: exam covers, level chips, legend rows.
  final Color level5Soft;
  /// Difficulty level 6 of 7 (orange): national olympiad.
  final Color level6;
  /// Tint behind level-6 text: exam covers, level chips, legend rows.
  final Color level6Soft;
  /// Difficulty level 7 of 7 (red): team selection and international olympiads.
  final Color level7;
  /// Tint behind level-7 text: exam covers, level chips, legend rows.
  final Color level7Soft;
  /// Behind modals and sheets; consumers apply their own opacity (about 45%).
  final Color scrim;

  static const light = ThColors(
    paper: Color(0xFFF6F9F8),
    paperShade: Color(0xFFE6EFEC),
    paperCard: Color(0xFFFFFFFF),
    ink: Color(0xFF14302E),
    inkSoft: Color(0xFF3E5957),
    inkFaint: Color(0xFF566E6B),
    accent: Color(0xFF2C6B66),
    accentStrong: Color(0xFF1F524E),
    accentSoft: Color(0xFFD5E6E2),
    onAccent: Color(0xFFFFFFFF),
    leaf: Color(0xFF4A8A84),
    pollen: Color(0xFFF2B705),
    rule: Color(0xFFCFDEDA),
    ruleStrong: Color(0xFF78928E),
    success: Color(0xFF2E7D32),
    successSoft: Color(0xFFE8F5E8),
    warning: Color(0xFF8A5A00),
    warningSoft: Color(0xFFFBEEC6),
    danger: Color(0xFFC0392B),
    dangerSoft: Color(0xFFFBE9E7),
    level1: Color(0xFF59636E),
    level1Soft: Color(0xFFECEFF2),
    level2: Color(0xFF28763A),
    level2Soft: Color(0xFFE3F2E5),
    level3: Color(0xFF2C6B66),
    level3Soft: Color(0xFFD5E6E2),
    level4: Color(0xFF2147B8),
    level4Soft: Color(0xFFE3E9FB),
    level5: Color(0xFF86279A),
    level5Soft: Color(0xFFF4E3F7),
    level6: Color(0xFF9C4D00),
    level6Soft: Color(0xFFFDEBD5),
    level7: Color(0xFFB3221B),
    level7Soft: Color(0xFFFBE4E2),
    scrim: Color(0xFF0B1A19),
  );
  static const dark = ThColors(
    paper: Color(0xFF0F1D1C),
    paperShade: Color(0xFF142725),
    paperCard: Color(0xFF1D3331),
    ink: Color(0xFFE8F1EF),
    inkSoft: Color(0xFFBCCDCA),
    inkFaint: Color(0xFF91A8A4),
    accent: Color(0xFF7CBDB5),
    accentStrong: Color(0xFF9FD0C9),
    accentSoft: Color(0xFF1F3F3B),
    onAccent: Color(0xFF0F1D1C),
    leaf: Color(0xFF4A8A84),
    pollen: Color(0xFFF2B705),
    rule: Color(0xFF2E4A47),
    ruleStrong: Color(0xFF658581),
    success: Color(0xFF7CCB80),
    successSoft: Color(0xFF1C3A20),
    warning: Color(0xFFF2C14E),
    warningSoft: Color(0xFF3A2F12),
    danger: Color(0xFFFF8F82),
    dangerSoft: Color(0xFF3D201D),
    level1: Color(0xFFB4BEC8),
    level1Soft: Color(0xFF252B31),
    level2: Color(0xFF8FD39C),
    level2Soft: Color(0xFF17311D),
    level3: Color(0xFF7CBDB5),
    level3Soft: Color(0xFF1F3F3B),
    level4: Color(0xFFA9BDF6),
    level4Soft: Color(0xFF1A2647),
    level5: Color(0xFFDFA6EC),
    level5Soft: Color(0xFF33183A),
    level6: Color(0xFFF5B36B),
    level6Soft: Color(0xFF3B2610),
    level7: Color(0xFFF5A29C),
    level7Soft: Color(0xFF3D1A18),
    scrim: Color(0xFF000000),
  );

  ThColors copyWith({
    Color? paper,
    Color? paperShade,
    Color? paperCard,
    Color? ink,
    Color? inkSoft,
    Color? inkFaint,
    Color? accent,
    Color? accentStrong,
    Color? accentSoft,
    Color? onAccent,
    Color? leaf,
    Color? pollen,
    Color? rule,
    Color? ruleStrong,
    Color? success,
    Color? successSoft,
    Color? warning,
    Color? warningSoft,
    Color? danger,
    Color? dangerSoft,
    Color? level1,
    Color? level1Soft,
    Color? level2,
    Color? level2Soft,
    Color? level3,
    Color? level3Soft,
    Color? level4,
    Color? level4Soft,
    Color? level5,
    Color? level5Soft,
    Color? level6,
    Color? level6Soft,
    Color? level7,
    Color? level7Soft,
    Color? scrim,
  }) {
    return ThColors(
      paper: paper ?? this.paper,
      paperShade: paperShade ?? this.paperShade,
      paperCard: paperCard ?? this.paperCard,
      ink: ink ?? this.ink,
      inkSoft: inkSoft ?? this.inkSoft,
      inkFaint: inkFaint ?? this.inkFaint,
      accent: accent ?? this.accent,
      accentStrong: accentStrong ?? this.accentStrong,
      accentSoft: accentSoft ?? this.accentSoft,
      onAccent: onAccent ?? this.onAccent,
      leaf: leaf ?? this.leaf,
      pollen: pollen ?? this.pollen,
      rule: rule ?? this.rule,
      ruleStrong: ruleStrong ?? this.ruleStrong,
      success: success ?? this.success,
      successSoft: successSoft ?? this.successSoft,
      warning: warning ?? this.warning,
      warningSoft: warningSoft ?? this.warningSoft,
      danger: danger ?? this.danger,
      dangerSoft: dangerSoft ?? this.dangerSoft,
      level1: level1 ?? this.level1,
      level1Soft: level1Soft ?? this.level1Soft,
      level2: level2 ?? this.level2,
      level2Soft: level2Soft ?? this.level2Soft,
      level3: level3 ?? this.level3,
      level3Soft: level3Soft ?? this.level3Soft,
      level4: level4 ?? this.level4,
      level4Soft: level4Soft ?? this.level4Soft,
      level5: level5 ?? this.level5,
      level5Soft: level5Soft ?? this.level5Soft,
      level6: level6 ?? this.level6,
      level6Soft: level6Soft ?? this.level6Soft,
      level7: level7 ?? this.level7,
      level7Soft: level7Soft ?? this.level7Soft,
      scrim: scrim ?? this.scrim,
    );
  }

  static ThColors lerp(ThColors a, ThColors b, double t) {
    return ThColors(
      paper: Color.lerp(a.paper, b.paper, t)!,
      paperShade: Color.lerp(a.paperShade, b.paperShade, t)!,
      paperCard: Color.lerp(a.paperCard, b.paperCard, t)!,
      ink: Color.lerp(a.ink, b.ink, t)!,
      inkSoft: Color.lerp(a.inkSoft, b.inkSoft, t)!,
      inkFaint: Color.lerp(a.inkFaint, b.inkFaint, t)!,
      accent: Color.lerp(a.accent, b.accent, t)!,
      accentStrong: Color.lerp(a.accentStrong, b.accentStrong, t)!,
      accentSoft: Color.lerp(a.accentSoft, b.accentSoft, t)!,
      onAccent: Color.lerp(a.onAccent, b.onAccent, t)!,
      leaf: Color.lerp(a.leaf, b.leaf, t)!,
      pollen: Color.lerp(a.pollen, b.pollen, t)!,
      rule: Color.lerp(a.rule, b.rule, t)!,
      ruleStrong: Color.lerp(a.ruleStrong, b.ruleStrong, t)!,
      success: Color.lerp(a.success, b.success, t)!,
      successSoft: Color.lerp(a.successSoft, b.successSoft, t)!,
      warning: Color.lerp(a.warning, b.warning, t)!,
      warningSoft: Color.lerp(a.warningSoft, b.warningSoft, t)!,
      danger: Color.lerp(a.danger, b.danger, t)!,
      dangerSoft: Color.lerp(a.dangerSoft, b.dangerSoft, t)!,
      level1: Color.lerp(a.level1, b.level1, t)!,
      level1Soft: Color.lerp(a.level1Soft, b.level1Soft, t)!,
      level2: Color.lerp(a.level2, b.level2, t)!,
      level2Soft: Color.lerp(a.level2Soft, b.level2Soft, t)!,
      level3: Color.lerp(a.level3, b.level3, t)!,
      level3Soft: Color.lerp(a.level3Soft, b.level3Soft, t)!,
      level4: Color.lerp(a.level4, b.level4, t)!,
      level4Soft: Color.lerp(a.level4Soft, b.level4Soft, t)!,
      level5: Color.lerp(a.level5, b.level5, t)!,
      level5Soft: Color.lerp(a.level5Soft, b.level5Soft, t)!,
      level6: Color.lerp(a.level6, b.level6, t)!,
      level6Soft: Color.lerp(a.level6Soft, b.level6Soft, t)!,
      level7: Color.lerp(a.level7, b.level7, t)!,
      level7Soft: Color.lerp(a.level7Soft, b.level7Soft, t)!,
      scrim: Color.lerp(a.scrim, b.scrim, t)!,
    );
  }
}

/// Font family names. The families are bundled in this package (see pubspec.yaml).
abstract final class ThFonts {
  /// Pass as `package:` when building a TextStyle outside ThTheme.
  static const package = 'thichhoc_ui';
  /// Headings and display text: a grotesque with enough quirk to be recognisable at large sizes.
  static const display = 'Bricolage Grotesque';
  /// Everything else: body, buttons, labels, inputs. Drawn for Vietnamese.
  static const body = 'Be Vietnam Pro';
  /// Code, numbers that must align, keyboard keys.
  static const mono = 'JetBrains Mono';
}

/// One step of the type scale. `tracking` is in em; multiply by size for letterSpacing.
@immutable
class ThTextSpec {
  const ThTextSpec({required this.size, required this.lineHeight, required this.weight, required this.tracking, required this.family});
  final double size;
  final double lineHeight;
  final FontWeight weight;
  final double tracking;
  final String family;

  /// A TextStyle in [color], with the family resolved from this package.
  TextStyle style({Color? color}) => TextStyle(
        fontFamily: family,
        package: ThFonts.package,
        fontSize: size,
        height: lineHeight,
        fontWeight: weight,
        letterSpacing: tracking * size,
        color: color,
      );
}

/// The type scale.
abstract final class ThText {
  /// Hero headline, one per page.
  static const display = ThTextSpec(size: 56.0, lineHeight: 1.04, weight: FontWeight.w600, tracking: -0.035, family: ThFonts.display);
  /// Page title.
  static const h1 = ThTextSpec(size: 40.0, lineHeight: 1.1, weight: FontWeight.w600, tracking: -0.03, family: ThFonts.display);
  /// Section title.
  static const h2 = ThTextSpec(size: 30.0, lineHeight: 1.15, weight: FontWeight.w600, tracking: -0.02, family: ThFonts.display);
  /// Sub-section, card group title.
  static const h3 = ThTextSpec(size: 22.0, lineHeight: 1.25, weight: FontWeight.w600, tracking: -0.01, family: ThFonts.display);
  /// Card title, dialog title, app bar title.
  static const title = ThTextSpec(size: 18.0, lineHeight: 1.35, weight: FontWeight.w600, tracking: 0.0, family: ThFonts.body);
  /// The paragraph under a page title.
  static const lead = ThTextSpec(size: 19.0, lineHeight: 1.6, weight: FontWeight.w400, tracking: 0.0, family: ThFonts.body);
  /// Default UI and app body text.
  static const body = ThTextSpec(size: 16.0, lineHeight: 1.6, weight: FontWeight.w400, tracking: 0.0, family: ThFonts.body);
  /// Long-form text in a reading column: legal pages, blog, postings.
  static const reading = ThTextSpec(size: 17.0, lineHeight: 1.65, weight: FontWeight.w400, tracking: 0.0, family: ThFonts.body);
  /// Buttons, form labels, tabs.
  static const label = ThTextSpec(size: 14.0, lineHeight: 1.4, weight: FontWeight.w600, tracking: 0.0, family: ThFonts.body);
  /// Helper text, metadata, table cells in dense views.
  static const small = ThTextSpec(size: 13.0, lineHeight: 1.45, weight: FontWeight.w400, tracking: 0.0, family: ThFonts.body);
  /// Captions, badges, timestamps. The smallest size allowed.
  static const caption = ThTextSpec(size: 12.0, lineHeight: 1.4, weight: FontWeight.w500, tracking: 0.01, family: ThFonts.body);
}

/// Spacing in logical pixels.
abstract final class ThSpace {
  /// Base step. Every margin and padding is a multiple of it.
  static const unit = 4.0;
  /// Horizontal page padding on phones.
  static const gutter = 16.0;
  /// Horizontal page padding from the sm breakpoint up — the frame of thichhoc.com (header, PageMain, footer), so every page's content edge lines up with the header logo.
  static const gutterWide = 24.0;
  /// Vertical gap between major page sections on desktop.
  static const section = 96.0;
  /// Inner horizontal padding of list rows and md buttons. Shrinks with density (see `density`).
  static const inset = 16.0;
}

/// Fixed sizes in logical pixels.
abstract final class ThSize {
  /// Default height of buttons, inputs, selects. Also the minimum hit target.
  static const controlMd = 44.0;
  /// Compact control height; the hit area is still padded to 44.
  static const controlSm = 36.0;
  /// Prominent call to action on landing pages and onboarding.
  static const controlLg = 52.0;
  /// Minimum touch target on every platform.
  static const hit = 44.0;
  /// Default icon size in controls and rows.
  static const icon = 20.0;
  /// Icons inline with small text.
  static const iconSm = 16.0;
  /// Standalone icons (navigation bars, feature rows, empty states): Lucide's native grid, where 20 would look thin.
  static const iconLg = 24.0;
  /// Minimum height of a list row: a title and a subtitle line with room to breathe. Shrinks with density.
  static const row = 56.0;
  /// Max width of the page frame: header, footer, wide pages.
  static const pageWidth = 1160.0;
  /// The measure for long text. Any wider and the eye loses the line on a wrap.
  static const readerWidth = 740.0;
  /// Max width of a phone-first app screen when shown on a wide display.
  static const appWidth = 480.0;
  /// Height of the app/site header bar (AppShell): a 44 control plus breathing room, as the thichhoc.com header.
  static const headerHeight = 64.0;
  /// Height of the phone bottom navigation bar (AppShell below lg), before the safe-area inset: a 44 target plus its label.
  static const bottomNavHeight = 64.0;
  /// Width of the expanded side navigation (AppShell from lg): fits a Vietnamese label of about 20 characters beside its icon.
  static const navWidth = 256.0;
}

/// Corner radii in logical pixels.
abstract final class ThRadius {
  /// Badges, chips, small inputs.
  static const sm = 8.0;
  /// Buttons, inputs, menu items.
  static const md = 12.0;
  /// Cards and panels.
  static const lg = 16.0;
  /// Large feature cards, images.
  static const xl = 20.0;
  /// Bottom sheets and dialogs.
  static const sheet = 28.0;
  /// Fully rounded: pills, avatars, switches.
  static const pill = 999.0;
}

/// Viewport widths in logical pixels.
abstract final class ThBreakpoint {
  /// Large phones in landscape; the page gutter widens from gutter to gutter-wide.
  static const sm = 640.0;
  /// Tablets: two-column layouts start.
  static const md = 768.0;
  /// Laptops: full navigation visible.
  static const lg = 1024.0;
  /// Desktop.
  static const xl = 1280.0;
}

/// Material elevation levels for the shadow tokens.
abstract final class ThElevation {
  /// Cards resting on the page.
  static const e1 = 1.0;
  /// Menus, popovers, hovered cards.
  static const e2 = 3.0;
  /// Dialogs and sheets.
  static const e3 = 6.0;
}

/// The elevation tokens' `css` shadows as BoxShadows, for widgets that draw their own surface. Light scheme only: dark uses borders and paper-card instead, so it gets none.
abstract final class ThShadow {
  /// Cards resting on the page.
  static const e1 = <BoxShadow>[BoxShadow(color: Color(0x0F14302E), offset: Offset(0.0, 1.0), blurRadius: 2.0), BoxShadow(color: Color(0x1414302E), offset: Offset(0.0, 1.0), blurRadius: 3.0)];
  /// Menus, popovers, hovered cards.
  static const e2 = <BoxShadow>[BoxShadow(color: Color(0x1414302E), offset: Offset(0.0, 4.0), blurRadius: 12.0), BoxShadow(color: Color(0x0F14302E), offset: Offset(0.0, 2.0), blurRadius: 4.0)];
  /// Dialogs and sheets.
  static const e3 = <BoxShadow>[BoxShadow(color: Color(0x2414302E), offset: Offset(0.0, 16.0), blurRadius: 40.0), BoxShadow(color: Color(0x1414302E), offset: Offset(0.0, 4.0), blurRadius: 12.0)];
}

/// The keyboard focus ring: the [inner] ring against the control (it carries the contrast), the [halo] outside it.
abstract final class ThFocus {
  /// The part of the indicator that carries the contrast: ink is 11:1 or more on every surface in both schemes, where pollen alone is under 2:1 on every light surface. It sits right against the control.
  static Color inner(ThColors c) => c.ink;
  static const innerWidth = 2.0;
  /// The brand's focus colour, the daisy's centre, outside the inner ring: it makes the ring read as thichhoc's. Decorative — the inner ring alone already passes, so a halo lost to clipping or forced-colours mode costs nothing.
  static Color halo(ThColors c) => c.pollen;
  static const haloWidth = 3.0;
  /// Gap between the control's edge and the inner ring. Zero: a gap would show whatever is behind the control — a third colour no contrast check covers — between the control and its ring.
  static const offset = 0.0;
}

/// Durations and curves. Honour MediaQuery.disableAnimationsOf(context).
abstract final class ThMotion {
  /// Hover, press, toggles.
  static const durationFast = Duration(milliseconds: 120);
  /// Most transitions: fades, small moves.
  static const durationBase = Duration(milliseconds: 200);
  /// Sheets, dialogs, page-level transitions.
  static const durationSlow = Duration(milliseconds: 320);
  /// Default easing for anything moving on screen.
  static const easeStandard = Cubic(0.2, 0.0, 0.0, 1.0);
  /// Elements arriving.
  static const easeEnter = Cubic(0.0, 0.0, 0.0, 1.0);
  /// Elements leaving.
  static const easeExit = Cubic(0.3, 0.0, 1.0, 1.0);
}

/// The sizes that change with density (tokens.json `density`). Read the
/// current ones with `context.th.sizes`; the plain ThSize / ThSpace
/// constants are the comfortable values.
@immutable
class ThDensityValues {
  const ThDensityValues({required this.controlSm, required this.controlMd, required this.controlLg, required this.row, required this.inset});

  /// Compact control height; the hit area is still padded to 44.
  final double controlSm;
  /// Default height of buttons, inputs, selects. Also the minimum hit target.
  final double controlMd;
  /// Prominent call to action on landing pages and onboarding.
  final double controlLg;
  /// Minimum height of a list row: a title and a subtitle line with room to breathe. Shrinks with density.
  final double row;
  /// Inner horizontal padding of list rows and md buttons. Shrinks with density (see `density`).
  final double inset;

  /// The default density: the ThSize / ThSpace tokens.
  static const comfortable = ThDensityValues(
    controlSm: ThSize.controlSm,
    controlMd: ThSize.controlMd,
    controlLg: ThSize.controlLg,
    row: ThSize.row,
    inset: ThSpace.inset,
  );
  /// Density `compact`.
  static const compact = ThDensityValues(
    controlSm: 32.0,
    controlMd: 36.0,
    controlLg: 44.0,
    row: 44.0,
    inset: 12.0,
  );
}

/// A canvas for published artwork and the inset platform UI covers.
@immutable
class ThFormatSpec {
  const ThFormatSpec({required this.size, required this.safe});
  final Size size;
  final EdgeInsets safe;
}

/// Social and web artwork canvases.
abstract final class ThFormat {
  /// Link preview (Open Graph) for web pages and blog posts; also Facebook link posts.
  static const og = ThFormatSpec(size: Size(1200.0, 630.0), safe: EdgeInsets.fromLTRB(40.0, 40.0, 40.0, 40.0));
  /// Square feed post: Facebook, Instagram.
  static const postSquare = ThFormatSpec(size: Size(1080.0, 1080.0), safe: EdgeInsets.fromLTRB(60.0, 60.0, 60.0, 60.0));
  /// Portrait 4:5 feed post — the largest a feed shows: Instagram, Facebook.
  static const postPortrait = ThFormatSpec(size: Size(1080.0, 1350.0), safe: EdgeInsets.fromLTRB(60.0, 60.0, 60.0, 60.0));
  /// Instagram/Facebook story: the top bar and the reply field cover the edges.
  static const story = ThFormatSpec(size: Size(1080.0, 1920.0), safe: EdgeInsets.fromLTRB(60.0, 250.0, 60.0, 340.0));
  /// Reels and TikTok: captions, the action rail on the right and the description at the bottom cover the edges.
  static const reel = ThFormatSpec(size: Size(1080.0, 1920.0), safe: EdgeInsets.fromLTRB(60.0, 220.0, 160.0, 480.0));
  /// Facebook page cover; phones crop the sides.
  static const fbCover = ThFormatSpec(size: Size(1640.0, 624.0), safe: EdgeInsets.fromLTRB(300.0, 60.0, 300.0, 60.0));
  /// Profile picture; every platform crops it to a circle.
  static const avatar = ThFormatSpec(size: Size(1080.0, 1080.0), safe: EdgeInsets.fromLTRB(160.0, 160.0, 160.0, 160.0));
  /// YouTube thumbnail; the duration badge covers the bottom-right corner.
  static const ytThumb = ThFormatSpec(size: Size(1280.0, 720.0), safe: EdgeInsets.fromLTRB(40.0, 40.0, 40.0, 40.0));
}
