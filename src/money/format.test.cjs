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
