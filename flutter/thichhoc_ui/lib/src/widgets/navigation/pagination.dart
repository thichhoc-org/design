import 'dart:math' as math;

import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' as m;

import '../../foundation/metrics.dart';
import '../../foundation/pressable.dart';
import '../../icons.dart';
import '../../strings.dart';
import '../../theme.dart';
import '../../tokens.g.dart';
import '../button.dart';
import '../icon_button.dart';
import 'dropdown_menu.dart';
import 'menu_host.dart';

/// [ThPagination] layouts.
enum ThPaginationVariant {
  /// Numbered page buttons between prev / next. Becomes [simple] below `sm`.
  pages,

  /// Prev, "5 / 12", next.
  simple,

  /// A "Tải thêm" button under "Đã hiện 40 / 230".
  loadMore,
}

/// [ThPagination] button sizes.
enum ThPaginationSize {
  /// `control-md` buttons. The default.
  md,

  /// `control-sm` buttons, still a 44 hit area.
  sm,
}

/// Moves through a long list one page at a time, or loads more of it. Fully
/// controlled: the caller owns [page] and [pageSize] (a table plugs it in).
/// Spec: docs/components/pagination.md.
class ThPagination extends StatelessWidget {
  const ThPagination({
    required this.page,
    required this.pageSize,
    required this.total,
    required this.onPageChanged,
    this.onPageSizeChanged,
    this.pageSizeOptions = const [10, 20, 50, 100],
    this.variant = ThPaginationVariant.pages,
    this.size = ThPaginationSize.md,
    this.siblings = 1,
    this.showTotal = false,
    this.showJumper = false,
    this.loading = false,
    this.label,
    super.key,
  });

  /// 1-based.
  final int page;
  final int pageSize;

  /// Number of rows.
  final int total;

  /// null → disabled.
  final ValueChanged<int>? onPageChanged;

  /// Given → the page-size menu shows. The caller usually resets the page to 1.
  final ValueChanged<int>? onPageSizeChanged;
  final List<int> pageSizeOptions;
  final ThPaginationVariant variant;
  final ThPaginationSize size;

  /// Page buttons each side of the current one.
  final int siblings;

  /// "21–40 trên 230".
  final bool showTotal;

  /// A "Đến trang" number field; Enter goes there (clamped).
  final bool showJumper;

  /// [ThPaginationVariant.loadMore]: the button shows a spinner.
  final bool loading;

  /// Name of the pagination; null = the theme's `strings.pagination`.
  final String? label;

  /// ⌈total / pageSize⌉, at least 1.
  int get pageCount => math.max(1, (total / math.max(1, pageSize)).ceil());

  /// The page buttons for [page] of [count]: page numbers, `null` for a "…"
  /// gap. First and last always show; the list keeps one length while the
  /// current page moves (the same algorithm as @thichhoc-org/ui).
  static List<int?> pageItems(int page, int count, {int siblings = 1}) {
    if (count <= 2 * siblings + 5) return [for (var i = 1; i <= count; i++) i];
    var left = math.max(2, page - siblings);
    var right = math.min(count - 1, page + siblings);
    if (page - siblings <= 3) {
      left = 2;
      right = 3 + 2 * siblings;
    }
    if (page + siblings >= count - 2) {
      right = count - 1;
      left = count - 2 - 2 * siblings;
    }
    return [1, if (left > 2) null, for (var i = left; i <= right; i++) i, if (right < count - 1) null, count];
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final s = th.strings;
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: label ?? s.pagination,
      child: variant == ThPaginationVariant.loadMore
          ? _loadMore(context)
          : LayoutBuilder(
              builder: (context, box) {
                final simple = variant == ThPaginationVariant.simple || box.maxWidth < ThBreakpoint.sm;
                return _paged(context, simple: simple);
              },
            ),
    );
  }

  Widget _loadMore(BuildContext context) {
    final th = context.th;
    final s = th.strings;
    final shown = math.min(page * pageSize, total);
    final change = onPageChanged;
    return Column(
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x2,
      children: [
        Text(
          thFormat(s.shown, {'shown': shown, 'total': total}),
          style: th.text.small.copyWith(color: th.colors.inkSoft),
        ),
        if (shown < total)
          ThButton(
            label: s.loadMore,
            variant: ThButtonVariant.secondary,
            size: size == ThPaginationSize.sm ? ThButtonSize.sm : ThButtonSize.md,
            loading: loading,
            onPressed: change == null ? null : () => change(page + 1),
          ),
      ],
    );
  }

  Widget _paged(BuildContext context, {required bool simple}) {
    final th = context.th;
    final c = th.colors;
    final s = th.strings;
    final count = pageCount;
    final current = page.clamp(1, count);
    final change = onPageChanged;
    void go(int p) {
      if (change != null && p != current) change(p.clamp(1, count));
    }

    final iconSize = size == ThPaginationSize.sm ? ThIconButtonSize.sm : ThIconButtonSize.md;
    final prev = ThIconButton(
      icon: ThIcons.chevronLeft,
      label: s.previousPage,
      size: iconSize,
      tooltip: false,
      onPressed: change == null || current <= 1 ? null : () => go(current - 1),
    );
    final next = ThIconButton(
      icon: ThIcons.chevronRight,
      label: s.nextPage,
      size: iconSize,
      tooltip: false,
      onPressed: change == null || current >= count ? null : () => go(current + 1),
    );
    final small = th.text.small.copyWith(color: c.inkSoft);

    final buttons = Row(
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x1,
      children: [
        prev,
        if (simple)
          Semantics(
            label: thFormat(s.pageOf, {'page': current, 'count': count}),
            child: ExcludeSemantics(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: Sp.x2),
                child: Text('$current / $count', style: th.text.label.copyWith(color: c.inkSoft)),
              ),
            ),
          )
        else
          for (final p in pageItems(current, count, siblings: siblings))
            if (p == null)
              ExcludeSemantics(
                child: SizedBox(
                  width: Sp.x6,
                  child: Text(
                    '…',
                    textAlign: TextAlign.center,
                    style: th.text.label.copyWith(color: c.inkFaint),
                  ),
                ),
              )
            else
              _PageButton(page: p, current: p == current, size: size, onPressed: change == null ? null : () => go(p)),
        next,
      ],
    );

    final extras = <Widget>[
      if (showTotal)
        Text(
          thFormat(s.range, {
            'from': total == 0 ? 0 : (current - 1) * pageSize + 1,
            'to': math.min(current * pageSize, total),
            'total': total,
          }),
          style: small,
        ),
      if (onPageSizeChanged != null) _pageSizeMenu(context),
      if (showJumper) _Jumper(count: count, size: size, onGo: change == null ? null : go),
    ];
    if (extras.isEmpty) return buttons;
    return Wrap(
      spacing: Sp.x4,
      runSpacing: Sp.x2,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [buttons, ...extras],
    );
  }

  Widget _pageSizeMenu(BuildContext context) {
    final s = context.th.strings;
    final pick = onPageSizeChanged!;
    return MenuHost(
      label: s.pageSizeLabel,
      entries: [
        for (final n in pageSizeOptions)
          ThDropdownMenuItem(
            label: thFormat(s.pageSize, {'size': n}),
            checked: n == pageSize,
            onPressed: () {
              if (n != pageSize) pick(n);
            },
          ),
      ],
      builder: (context, menu) => ThButton(
        label: thFormat(s.pageSize, {'size': pageSize}),
        variant: ThButtonVariant.secondary,
        size: ThButtonSize.sm,
        trailing: const Icon(ThIcons.chevronDown),
        onPressed: onPageChanged == null ? null : menu.toggle,
      ),
    );
  }
}

class _PageButton extends StatelessWidget {
  const _PageButton({required this.page, required this.current, required this.size, required this.onPressed});

  final int page;
  final bool current;
  final ThPaginationSize size;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final side = size == ThPaginationSize.sm ? th.sizes.controlSm : th.sizes.controlMd;
    return Pressable(
      onPressed: onPressed,
      semantics: SemanticsProperties(button: true, selected: current, label: thFormat(th.strings.page, {'page': page})),
      builder: (context, s) {
        final active = s.enabled && (s.hovered || s.pressed);
        return Opacity(
          opacity: s.enabled ? 1 : Th.disabledOpacity,
          child: HitPad(
            height: side,
            child: FocusRing(
              visible: s.focused,
              radius: ThRadius.md,
              child: AnimatedContainer(
                duration: th.duration(ThMotion.durationFast),
                constraints: BoxConstraints(minWidth: side, minHeight: side),
                padding: const EdgeInsets.symmetric(horizontal: Sp.x2),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: current ? c.accentSoft : (active ? c.paperShade : Th.transparent),
                  borderRadius: BorderRadius.circular(ThRadius.md),
                ),
                child: Text('$page', style: th.text.label.copyWith(color: current ? c.accent : c.inkSoft)),
              ),
            ),
          ),
        );
      },
    );
  }
}

/// "Đến trang [  ]": Enter goes to the typed page, clamped to 1…[count].
class _Jumper extends StatefulWidget {
  const _Jumper({required this.count, required this.size, required this.onGo});

  final int count;
  final ThPaginationSize size;
  final ValueChanged<int>? onGo;

  @override
  State<_Jumper> createState() => _JumperState();
}

class _JumperState extends State<_Jumper> {
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _submit(String text) {
    final n = int.tryParse(text.trim());
    _controller.clear();
    if (n != null) widget.onGo?.call(n.clamp(1, widget.count));
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final height = widget.size == ThPaginationSize.sm ? th.sizes.controlSm : th.sizes.controlMd;
    final enabled = widget.onGo != null;
    return Row(
      mainAxisSize: MainAxisSize.min,
      spacing: Sp.x2,
      children: [
        ExcludeSemantics(
          child: Text(th.strings.jumpTo, style: th.text.small.copyWith(color: c.inkSoft)),
        ),
        Container(
          width: Sp.x14 + Sp.x2,
          height: height,
          padding: const EdgeInsets.symmetric(horizontal: Sp.x2),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: enabled ? c.paperCard : c.paperShade,
            borderRadius: BorderRadius.circular(ThRadius.md),
            border: Border.all(color: c.ruleStrong, width: Th.border),
          ),
          child: Semantics(
            label: th.strings.jumpTo,
            child: m.TextField(
              controller: _controller,
              enabled: enabled,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              textInputAction: TextInputAction.go,
              textAlign: TextAlign.center,
              style: th.text.body.copyWith(color: c.ink),
              cursorColor: c.accent,
              decoration: const m.InputDecoration.collapsed(hintText: null),
              onSubmitted: _submit,
            ),
          ),
        ),
      ],
    );
  }
}
