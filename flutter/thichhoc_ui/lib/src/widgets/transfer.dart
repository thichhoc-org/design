import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/metrics.dart';
import '../foundation/select_parts.dart';
import '../icons.dart';
import '../strings.dart';
import '../text_match.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'checkbox.dart';
import 'icon_button.dart';
import 'search_field.dart';
import 'text_field.dart' show ThFieldSize;

/// One item of a [ThTransfer].
@immutable
class ThTransferOption<T> {
  const ThTransferOption({required this.value, required this.label, this.description, this.enabled = true});

  final T value;
  final String label;

  /// A second line ("Lớp 6A").
  final String? description;

  /// false → cannot be ticked or moved.
  final bool enabled;

  @override
  bool operator ==(Object other) =>
      other is ThTransferOption<T> &&
      other.value == value &&
      other.label == label &&
      other.description == description &&
      other.enabled == enabled;

  @override
  int get hashCode => Object.hash(value, label, description, enabled);
}

/// Two lists side by side — what is left and what is chosen — with search
/// and buttons that move the ticked items across: assigning students to a
/// class. Below the `sm` breakpoint (of the space it gets) the lists stack
/// and the buttons point down / up. Spec: docs/components/transfer.md.
class ThTransfer<T> extends StatefulWidget {
  const ThTransfer({
    required this.label,
    required this.options,
    required this.value,
    required this.onChanged,
    this.sourceTitle,
    this.targetTitle,
    this.searchable = true,
    this.listHeight,
    this.hideLabel = false,
    this.hint,
    this.error,
    super.key,
  });

  /// Names the whole control (a group).
  final String label;

  /// Every item, in display order.
  final List<ThTransferOption<T>> options;

  /// The values in the chosen (second) list.
  final List<T> value;

  /// The new chosen values, in [options] order. null → disabled.
  final ValueChanged<List<T>>? onChanged;

  /// Title of the first list; null = `strings.transferSource` ("Chưa chọn").
  final String? sourceTitle;

  /// Title of the second list; null = `strings.transferTarget` ("Đã chọn").
  final String? targetTitle;

  /// A search field per list, accent-insensitive.
  final bool searchable;

  /// Height of each scrolling list; null = six and a half rows.
  final double? listHeight;
  final bool hideLabel;
  final String? hint;
  final String? error;

  @override
  State<ThTransfer<T>> createState() => _ThTransferState<T>();
}

class _ThTransferState<T> extends State<ThTransfer<T>> {
  final _ticked = [<T>{}, <T>{}];
  final _queries = ['', ''];

  bool get _enabled => widget.onChanged != null;

  List<ThTransferOption<T>> _side(int side) {
    final chosen = widget.value.toSet();
    return [
      for (final o in widget.options)
        if (chosen.contains(o.value) == (side == 1)) o,
    ];
  }

  @override
  void didUpdateWidget(ThTransfer<T> old) {
    super.didUpdateWidget(old);
    // Ticks only live on items still in their list.
    for (final side in [0, 1]) {
      final here = {for (final o in _side(side)) o.value};
      _ticked[side].removeWhere((v) => !here.contains(v));
    }
  }

  void _move(int from) {
    final onChanged = widget.onChanged;
    final ticked = _ticked[from];
    if (onChanged == null || ticked.isEmpty) return;
    final chosen = widget.value.toSet();
    if (from == 0) {
      chosen.addAll(ticked);
    } else {
      chosen.removeAll(ticked);
    }
    setState(ticked.clear);
    onChanged([
      for (final o in widget.options)
        if (chosen.contains(o.value)) o.value,
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final strings = th.strings;
    final titles = [widget.sourceTitle ?? strings.transferSource, widget.targetTitle ?? strings.transferTarget];

    Widget list(int side) => _TransferList<T>(
      title: titles[side],
      items: _side(side),
      ticked: _ticked[side],
      query: _queries[side],
      searchable: widget.searchable,
      enabled: _enabled,
      height: widget.listHeight ?? ThSize.hit * 6.5,
      onTicked: () => setState(() {}),
      onQuery: (q) => setState(() => _queries[side] = q),
    );

    Widget button(int from, {required bool stacked}) {
      final icon = from == 0
          ? (stacked ? ThIcons.chevronDown : ThIcons.chevronRight)
          : (stacked ? ThIcons.chevronDown : ThIcons.back);
      final b = ThIconButton(
        icon: icon,
        label: thFormat(strings.moveTo, {'list': titles[1 - from]}),
        variant: ThIconButtonVariant.secondary,
        onPressed: _enabled && _ticked[from].isNotEmpty ? () => _move(from) : null,
      );
      // Stacked, "back up" is the down chevron turned over.
      return stacked && from == 1 ? RotatedBox(quarterTurns: 2, child: b) : b;
    }

    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: widget.label,
      hint: widget.error,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (!widget.hideLabel) ExcludeSemantics(child: FieldLabel(widget.label)),
          LayoutBuilder(
            builder: (context, box) {
              final stacked = box.maxWidth < ThBreakpoint.sm;
              if (stacked) {
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: Sp.x3,
                  children: [
                    list(0),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      spacing: Sp.x3,
                      children: [button(0, stacked: true), button(1, stacked: true)],
                    ),
                    list(1),
                  ],
                );
              }
              return Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                spacing: Sp.x3,
                children: [
                  Expanded(child: list(0)),
                  Column(
                    mainAxisSize: MainAxisSize.min,
                    spacing: Sp.x3,
                    children: [button(0, stacked: false), button(1, stacked: false)],
                  ),
                  Expanded(child: list(1)),
                ],
              );
            },
          ),
          // Read after a move: how many are chosen now.
          Semantics(
            liveRegion: true,
            label: thFormat(strings.selectedCount, {'count': widget.value.length}),
            child: const SizedBox.shrink(),
          ),
          FieldBelow(hint: widget.hint, error: widget.error),
        ],
      ),
    );
  }
}

class _TransferList<T> extends StatelessWidget {
  const _TransferList({
    required this.title,
    required this.items,
    required this.ticked,
    required this.query,
    required this.searchable,
    required this.enabled,
    required this.height,
    required this.onTicked,
    required this.onQuery,
  });

  final String title;
  final List<ThTransferOption<T>> items;
  final Set<T> ticked;
  final String query;
  final bool searchable;
  final bool enabled;
  final double height;
  final VoidCallback onTicked;
  final ValueChanged<String> onQuery;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    final shown = query.trim().isEmpty
        ? items
        : [
            for (final o in items)
              if (ThTextMatch.matches(o.label, query)) o,
          ];
    final tickable = [
      for (final o in shown)
        if (o.enabled) o.value,
    ];
    final tickedShown = tickable.where(ticked.contains).length;
    final all = tickable.isNotEmpty && tickedShown == tickable.length;
    final some = tickedShown > 0 && !all;

    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: title,
      child: Container(
        decoration: BoxDecoration(
          color: c.paperCard,
          borderRadius: BorderRadius.circular(ThRadius.lg),
          border: Border.all(color: c.rule, width: Th.border),
        ),
        padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x2),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              spacing: Sp.x2,
              children: [
                Expanded(
                  child: ThCheckbox(
                    label: title,
                    value: all,
                    indeterminate: some,
                    onChanged: enabled && tickable.isNotEmpty
                        ? (on) {
                            if (all) {
                              ticked.removeAll(tickable);
                            } else {
                              ticked.addAll(tickable);
                            }
                            onTicked();
                          }
                        : null,
                  ),
                ),
                ExcludeSemantics(
                  child: Text('${ticked.length}/${items.length}', style: th.text.small.copyWith(color: c.inkFaint)),
                ),
              ],
            ),
            if (searchable)
              Padding(
                padding: const EdgeInsets.only(top: Sp.x1, bottom: Sp.x2),
                child: ThSearchField(size: ThFieldSize.sm, enabled: enabled, onChanged: onQuery),
              ),
            Container(
              height: height,
              decoration: BoxDecoration(
                border: Border(
                  top: BorderSide(color: c.rule, width: Th.border),
                ),
              ),
              child: shown.isEmpty
                  ? (query.trim().isEmpty
                        ? const SizedBox.shrink()
                        : Align(alignment: Alignment.topLeft, child: SelectMessage(th.strings.noResults)))
                  : ListView.builder(
                      padding: EdgeInsets.zero,
                      itemCount: shown.length,
                      itemBuilder: (context, i) {
                        final o = shown[i];
                        return ThCheckbox(
                          label: o.label,
                          description: o.description,
                          value: ticked.contains(o.value),
                          onChanged: enabled && o.enabled
                              ? (on) {
                                  on ? ticked.add(o.value) : ticked.remove(o.value);
                                  onTicked();
                                }
                              : null,
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
