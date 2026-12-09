const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createComparison, createRelationPlan, compareAmounts, validComparison } = require('./rounds.ts');
const catalogs = [
  [1,5,10,25,100,200,500,1000,2000,5000,10000],
  [1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000],
  [1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000],
].map(values => values.map(cents => ({id: String(cents), cents, kind: cents >= 500 ? 'bill' : 'coin'})));
let seed=48; const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32;};
test('all currencies and difficulties honor the requested relation', () => {
  for (const catalog of catalogs) for (const difficulty of ['easy','medium','hard']) for (let completed=0;completed<=40;completed++) {
    const relation=['<','=','>'][completed%3];
    const q=createComparison(difficulty,completed,catalog,random,relation);
    assert.ok(validComparison(q,catalog,difficulty));
    assert.equal(compareAmounts(q.left.total,q.right.total),['<','=','>'][completed%3]);
    if(difficulty==='easy' && completed<10) for(const side of [q.left,q.right]) {
      assert.ok(side.total<=300); assert.equal(side.total%100,0);
    }
    if(difficulty==='easy' && completed>=10 && completed<20 && catalog.filter(item=>item.cents<100).length>1) assert.ok(Math.max(q.left.total,q.right.total)<=50);
  }
});
test('equal amounts use different combinations when available',()=>{
  const q=createComparison('easy',1,catalogs[1],random,'=');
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
 for(const full of catalogs) for(const kind of ['coin','bill']) for(const level of ['easy','medium','hard']) for(let n=0;n<=40;n++) {
  const catalog=full.filter(item=>item.kind===kind);const q=createComparison(level,n,catalog,random);
  assert.ok(validComparison(q,catalog,level));
 }
});


test('session plans contain ten balanced, shuffled relations',()=>{
 const plans=new Set(), extras=new Set();
 for(let game=0;game<100;game++) {
  const plan=createRelationPlan(random);
  assert.equal(plan.length,10);
  const counts=['<','=','>'].map(relation=>plan.filter(item=>item===relation).length);
  assert.deepEqual([...counts].sort(),[3,3,4]);
  extras.add(counts.indexOf(4)); plans.add(plan.join(''));
  for(let question=0;question<plan.length;question++) {
   const q=createComparison('easy',question,catalogs[0],random,plan[question]);
   assert.equal(compareAmounts(q.left.total,q.right.total),plan[question]);
  }
 }
 assert.equal(extras.size,3,'each relation can receive the extra question');
 assert.ok(plans.size>50,'new games should have different answer orders');
});
test('standalone comparisons choose relations using randomness, not completed count',()=>{
 const relations=new Set();
 for(let n=0;n<100;n++) {
  const q=createComparison('easy',0,catalogs[0],random);
  relations.add(compareAmounts(q.left.total,q.right.total));
 }
 assert.deepEqual([...relations].sort(),['<','=','>'].sort());
});
