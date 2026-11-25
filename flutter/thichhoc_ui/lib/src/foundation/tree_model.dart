import '../text_match.dart';
import '../widgets/tree.dart';

// The pure logic of ThTree and ThTreeSelect: walking the items, the visible
// rows, the checkbox cascade. Not exported.

/// One visible row of a tree: the item, its depth, its parent and where it
/// sits among its siblings.
class TreeRow<T> {
  const TreeRow({
    required this.item,
    required this.depth,
    required this.parent,
    required this.index,
    required this.count,
    required this.siblings,
  });

  final ThTreeItem<T> item;
  final int depth;
  final ThTreeItem<T>? parent;

  /// Position among its siblings (0-based) and how many there are.
  final int index;
  final int count;
  final List<ThTreeItem<T>> siblings;
}

/// Every item, depth first, in document order.
Iterable<ThTreeItem<T>> treeWalk<T>(List<ThTreeItem<T>> items) sync* {
  for (final item in items) {
    yield item;
    if (item.children case final c?) yield* treeWalk(c);
  }
}

/// The item whose value is [value], or null.
ThTreeItem<T>? treeFind<T>(List<ThTreeItem<T>> items, T value) {
  for (final item in treeWalk(items)) {
    if (item.value == value) return item;
  }
  return null;
}

/// The values of [item]'s ancestors, root first (empty when [value] is a root
/// or not in the tree).
List<T> treeAncestors<T>(List<ThTreeItem<T>> items, T value) {
  List<T>? search(List<ThTreeItem<T>> level, List<T> path) {
    for (final item in level) {
      if (item.value == value) return path;
      if (item.children case final c?) {
        final found = search(c, [...path, item.value]);
        if (found != null) return found;
      }
    }
    return null;
  }

  return search(items, const []) ?? const [];
}

/// Whether [value] is [of] or one of its descendants.
bool treeIsWithin<T>(ThTreeItem<T> of, T value) => treeWalk([of]).any((i) => i.value == value);

/// The rows on screen: open branches show their children. With a [query],
/// only items that match (accent-insensitive) and their ancestors, all open.
List<TreeRow<T>> treeRows<T>(List<ThTreeItem<T>> items, Set<T> expanded, String query) {
  final rows = <TreeRow<T>>[];
  final q = query.trim();
  bool keeps(ThTreeItem<T> item) =>
      ThTextMatch.matches(item.label, q) || (item.children?.any(keeps) ?? false);

  void add(List<ThTreeItem<T>> level, int depth, ThTreeItem<T>? parent) {
    final shown = q.isEmpty ? level : level.where(keeps).toList();
    for (final (i, item) in shown.indexed) {
      rows.add(TreeRow(item: item, depth: depth, parent: parent, index: i, count: shown.length, siblings: shown));
      final children = item.children;
      if (children == null || children.isEmpty) continue;
      if (q.isNotEmpty || expanded.contains(item.value)) add(children, depth + 1, item);
    }
  }

  add(items, 0, null);
  return rows;
}

/// The checkbox state of every item for the [checked] values: a leaf is
/// checked when its value is; a branch is checked when all its enabled
/// leaves are, null (mixed) when some are, unchecked when none. A branch
/// without enabled leaves (or not loaded yet) follows its own value.
Map<T, bool?> treeCheckStates<T>(List<ThTreeItem<T>> items, Set<T> checked) {
  final states = <T, bool?>{};
  (int, int) visit(ThTreeItem<T> item) {
    final children = item.children;
    if (children == null || children.isEmpty) {
      final on = checked.contains(item.value);
      states[item.value] = on;
      return item.enabled ? (on ? 1 : 0, 1) : (0, 0);
    }
    var on = 0, total = 0;
    for (final c in children) {
      final (a, b) = visit(c);
      on += a;
      total += b;
    }
    states[item.value] = total == 0 ? checked.contains(item.value) : (on == total ? true : (on == 0 ? false : null));
    return (on, total);
  }

  for (final item in items) {
    visit(item);
  }
  return states;
}

/// [checked] normalised: every checked leaf and every fully checked branch,
/// in document order.
List<T> treeNormalizeChecked<T>(List<ThTreeItem<T>> items, Set<T> checked) {
  final states = treeCheckStates(items, checked);
  return [
    for (final item in treeWalk(items))
      if (states[item.value] == true) item.value,
  ];
}

/// [checked] after checking ([on]) or unchecking [item]: the item and every
/// enabled descendant follow it, then the branches are recomputed.
List<T> treeToggleChecked<T>(List<ThTreeItem<T>> items, Set<T> checked, ThTreeItem<T> item, bool on) {
  final next = {...checked};
  for (final i in treeWalk([item])) {
    if (!i.enabled && !identical(i, item)) continue;
    on ? next.add(i.value) : next.remove(i.value);
  }
  // A branch value left in the set would keep a branch without enabled
  // leaves checked; the cascade decides the rest.
  if (!on) {
    for (final a in treeAncestors(items, item.value)) {
      next.remove(a);
    }
  }
  return treeNormalizeChecked(items, next);
}

/// [values] plus every descendant of each, so a branch value means "all of
/// it" (what a parent-strategy TreeSelect reports).
Set<T> treeExpandChecked<T>(List<ThTreeItem<T>> items, Iterable<T> values) {
  final out = <T>{};
  for (final v in values) {
    final item = treeFind(items, v);
    if (item == null) {
      out.add(v);
    } else {
      out.addAll(treeWalk([item]).map((i) => i.value));
    }
  }
  return out;
}
