import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/metrics.dart';
import '../foundation/pressable.dart';
import '../icons.dart';
import '../theme.dart';
import '../tokens.g.dart';
import 'spinner.dart';
import 'text_field.dart';

/// A [ThTextField] for search: a search glyph, a clear button, Enter to
/// search ([onSearch]), a [loading] spinner and [recent] searches under the
/// field while it is focused and empty. Spec: docs/components/search-field.md.
class ThSearchField extends StatefulWidget {
  const ThSearchField({
    this.label,
    this.hideLabel = true,
    this.controller,
    this.focusNode,
    this.initialValue,
    this.placeholder,
    this.hint,
    this.error,
    this.size = ThFieldSize.md,
    this.variant = ThFieldVariant.outlined,
    this.addonBefore,
    this.addonAfter,
    this.clearable = true,
    this.clearLabel,
    this.onClear,
    this.enabled = true,
    this.readOnly = false,
    this.autofocus = false,
    this.loading = false,
    this.recent = const [],
    this.onRecentSelected,
    this.recentLabel,
    this.onChanged,
    this.onSearch,
    super.key,
  }) : assert(controller == null || initialValue == null, 'Pass the initial text through the controller.');

  /// The accessible name (drawn only when [hideLabel] is false); null = the
  /// theme's `strings.search` ("Tìm kiếm").
  final String? label;

  /// A search box usually explains itself: the label is read, not drawn.
  final bool hideLabel;
  final TextEditingController? controller;
  final FocusNode? focusNode;
  final String? initialValue;
  final String? placeholder;
  final String? hint;
  final String? error;
  final ThFieldSize size;
  final ThFieldVariant variant;
  final Widget? addonBefore;
  final Widget? addonAfter;
  final bool clearable;
  final String? clearLabel;
  final VoidCallback? onClear;
  final bool enabled;
  final bool readOnly;
  final bool autofocus;

  /// A spinner inside the frame; the field stays editable.
  final bool loading;

  /// Recent searches, shown under the field while it is focused and empty.
  final List<String> recent;

  /// A recent search was picked. Default: fill the field and [onSearch].
  final ValueChanged<String>? onRecentSelected;

  /// Heading of the recent list; null = `strings.recentSearches`.
  final String? recentLabel;

  /// Every edit (search as you type).
  final ValueChanged<String>? onChanged;

  /// Enter, or a picked recent search.
  final ValueChanged<String>? onSearch;

  @override
  State<ThSearchField> createState() => _ThSearchFieldState();
}

class _ThSearchFieldState extends State<ThSearchField> {
  FocusNode? _ownFocus;
  TextEditingController? _ownController;
  final _group = Object();
  bool _within = false;

  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'ThSearchField'));
  TextEditingController get _controller =>
      widget.controller ?? (_ownController ??= TextEditingController(text: widget.initialValue));

  @override
  void dispose() {
    _ownFocus?.dispose();
    _ownController?.dispose();
    super.dispose();
  }

  void _pick(String value) {
    if (widget.onRecentSelected case final pick?) {
      pick(value);
      return;
    }
    _controller.value = TextEditingValue(
      text: value,
      selection: TextSelection.collapsed(offset: value.length),
    );
    widget.onChanged?.call(value);
    widget.onSearch?.call(value);
    _focus.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final th = context.th;
    final label = w.label ?? th.strings.search;
    final recent = w.recent.isEmpty || !w.enabled
        ? null
        : ListenableBuilder(
            listenable: _controller,
            builder: (context, _) => _within && _controller.text.isEmpty
                ? _Recent(label: w.recentLabel ?? th.strings.recentSearches, items: w.recent, onPick: _pick)
                : const SizedBox.shrink(),
          );
    return Semantics(
      container: true,
      explicitChildNodes: true,
      child: TapRegion(
        groupId: _group,
        child: Focus(
          canRequestFocus: false,
          skipTraversal: true,
          onFocusChange: (has) => setState(() => _within = has),
          child: FieldCore(
            label: label,
            hideLabel: w.hideLabel,
            controller: _controller,
            focusNode: _focus,
            placeholder: w.placeholder,
            hint: w.hint,
            error: w.error,
            size: w.size,
            variant: w.variant,
            prefix: const Icon(ThIcons.search),
            addonBefore: w.addonBefore,
            addonAfter: w.addonAfter,
            clearable: w.clearable,
            clearLabel: w.clearLabel,
            onClear: w.onClear,
            enabled: w.enabled,
            readOnly: w.readOnly,
            autofocus: w.autofocus,
            keyboardType: TextInputType.text,
            textInputAction: TextInputAction.search,
            groupId: _group,
            onChanged: w.onChanged,
            onSubmitted: w.onSearch,
            trailing: [if (w.loading) const ThSpinner(size: ThSpinnerSize.sm)],
            belowField: recent,
          ),
        ),
      ),
    );
  }
}

class _Recent extends StatelessWidget {
  const _Recent({required this.label, required this.items, required this.onPick});

  final String label;
  final List<String> items;
  final ValueChanged<String> onPick;

  @override
  Widget build(BuildContext context) {
    final th = context.th;
    final c = th.colors;
    return Padding(
      padding: const EdgeInsets.only(top: Sp.x2),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Semantics(
            header: true,
            child: Text(label, style: th.text.small.copyWith(color: c.inkFaint)),
          ),
          Wrap(
            spacing: Sp.x2,
            children: [
              for (final item in items)
                Pressable(
                  onPressed: () => onPick(item),
                  label: item,
                  builder: (context, s) => SizedBox(
                    height: ThSize.hit,
                    child: Center(
                      widthFactor: 1,
                      child: FocusRing(
                        visible: s.focused,
                        radius: ThRadius.pill,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: Sp.x3, vertical: Sp.x1 + Sp.x1 / 2),
                          decoration: BoxDecoration(
                            color: s.hovered || s.pressed ? c.rule : c.paperShade,
                            borderRadius: BorderRadius.circular(ThRadius.pill),
                          ),
                          child: Text(item, style: th.text.small.copyWith(color: c.inkSoft)),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
