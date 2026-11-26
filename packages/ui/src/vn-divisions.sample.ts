/*
 * SAMPLE data for the Cascader stories and tests — not authoritative and not exported. The 34 provinces and cities
 * of Vietnam after the 2025 merger (two levels: Tỉnh/Thành → Phường/Xã), with a few wards for three cities only; the
 * rest are branches to load (`isLeaf: false`), for the `onLoadChildren` demo. Apps supply their own, complete data.
 * The Flutter gallery and tests keep the same values (slugs).
 */
import type { CascaderOption } from "./cascader.js";

const cities = ["Hà Nội", "Huế", "Hải Phòng", "Đà Nẵng", "TP. Hồ Chí Minh", "Cần Thơ"];
const provinces = [
  "Tuyên Quang",
  "Cao Bằng",
  "Lai Châu",
  "Lào Cai",
  "Thái Nguyên",
  "Điện Biên",
  "Lạng Sơn",
  "Sơn La",
  "Phú Thọ",
  "Bắc Ninh",
  "Quảng Ninh",
  "Hưng Yên",
  "Ninh Bình",
  "Thanh Hóa",
  "Nghệ An",
  "Hà Tĩnh",
  "Quảng Trị",
  "Quảng Ngãi",
  "Gia Lai",
  "Khánh Hòa",
  "Lâm Đồng",
  "Đắk Lắk",
  "Đồng Nai",
  "Tây Ninh",
  "Vĩnh Long",
  "Đồng Tháp",
  "Cà Mau",
  "An Giang",
];

/** "TP. Hồ Chí Minh" → "tp-ho-chi-minh", "Phường Ba Đình" → "ba-dinh". */
export function slug(name: string): string {
  return name
    .replace(/^Phường /, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const wards: Record<string, string[]> = {
  "Hà Nội": ["Phường Ba Đình", "Phường Ngọc Hà", "Phường Giảng Võ", "Phường Hoàn Kiếm", "Phường Cửa Nam", "Phường Tây Hồ"],
  "TP. Hồ Chí Minh": ["Phường Sài Gòn", "Phường Bến Thành", "Phường Tân Định", "Phường Cầu Ông Lãnh", "Phường Thủ Đức"],
  "Đà Nẵng": ["Phường Hải Châu", "Phường Hòa Cường", "Phường Thanh Khê", "Phường Sơn Trà"],
};

/** The 34 provinces and cities, sorted by Vietnamese name; wards only for Hà Nội, TP. Hồ Chí Minh and Đà Nẵng. */
export const vnDivisionsSample: CascaderOption[] = [...cities, ...provinces]
  .sort((a, b) => a.localeCompare(b, "vi"))
  .map((name) => {
    const value = slug(name);
    const list = wards[name];
    return list
      ? { value, label: name, children: list.map((w) => ({ value: `${value}/${slug(w)}`, label: w })) }
      : { value, label: name, isLeaf: false };
  });

/** Fake wards for a province loaded on demand (stories): three "Phường" named after it. */
export function sampleWardsFor(option: CascaderOption): CascaderOption[] {
  return ["Trung tâm", "Đông", "Tây"].map((part) => ({
    value: `${option.value}/${slug(part)}`,
    label: `Phường ${part}`,
  }));
}
