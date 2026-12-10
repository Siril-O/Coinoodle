const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { drawerLayout, pilePictureSize } = require('./drawerLayout.ts');
const { practiceMoney } = require('../counting/rounds.ts');
function catalog(code) {
  return [...readFileSync(`${__dirname}/../money/${code}.ts`, 'utf8').matchAll(/\{[^{}]+\}/g)].flatMap(([row]) => {
    const id = row.match(/id: '([^']+)'/), kind = row.match(/kind: '(coin|bill)'/), cents = row.match(/cents: (\d+)/);
    return id && kind && cents ? [{id:id[1],kind:kind[1],cents:Number(cents[1])}] : [];
  });
}
test('Three beginner dollar bills share the whole width with substantially larger photographs', () => {
  const [layout] = drawerLayout(3, 0, 832, 480);
  assert.equal(layout.kind, 'bill'); assert.equal(layout.columns, 2);
  assert.equal(layout.width, 832);
  assert.ok(pilePictureSize('bill', layout.cellWidth, layout.cellHeight) > 350);
  assert.equal(layout.cellHeight, 236);
});
test('Small mixed sets do not reserve empty note or coin banks', () => {
  for (const [notes, coins] of [[1,2], [3,3], [0,4], [4,0]]) {
    const layout = drawerLayout(notes,coins,832,450);
    assert.ok(layout.every(group => group.kind === 'mixed' || (group.kind === 'bill' ? notes > 0 : coins > 0)));
    assert.ok(layout.reduce((sum,g) => sum + g.width,0)+8*(layout.length-1) <= 832.001);
  }
});
test('Every actual currency and practice subset fits horizontally and keeps its photos inside compartments', () => {
  const expected = { usd: [7,4], cad: [5,5], eur: [6,8], pln: [6,9], uah: [7,5] };
  for (const code of Object.keys(expected)) {
    const all = catalog(code);
    assert.deepEqual(['bill','coin'].map(kind => all.filter(item => item.kind === kind).length),expected[code]);
    for (const kind of ['all','bill','coin']) for (const phase of [0,10,20,40]) for (const difficulty of ['easy','medium','hard']) {
      const available = practiceMoney(difficulty,phase,all.filter(item => kind === 'all' || item.kind === kind));
      const notes = available.filter(item => item.kind === 'bill').length;
      const coins = available.length-notes;
      for (const width of [266,336,620,832,1046]) for (const height of [180,380,600]) {
        const layout = drawerLayout(notes,coins,width,height);
        assert.ok(layout.length > 0);
        assert.ok(layout.reduce((sum,g) => sum+g.width,0)+8*(layout.length-1) <= width+.001);
        for (const g of layout) {
          assert.ok(g.cellWidth >= (g.kind === 'coin' ? 90 : 100)); assert.ok(g.cellHeight >= (g.kind === 'coin' ? 104 : 116));
          assert.ok(g.cellWidth*g.columns+8*(g.columns-1) <= g.width+.001);
          for (const itemKind of g.kind === 'mixed' ? ['bill','coin'] : [g.kind]) {
            const picture = g.pictureWidth ?? pilePictureSize(itemKind,g.cellWidth,g.cellHeight);
            assert.ok(picture+(itemKind==='bill'?26:18) <= g.cellWidth+.001);
            assert.ok(picture/(itemKind==='bill'?2.15:1)+(itemKind==='coin'?57.6:64) <= g.cellHeight+.001);
          }
        }
      }
    }
  }
});
test('Full mixed catalogs retain bills on the left and coins on the right on wide screens', () => {
  for (const [notes,coins] of [[7,4],[5,5],[6,8],[6,9],[7,5]]) {
    const layout = drawerLayout(notes,coins,832,480);
    assert.deepEqual(layout.map(group => group.kind), ['bill','coin']);
    assert.equal(layout[0].columns,2);
    assert.ok(layout[1].columns >= 2);
  }
});

test('Coin compartments fit the smaller photos and give their spare width to bills', () => {
  const [bills,coins] = drawerLayout(7,4,832,480);
  assert.ok(bills.width > 400);
  assert.ok(coins.cellWidth - coins.pictureWidth <= 26);
  assert.ok(coins.cellHeight - coins.pictureWidth <= 66);
});

test('Coin-only drawers also use compact compartments', () => {
  for (const count of [3,4,8,9]) {
    const [coins] = drawerLayout(0,count,832,480);
    assert.ok(coins.cellWidth - coins.pictureWidth <= 38);
    assert.ok(coins.cellHeight - coins.pictureWidth <= 66);
  }
});
