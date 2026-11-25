import 'package:flutter_test/flutter_test.dart';
import 'package:thichhoc_ui/thichhoc_ui.dart';

void main() {
  test('light and dark schemes differ where they should', () {
    expect(ThColors.light.paper, isNot(ThColors.dark.paper));
    expect(ThColors.light.pollen, ThColors.dark.pollen);
  });

  test('lerp hits both ends', () {
    expect(ThColors.lerp(ThColors.light, ThColors.dark, 0).ink, ThColors.light.ink);
    expect(ThColors.lerp(ThColors.light, ThColors.dark, 1).ink, ThColors.dark.ink);
  });

  test('the minimum hit target is 44', () {
    expect(ThSize.hit, 44);
  });
}
