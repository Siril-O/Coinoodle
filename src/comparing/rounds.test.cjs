const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createComparison, compareAmounts, validComparison } = require('./rounds.ts');
const catalogs = [
  [1,5,10,25,100,200,500,1000,2000,5000,10000],
  [1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000],
  [1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000],
].map(values => values.map(cents => ({id: String(cents), cents, kind: cents >= 500 ? 'bill' : 'coin'})));
let seed=48; const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32;};
test('all currencies and difficulties generate valid, balanced comparisons', () => {
  for (const catalog of catalogs) for (const difficulty of ['easy','medium','hard']) for (const completed of [0,1,2,12,13,14,24,25,26]) {
    const q=createComparison(difficulty,completed,catalog,random);
    assert.ok(validComparison(q,catalog,difficulty));
    assert.equal(compareAmounts(q.left.total,q.right.total),['<','=','>'][completed%3]);
    if(difficulty==='easy' && completed<12) for(const side of [q.left,q.right]) {
      assert.ok(side.total<=300); assert.equal(side.total%100,0);
    }
    if(difficulty==='easy' && completed>=12 && completed<24 && catalog.filter(item=>item.cents<100).length>1) assert.ok(Math.max(q.left.total,q.right.total)<=50);
  }
});
test('equal amounts use different combinations when available',()=>{
  const q=createComparison('easy',1,catalogs[1],random);
  assert.equal(q.left.total,q.right.total); assert.notDeepEqual(q.left.pieces,q.right.pieces);
});
test('restore rejects unknown money, corrupt totals and too many pieces',()=>{
  const q=createComparison('easy',0,catalogs[0],random);
  assert.equal(validComparison({...q,left:{pieces:['unknown'],total:100}},catalogs[0],'easy'),false);
  assert.equal(validComparison({...q,left:{...q.left,total:17}},catalogs[0],'easy'),false);
  assert.equal(validComparison({...q,left:{pieces:['100','100','100','100'],total:400}},catalogs[0],'easy'),false);
  assert.equal(validComparison(null,catalogs[0],'easy'),false);
});

catalogs.push([50,100,200,500,1000,2000,5000,10000,20000,50000,100000,200000].map(cents=>({id:String(cents),cents,kind:cents<2000?'coin':'bill'})));
test('coin-only and bill-only comparisons work at every learning phase',()=>{
 for(const full of catalogs) for(const kind of ['coin','bill']) for(const level of ['easy','medium','hard']) for(const n of [0,1,2,12,13,14,24,25,26]) {
  const catalog=full.filter(item=>item.kind===kind);const q=createComparison(level,n,catalog,random);
  assert.ok(validComparison(q,catalog,level));
 }
});
