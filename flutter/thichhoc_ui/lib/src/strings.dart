import 'package:flutter/foundation.dart';

/// Languages with a built-in string table. Vietnamese is the default.
enum ThLocale {
  /// Tiếng Việt (default).
  vi,

  /// English.
  en,
}

/// The strings widgets show or announce on their own (a close button's
/// name, a spinner's label…). Every one is also an overridable parameter on
/// its widget; this table is only the default, chosen by the theme's locale
/// (`ThTheme.light(locale: …)`, [ThThemeScope]) and read with
/// `context.th.strings`. React keeps the same keys in `strings.ts`.
@immutable
class ThStrings {
  /// A full table; usually [vi] or [en] with [copyWith].
  const ThStrings({
    required this.close,
    required this.loading,
    required this.busy,
    required this.notifications,
    required this.externalLink,
    required this.copy,
    required this.copied,
    required this.expand,
    required this.collapse,
    required this.confirm,
    required this.cancel,
    required this.preview,
  });

  /// Close buttons of dialogs, sheets, banners and toasts; dialog barriers.
  final String close;

  /// Spinner label.
  final String loading;

  /// Read after a loading button's label (Flutter only: the web marks it
  /// `aria-busy`).
  final String busy;

  /// Name of the toast region.
  final String notifications;

  /// Hint of an external link.
  final String externalLink;

  /// Copy button of copyable text.
  final String copy;

  /// Copy button after a successful copy.
  final String copied;

  /// Expands a clamped paragraph.
  final String expand;

  /// Collapses it again.
  final String collapse;

  /// Confirming button of `ThDialog.confirm` / `ThDialog.alert`.
  final String confirm;

  /// Cancelling button of `ThDialog.confirm`.
  final String cancel;

  /// Default watermark text.
  final String preview;

  /// Tiếng Việt.
  static const vi = ThStrings(
    close: 'Đóng',
    loading: 'Đang tải',
    busy: 'Đang xử lý',
    notifications: 'Thông báo',
    externalLink: 'Mở ngoài ứng dụng',
    copy: 'Sao chép',
    copied: 'Đã sao chép',
    expand: 'Xem thêm',
    collapse: 'Thu gọn',
    confirm: 'Đồng ý',
    cancel: 'Huỷ',
    preview: 'Bản xem thử',
  );

  /// English.
  static const en = ThStrings(
    close: 'Close',
    loading: 'Loading',
    busy: 'Working',
    notifications: 'Notifications',
    externalLink: 'Opens outside the app',
    copy: 'Copy',
    copied: 'Copied',
    expand: 'Show more',
    collapse: 'Show less',
    confirm: 'OK',
    cancel: 'Cancel',
    preview: 'Preview',
  );

  /// The built-in table for [locale].
  static ThStrings of(ThLocale locale) => switch (locale) {
    ThLocale.vi => vi,
    ThLocale.en => en,
  };

  /// This table with single strings replaced.
  ThStrings copyWith({
    String? close,
    String? loading,
    String? busy,
    String? notifications,
    String? externalLink,
    String? copy,
    String? copied,
    String? expand,
    String? collapse,
    String? confirm,
    String? cancel,
    String? preview,
  }) => ThStrings(
    close: close ?? this.close,
    loading: loading ?? this.loading,
    busy: busy ?? this.busy,
    notifications: notifications ?? this.notifications,
    externalLink: externalLink ?? this.externalLink,
    copy: copy ?? this.copy,
    copied: copied ?? this.copied,
    expand: expand ?? this.expand,
    collapse: collapse ?? this.collapse,
    confirm: confirm ?? this.confirm,
    cancel: cancel ?? this.cancel,
    preview: preview ?? this.preview,
  );
}
