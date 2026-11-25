import 'package:thichhoc_ui/thichhoc_ui.dart';

/// A SAMPLE of Vietnam's administrative divisions for tests and goldens: the 34
/// provinces and cities after the 2025 merger, with a few wards for Hà Nội,
/// TP. Hồ Chí Minh and Đà Nẵng only. Not authoritative and not complete —
/// apps supply their own data. The other provinces have no children yet
/// (`isLeaf: false`), to show loading a level on demand.
const vnDivisions = <ThCascaderOption<String>>[
  ThCascaderOption(value: 'an-giang', label: 'An Giang', isLeaf: false),
  ThCascaderOption(value: 'bac-ninh', label: 'Bắc Ninh', isLeaf: false),
  ThCascaderOption(value: 'ca-mau', label: 'Cà Mau', isLeaf: false),
  ThCascaderOption(value: 'cao-bang', label: 'Cao Bằng', isLeaf: false),
  ThCascaderOption(value: 'can-tho', label: 'Cần Thơ', isLeaf: false),
  ThCascaderOption(
    value: 'da-nang',
    label: 'Đà Nẵng',
    children: [
      ThCascaderOption(value: 'da-nang/hai-chau', label: 'Phường Hải Châu'),
      ThCascaderOption(value: 'da-nang/hoa-cuong', label: 'Phường Hòa Cường'),
      ThCascaderOption(value: 'da-nang/thanh-khe', label: 'Phường Thanh Khê'),
      ThCascaderOption(value: 'da-nang/son-tra', label: 'Phường Sơn Trà'),
    ],
  ),
  ThCascaderOption(value: 'dak-lak', label: 'Đắk Lắk', isLeaf: false),
  ThCascaderOption(value: 'dien-bien', label: 'Điện Biên', isLeaf: false),
  ThCascaderOption(value: 'dong-nai', label: 'Đồng Nai', isLeaf: false),
  ThCascaderOption(value: 'dong-thap', label: 'Đồng Tháp', isLeaf: false),
  ThCascaderOption(value: 'gia-lai', label: 'Gia Lai', isLeaf: false),
  ThCascaderOption(
    value: 'ha-noi',
    label: 'Hà Nội',
    children: [
      ThCascaderOption(value: 'ha-noi/ba-dinh', label: 'Phường Ba Đình'),
      ThCascaderOption(value: 'ha-noi/ngoc-ha', label: 'Phường Ngọc Hà'),
      ThCascaderOption(value: 'ha-noi/giang-vo', label: 'Phường Giảng Võ'),
      ThCascaderOption(value: 'ha-noi/hoan-kiem', label: 'Phường Hoàn Kiếm'),
      ThCascaderOption(value: 'ha-noi/cua-nam', label: 'Phường Cửa Nam'),
      ThCascaderOption(value: 'ha-noi/tay-ho', label: 'Phường Tây Hồ'),
    ],
  ),
  ThCascaderOption(value: 'ha-tinh', label: 'Hà Tĩnh', isLeaf: false),
  ThCascaderOption(value: 'hai-phong', label: 'Hải Phòng', isLeaf: false),
  ThCascaderOption(value: 'hue', label: 'Huế', isLeaf: false),
  ThCascaderOption(value: 'hung-yen', label: 'Hưng Yên', isLeaf: false),
  ThCascaderOption(value: 'khanh-hoa', label: 'Khánh Hòa', isLeaf: false),
  ThCascaderOption(value: 'lai-chau', label: 'Lai Châu', isLeaf: false),
  ThCascaderOption(value: 'lang-son', label: 'Lạng Sơn', isLeaf: false),
  ThCascaderOption(value: 'lao-cai', label: 'Lào Cai', isLeaf: false),
  ThCascaderOption(value: 'lam-dong', label: 'Lâm Đồng', isLeaf: false),
  ThCascaderOption(value: 'nghe-an', label: 'Nghệ An', isLeaf: false),
  ThCascaderOption(value: 'ninh-binh', label: 'Ninh Bình', isLeaf: false),
  ThCascaderOption(value: 'phu-tho', label: 'Phú Thọ', isLeaf: false),
  ThCascaderOption(value: 'quang-ngai', label: 'Quảng Ngãi', isLeaf: false),
  ThCascaderOption(value: 'quang-ninh', label: 'Quảng Ninh', isLeaf: false),
  ThCascaderOption(value: 'quang-tri', label: 'Quảng Trị', isLeaf: false),
  ThCascaderOption(value: 'son-la', label: 'Sơn La', isLeaf: false),
  ThCascaderOption(value: 'tay-ninh', label: 'Tây Ninh', isLeaf: false),
  ThCascaderOption(value: 'thai-nguyen', label: 'Thái Nguyên', isLeaf: false),
  ThCascaderOption(value: 'thanh-hoa', label: 'Thanh Hóa', isLeaf: false),
  ThCascaderOption(
    value: 'ho-chi-minh',
    label: 'TP. Hồ Chí Minh',
    children: [
      ThCascaderOption(value: 'ho-chi-minh/sai-gon', label: 'Phường Sài Gòn'),
      ThCascaderOption(value: 'ho-chi-minh/ben-thanh', label: 'Phường Bến Thành'),
      ThCascaderOption(value: 'ho-chi-minh/tan-dinh', label: 'Phường Tân Định'),
      ThCascaderOption(value: 'ho-chi-minh/cau-ong-lanh', label: 'Phường Cầu Ông Lãnh'),
      ThCascaderOption(value: 'ho-chi-minh/thu-duc', label: 'Phường Thủ Đức'),
    ],
  ),
  ThCascaderOption(value: 'tuyen-quang', label: 'Tuyên Quang', isLeaf: false),
  ThCascaderOption(value: 'vinh-long', label: 'Vĩnh Long', isLeaf: false),
];
