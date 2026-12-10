const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createRound, createChangeRound, practiceMoney } = require('./rounds.ts');
const catalog = [
  { id: 'penny', kind: 'coin', cents: 1 }, { id: 'nickel', kind: 'coin', cents: 5 },
  { id: 'dime', kind: 'coin', cents: 10 }, { id: 'quarter', kind: 'coin', cents: 25 },
  ...[1, 2, 5, 10, 20, 50, 100].map(n => ({ id: `dollar-${n}`, kind: 'bill', cents: n * 100 })),
];
const byId = Object.fromEntries(catalog.map(x => [x.id, x]));
function seeded(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
for (const difficulty of ['easy', 'medium', 'hard']) {
  test(`${difficulty}: 200 rounds have four unique choices and exactly one correct payment`, () => {
    const random = seeded(91);
    const correctPositions = new Set();
    let includesPenny = false;
    const sizes = new Set();
    const kinds = new Set();
    for (let n = 0; n < 200; n++) {
      const round = createRound(difficulty, n, catalog, random);
      assert.equal(round.number, n + 1);
      assert.equal(round.options.length, 4);
      assert.equal(new Set(round.options.map(x => x.total)).size, 4);
      assert.equal(round.options.filter(x => x.total === round.price).length, 1);
      correctPositions.add(round.options.findIndex(x => x.total === round.price));
      for (const option of round.options) {
        const pieces = option.pieces.map(id => byId[id]);
        assert.ok(pieces.every(Boolean));
        assert.equal(option.total, pieces.reduce((sum, p) => sum + p.cents, 0));
        sizes.add(pieces.length);
        const bills = pieces.filter(p => p.kind === 'bill').length;
        const coins = pieces.filter(p => p.kind === 'coin').length;
        kinds.add(bills && coins ? 'mixed' : bills ? 'bills' : 'coins');
        assert.ok(pieces.length >= 1 && pieces.length <= 5);
        assert.ok(option.total <= (difficulty === 'easy' ? 500 : difficulty === 'medium' ? 1000 : 2500));
        if (difficulty !== 'hard') assert.ok(!option.pieces.includes('penny'));
        includesPenny ||= option.pieces.includes('penny');
      }

    }
    assert.ok(sizes.size >= 3, 'piece counts vary within the same level');
    assert.deepEqual([...kinds].sort(), ['bills', 'coins', 'mixed']);
    assert.equal(correctPositions.size, 4, 'correct answers should appear in every position');
    if (difficulty === 'hard') assert.ok(includesPenny);
  });
}
test('item sequence changes and repeats without running out of goods', () => {
  assert.notEqual(createRound('medium', 0, catalog).item.name, createRound('medium', 1, catalog).item.name);
  assert.ok(createRound('medium', 1000, catalog).item.name);
});
test('rejects a catalog too small to make four choices', () => {
  assert.throws(() => createRound('easy', 0, []), /four different payment totals/);
});

const euros = [
  ...[1, 2, 5, 10, 20, 50, 100, 200].map(cents => ({id: `eur-coin-${cents}`, kind: 'coin', cents})),
  ...[5, 10, 20, 50, 100, 200].map(n => ({id: `eur-note-${n}`, kind: 'bill', cents: n * 100})),
];
for (const difficulty of ['easy', 'medium', 'hard']) {
  test(`euros ${difficulty}: whole-unit coins work alongside notes at every level`, () => {
    const random = seeded(32);
    const euroById = Object.fromEntries(euros.map(x => [x.id, x]));
    const sizes = new Set();
    for (let n = 0; n < 120; n++) {
      const round = createRound(difficulty, n, euros, random);
      assert.equal(round.options.length, 4);
      assert.equal(new Set(round.options.map(x => x.total)).size, 4);
      assert.equal(round.options.filter(x => x.total === round.price).length, 1);
      for (const option of round.options) {
        assert.equal(option.total, option.pieces.reduce((sum,id) => sum + euroById[id].cents, 0));
        assert.ok(option.pieces.every(id => id.startsWith('eur-')));
        sizes.add(option.pieces.length);
      }
    }
    assert.ok(sizes.size >= 3);
  });
}

test('expanded shop prices include large notes without changing normal quiz limits', () => {
  const random = seeded(71);
  let includesTwoHundred = false;
  for (let n = 0; n < 180; n++) {
    const round = createRound('hard', n, euros, random, 50000);
    assert.ok(round.price <= 50000);
    assert.equal(round.options.filter(x => x.total === round.price).length, 1);
    includesTwoHundred ||= round.options.some(option => option.pieces.includes('eur-note-200'));
  }
  assert.ok(includesTwoHundred, 'large euro notes should be usable payment pieces');
  for (let n = 0; n < 30; n++) assert.ok(createRound('hard', n, euros, random).price <= 2500);
});

for (const [currency, money] of [['USD', catalog], ['EUR', euros]]) {
  for (const difficulty of ['easy', 'medium', 'hard']) {
    test(`${currency} ${difficulty}: change rounds have valid customer payments and solvable change`, () => {
      const random = seeded(457);
      const values = Object.fromEntries(money.map(item => [item.id, item.cents]));
      const descending = [...money].sort((a, b) => b.cents - a.cents);
      const changeAmounts = new Set();
      for (let played = 0; played < 150; played++) {
        const round = createChangeRound(difficulty, played, money, random);
        assert.equal(round.number, played + 1);
        assert.ok(round.paid > round.price, 'customer must overpay');
        assert.ok(round.tender.length > 0);
        assert.ok(round.tender.every(id => values[id]));
        assert.equal(round.tender.reduce((sum, id) => sum + values[id], 0), round.paid);
        let remaining = round.paid - round.price;
        assert.ok(Number.isSafeInteger(remaining));
        changeAmounts.add(remaining);
        for (const item of descending) remaining %= item.cents;
        assert.equal(remaining, 0, 'change can be made from the drawer');
      }
      assert.ok(changeAmounts.size > 10, 'change exercises should vary');
    });
  }
}

for (const [currency, money] of [['USD', catalog], ['EUR', euros]]) {
  test(`${currency}: beginners start with whole units and change from small payments`, () => {
    const random = seeded(834);
    for (let played = 0; played < 10; played++) {
      const round = createRound('easy', played, money, random);
      assert.ok(round.price >= 100 && round.price <= 300);
      assert.equal(round.price % 100, 0);
      assert.ok(round.options.every(option => option.total % 100 === 0));
      assert.ok(practiceMoney('easy', played, money).every(item => item.cents >= 100 && item.cents <= 500));
      const change = createChangeRound('easy', played, money, random);
      assert.ok(change.paid <= 500);
      assert.equal((change.paid - change.price) % 100, 0);
    }
    for (let played = 10; played < 20; played++) {
      const round = createRound('easy', played, money, random);
      assert.ok(round.price <= 50);
      assert.ok(practiceMoney('easy', played, money).every(item => item.cents >= 5 && item.cents <= 50));
    }
  });
}

const pln = [
  ...[1,2,5,10,20,50,100,200,500].map(cents => ({ id: `pln-coin-${cents}`, kind: 'coin', cents })),
  ...[10,20,50,100,200,500].map(n => ({ id: `pln-note-${n}`, kind: 'bill', cents: n * 100 })),
];
for (const difficulty of ['easy', 'medium', 'hard']) {
  test(`PLN ${difficulty}: quiz and change rounds use real denominations and small beginner prices`, () => {
    const random = seeded(216);
    const values = Object.fromEntries(pln.map(item => [item.id, item.cents]));
    for (let played = 0; played < 100; played++) {
      const round = createRound(difficulty, played, pln, random);
      assert.equal(round.options.length, 4);
      assert.equal(new Set(round.options.map(o => o.total)).size, 4);
      assert.equal(round.options.filter(o => o.total === round.price).length, 1);
      for (const option of round.options) assert.equal(option.total, option.pieces.reduce((sum,id) => sum + values[id], 0));
      const change = createChangeRound(difficulty, played, pln, random);
      assert.ok(change.paid > change.price);
      assert.equal(change.paid, change.tender.reduce((sum,id) => sum + values[id], 0));
      if (difficulty === 'easy' && played < 10) { assert.ok(round.price <= 300); assert.equal(round.price % 100, 0); assert.ok(change.paid <= 500); }
    }
  });
}

const uah = [50,100,200,500,1000,2000,5000,10000,20000,50000,100000,200000].map(cents => ({id:`uah-${cents}`,cents,kind:cents<2000?'coin':'bill'}));
const {canMakeAmount} = require('./rounds.ts');
for(const [name,full] of [['USD',catalog],['EUR',euros],['PLN',pln],['UAH',uah]]) for(const kind of ['all','coin','bill']) {
  test(`${name}, ${kind}: every quiz and change question works with the restricted drawer`,()=>{
    const money=full.filter(item=>kind==='all'||item.kind===kind), ids=new Set(money.map(item=>item.id));
    for (const seed of [88, 91, 457]) {
    const random=seeded(seed);
    for(const difficulty of ['easy','medium','hard']) for(let n = 0; n <= 40; n++) {
      const round=createRound(difficulty,n,money,random);
      assert.equal(round.options.length,4);assert.equal(new Set(round.options.map(o=>o.total)).size,4);
      assert.ok(round.options.every(option=>option.pieces.every(id=>ids.has(id))));
      const change=createChangeRound(difficulty,n,money,random);
      assert.ok(change.paid>change.price);assert.ok(change.tender.length<=5);
      assert.ok(change.tender.every(id=>ids.has(id)));
      assert.ok(canMakeAmount(change.paid-change.price,practiceMoney(difficulty,n,money)),'change must be possible with the visible drawer');
    }
    }
  });
}


test('Easy enters mixed amounts after two complete games, including sparse UAH',()=>{
 for(const money of [catalog,euros,pln,uah]) {
  const values=Object.fromEntries(money.map(item=>[item.id,item.cents]));
  for(const played of [20,21,24,25,28,31,34,37,40]) {
   const round=createRound('easy',played,money,seeded(played));
   assert.ok(round.options.every(option=>option.pieces.some(id=>values[id]<100)&&option.pieces.some(id=>values[id]>=100)));
  }
 }
});

test('CAD: real catalog supports every game, difficulty and coins/bills setting without pennies', () => {
  const { readFileSync } = require('node:fs');
  const { canMakeAmount } = require('./rounds.ts');
  const { createComparison, validComparison, compareAmounts } = require('../comparing/rounds.ts');
  const source = readFileSync(`${__dirname}/../money/cad.ts`, 'utf8');
  const cad = [...source.matchAll(/id: '([^']+)', kind: '(coin|bill)', name: '[^']+', cents: (\d+)/g)]
    .map(([, id, kind, cents]) => ({ id, kind, cents: Number(cents) }));
  assert.deepEqual(cad.map(item => item.cents), [5,10,25,100,200,500,1000,2000,5000,10000]);
  const random = seeded(604);
  for (const kind of ['all', 'coin', 'bill']) for (const difficulty of ['easy','medium','hard']) for (let n=0;n<30;n++) {
    const money = cad.filter(item => kind === 'all' || item.kind === kind);
    const drawer = practiceMoney(difficulty,n,money);
    const values = Object.fromEntries(drawer.map(item => [item.id,item.cents]));
    for (const ceiling of [undefined,50000]) {
      const round = createRound(difficulty,n,money,random,ceiling);
      assert.equal(round.options.length,4);
      assert.equal(new Set(round.options.map(option => option.total)).size,4);
      assert.equal(round.options.filter(option => option.total === round.price).length,1);
      for (const option of round.options) assert.equal(option.total,option.pieces.reduce((sum,id) => sum+values[id],0));
      assert.equal(round.price % 5,0);
    }
    const change = createChangeRound(difficulty,n,money,random);
    assert.ok(change.paid > change.price);
    assert.ok(canMakeAmount(change.paid-change.price,drawer));
    assert.equal(change.paid,money.filter(item=>change.tender.includes(item.id)).reduce((sum,item)=>sum+item.cents*change.tender.filter(id=>id===item.id).length,0));
    const relation = ['<','=','>'][n%3];
    const comparison = createComparison(difficulty,n,money,random,relation);
    assert.ok(validComparison(comparison,drawer,difficulty));
    assert.equal(compareAmounts(comparison.left.total,comparison.right.total),relation);
  }
});
