const { test } = require('node:test');
const assert = require('node:assert/strict');
const { paymentCardHeight, paymentPictureLayout } = require('./layout.ts');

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

test('both choice rows fit below the measured header on phones and desktop', () => {
  for (const [height, top, gap] of [[864,330,12],[720,300,12],[667,270,8],[844,300,8]]) {
    const card = paymentCardHeight(height,top,gap);
    assert.ok(card >= 140 && card <= 244);
    assert.ok(top + card * 2 + gap + 30 <= height);
  }
  assert.equal(paymentCardHeight(400,270,8),140);
});

test('landscape money grids keep one to five coins or bills inside their allocated height', () => {
  for (const width of [150,390,440]) for (const height of [94,160,246]) for (let count=1; count<=5; count++) {
    for (let mask=0;mask<2**count;mask++) {
      const kinds = Array.from({length:count},(_,i)=>mask & (1<<i) ? 'coin' : 'bill');
      const result = paymentPictureLayout(kinds,width,height);
      assert.ok(result.pictureWidth*result.columns+6*(result.columns-1)<=width+.001);
      assert.ok(result.rowHeights.reduce((sum,n)=>sum+n,0)+6*(result.rowHeights.length-1)<=height+.001);
    }
  }
});
