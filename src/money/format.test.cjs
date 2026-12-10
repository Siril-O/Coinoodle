const { formatMoney } = require('./format.ts');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { formatUsdAmount } = require('./format.ts');

test('labels use whole dollars and cents, without decimal notation', () => {
  for (const [cents, label] of [[0, '0 cents'], [1, '1 cent'], [5, '5 cents'], [25, '25 cents'], [100, '1 dollar'], [105, '1 dollar 5 cents'], [101, '1 dollar 1 cent'], [150, '1 dollar 50 cents'], [201, '2 dollars 1 cent'], [10000, '100 dollars']]) {
    assert.equal(formatUsdAmount(cents), label);
  }
});
test('symbol labels keep dollars and cents visibly separate', () => {
  assert.equal(formatUsdAmount(5, 'symbols'), '5¢');
  assert.equal(formatUsdAmount(100, 'symbols'), '$1');
  assert.equal(formatUsdAmount(105, 'symbols'), '$1 + 5¢');
});
test('rejects fractional, negative, and unsafe cent values', () => {
  for (const value of [-1, 1.05, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => formatUsdAmount(value), RangeError);
  }
});

test('euros use euro symbols and spoken euro names without decimal notation', () => {
  const { formatMoney } = require('./format.ts');
  assert.equal(formatMoney(210, 'EUR', 'symbols'), '€2 + 10c');
  assert.equal(formatMoney(100, 'EUR'), '1 euro');
  assert.equal(formatMoney(205, 'EUR'), '2 euros 5 cents');
  assert.equal(formatMoney(50, 'EUR', 'symbols'), '50c');
});

test('złoty labels use separated zł/gr amounts and Polish noun forms', () => {
  assert.equal(formatMoney(105, 'PLN', 'symbols'), '1 zł + 5 gr');
  assert.equal(formatMoney(250, 'PLN', 'symbols'), '2 zł + 50 gr');
  assert.equal(formatMoney(0, 'PLN', 'symbols'), '0 gr');
  for (const [amount, expected] of [[100,'1 złoty'],[200,'2 złote'],[500,'5 złotych'],[1200,'12 złotych'],[2200,'22 złote'],[10100,'101 złotych'],[2,'2 grosze'],[12,'12 groszy'],[22,'22 grosze'],[101,'1 złoty 1 grosz']]) assert.equal(formatMoney(amount, 'PLN'), expected);
  for (const bad of [-1, 0.5, Infinity, NaN]) assert.throws(() => formatMoney(bad, 'PLN'), RangeError);
});

test('hryvnia labels use separate units and Ukrainian noun forms', () => {
  assert.equal(formatMoney(150, 'UAH', 'symbols'), '1 ₴ + 50 коп');
  assert.equal(formatMoney(0, 'UAH', 'symbols'), '0 коп');
  assert.equal(formatMoney(100, 'UAH'), '1 гривня');
  assert.equal(formatMoney(200, 'UAH'), '2 гривні');
  assert.equal(formatMoney(500, 'UAH'), '5 гривень');
  assert.equal(formatMoney(2100, 'UAH'), '21 гривня');
  assert.equal(formatMoney(11100, 'UAH'), '111 гривень');
  assert.equal(formatMoney(50, 'UAH'), '50 копійок');
  assert.equal(formatMoney(200000, 'UAH', 'symbols'), '2000 ₴');
  assert.throws(() => formatMoney(-1, 'UAH'), RangeError);
});

test('Canadian dollars use dollar signs and cents in every supported language', () => {
  assert.equal(formatMoney(225, 'CAD', 'symbols'), '$2 + 25¢');
  assert.equal(formatMoney(0, 'CAD', 'symbols'), '0¢');
  assert.equal(formatMoney(10000, 'CAD', 'symbols'), '$100');
  assert.equal(formatMoney(225, 'CAD'), '2 dollars 25 cents');
  assert.equal(formatMoney(225, 'CAD', 'words', 'pl'), '2 dolary 25 centów');
  assert.equal(formatMoney(225, 'CAD', 'words', 'uk'), '2 долари 25 центів');
});
