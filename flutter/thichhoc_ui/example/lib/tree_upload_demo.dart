import 'package:material_ui/material_ui.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

/// Data entry II (#36): Tree (curriculum, checkable, drag to reorder),
/// TreeSelect, Upload (list, drop zone, picture cards). The uploads are
/// simulated: a real app sends the file and updates its status.
class TreeUploadDemo extends StatefulWidget {
  const TreeUploadDemo({super.key});

  @override
  State<TreeUploadDemo> createState() => _TreeUploadDemoState();
}

class _TreeUploadDemoState extends State<TreeUploadDemo> {
  List<ThTreeItem<String>> _items = const [
    ThTreeItem(
      value: 'toan6',
      label: 'Toán 6',
      children: [
        ThTreeItem(
          value: 'c1',
          label: 'Chương 1. Số tự nhiên',
          children: [
            ThTreeItem(value: 'b1', label: 'Bài 1. Tập hợp'),
            ThTreeItem(value: 'b2', label: 'Bài 2. Cách ghi số tự nhiên'),
          ],
        ),
        ThTreeItem(
          value: 'c2',
          label: 'Chương 2. Hình học trực quan',
          children: [ThTreeItem(value: 'b3', label: 'Bài 3. Điểm, đường thẳng')],
        ),
      ],
    ),
    ThTreeItem(value: 'van6', label: 'Ngữ văn 6', isLeaf: false),
  ];
  List<String> _checked = const ['b1'];
  String? _lesson = 'b2';
  List<String> _scope = const ['c1'];
  List<ThUploadFile> _files = const [
    ThUploadFile(id: '1', name: 'bai-tap-tuan-1.pdf', size: 1258291),
    ThUploadFile(id: '2', name: 'anh-lop-6a.png', size: 524288, status: ThUploadStatus.uploading, progress: 60),
    ThUploadFile(id: '3', name: 'de-kiem-tra.docx', status: ThUploadStatus.error),
  ];
  var _next = 4;

  Future<void> _loadVan(ThTreeItem<String> item) async {
    await Future<void>.delayed(const Duration(milliseconds: 600));
    if (!mounted) return;
    setState(() {
      _items = [
        _items.first,
        const ThTreeItem(
          value: 'van6',
          label: 'Ngữ văn 6',
          children: [
            ThTreeItem(value: 'v1', label: 'Bài 1. Tôi và các bạn'),
            ThTreeItem(value: 'v2', label: 'Bài 2. Gõ cửa trái tim'),
          ],
        ),
      ];
    });
  }

  void _pick() {
    final id = '${_next++}';
    setState(() => _files = [..._files, ThUploadFile(id: id, name: 'tep-moi-$id.pdf', size: 204800)]);
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: ThSpace.unit * 5,
      children: [
        ThTree<String>(
          label: 'Chương trình học',
          items: _items,
          initiallyExpanded: const ['toan6', 'c1'],
          selectionMode: ThTreeSelectionMode.none,
          checkable: true,
          checked: _checked,
          onCheckedChanged: (v) => setState(() => _checked = v),
          onLoadChildren: _loadVan,
        ),
        ThTreeSelect<String>(
          label: 'Bài học',
          items: _items,
          value: _lesson,
          placeholder: 'Chọn bài',
          selectableBranches: false,
          onChanged: (v) => setState(() => _lesson = v),
        ),
        ThMultiTreeSelect<String>(
          label: 'Phạm vi bài kiểm tra',
          items: _items,
          values: _scope,
          checkable: true,
          placeholder: 'Chọn chương, bài',
          onChanged: (v) => setState(() => _scope = v),
        ),
        ThUpload(
          label: 'Bài nộp',
          hint: 'PDF hoặc Word, tối đa 10 MB',
          files: _files,
          maxCount: 5,
          onPick: _pick,
          onCamera: _pick,
          onRetry: (f) => setState(
            () => _files = [for (final x in _files) x.id == f.id ? x.copyWith(status: ThUploadStatus.done) : x],
          ),
          onRemove: (f) => setState(() => _files = [..._files.where((x) => x.id != f.id)]),
        ),
        ThUpload(
          label: 'Tài liệu',
          variant: ThUploadVariant.dropzone,
          hint: 'PDF, tối đa 10 MB',
          files: const [],
          onPick: _pick,
        ),
        ThUpload(
          label: 'Ảnh lớp học',
          variant: ThUploadVariant.pictureCard,
          files: _files.take(2).toList(),
          maxCount: 4,
          onPick: _pick,
          onRemove: (f) => setState(() => _files = [..._files.where((x) => x.id != f.id)]),
        ),
      ],
    );
  }
}
