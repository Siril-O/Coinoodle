const { test } = require('node:test');
const assert = require('node:assert/strict');
const { paymentPictureLayout } = require('./layout.ts');

for (const width of [122, 157]) {
  test(`all five photographs fit a ${width}px card interior for every coin/bill combination`, () => {
    for (let mask = 0; mask < 32; mask++) {
      const kinds = Array.from({ length: 5 }, (_, i) => mask & (1 << i) ? 'coin' : 'bill');
      const result = paymentPictureLayout(kinds, width, 164);
      assert.ok(result.pictureWidth > 40);
      assert.ok(result.columns * result.pictureWidth + (result.columns - 1) * 6 <= width + 0.001);
      assert.ok(result.rowHeights.reduce((sum, h) => sum + h, 0) + (result.rowHeights.length - 1) * 6 <= 164 + 0.001);
      assert.equal(result.rowHeights.length, Math.ceil(kinds.length / result.columns));
    }
  });
}
