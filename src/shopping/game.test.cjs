const { test } = require('node:test');
const assert = require('node:assert/strict');
const { GAME_LENGTH, newGame, recordTry, gameScore, nextDifficulty, restoreGame, validQuestion, validCountingQuestion } = require('./game.ts');

function finish(firstTry) {
  let game = newGame();
  for (let i = 0; i < GAME_LENGTH; i++) {
    if (i >= firstTry) game = recordTry(recordTry(game, false), false);
    game = recordTry(game, true);
  }
  return game;
}
test('ten customers finish a game; retries do not advance the round or count as first try', () => {
  const game = finish(8);
  assert.deepEqual(game, { solved: 10, firstTry: 8, extraTries: 4, roundTries: 0 });
  assert.equal(gameScore(game), 80);
  assert.deepEqual(recordTry(game, true), game);
  assert.deepEqual(recordTry(game, false), game);
  assert.deepEqual(newGame(), { solved: 0, firstTry: 0, extraTries: 0, roundTries: 0 });
});
test('harder levels require a completed game strictly above 80 percent', () => {
  assert.equal(nextDifficulty(finish(8), 'easy'), null);
  assert.equal(nextDifficulty(finish(9), 'easy'), 'medium');
  assert.equal(nextDifficulty(finish(10), 'medium'), 'hard');
  assert.equal(nextDifficulty(finish(10), 'hard'), null);
  assert.equal(nextDifficulty({ solved: 9, firstTry: 9, extraTries: 0, roundTries: 0 }, 'easy'), null);
});
test('saved game restores pending retries, while invalid and legacy saves start fresh', () => {
  const pending = recordTry(recordTry(newGame(), true), false);
  assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(pending))), pending);
  for (const value of [undefined, null, {}, { solved: 11, firstTry: 11, extraTries: 0, roundTries: 0 }, { solved: 2, firstTry: 1, extraTries: 0, roundTries: 0 }]) assert.deepEqual(restoreGame(value), newGame());
});
test('resumed change questions keep the same price and require valid customer money', () => {
  const catalog = [{ id: 'one', cents: 100 }, { id: 'five', cents: 500 }];
  const expected = { number: 2, price: 200, item: { name: 'Toy car', picture: 'car' } };
  const saved = { ...expected, price: 300, paid: 500, tender: ['five'] };
  assert.equal(validQuestion(saved, expected, catalog, true), true);
  assert.equal(validQuestion({ ...saved, tender: ['missing'] }, expected, catalog, true), false);
  assert.equal(validQuestion({ ...saved, paid: 100 }, expected, catalog, true), false);
  assert.equal(validQuestion({ ...saved, number: 3 }, expected, catalog, true), false);
  assert.equal(validQuestion({ ...saved, price: -1 }, expected, catalog, false), false);
});

test('counting session restoration checks real money choices and exactly one answer', () => {
  const money = [{ id: 'one', cents: 100 }, { id: 'two', cents: 200 }, { id: 'five', cents: 500 }];
  const round = { number: 1, price: 200, item: { name: 'Teddy bear', picture: 'teddy' }, options: [
    { id: 'a', pieces: ['one'], total: 100 }, { id: 'b', pieces: ['two'], total: 200 },
    { id: 'c', pieces: ['one','two'], total: 300 }, { id: 'd', pieces: ['five'], total: 500 },
  ] };
  assert.equal(validCountingQuestion(JSON.parse(JSON.stringify(round)), round, money), true);
  assert.equal(validCountingQuestion({ ...round, options: [] }, round, money), false);
  assert.equal(validCountingQuestion({ ...round, options: [...round.options.slice(0,3), round.options[1]] }, round, money), false);
  assert.equal(validCountingQuestion({ ...round, options: round.options.map(o => ({ ...o, total: o.total + 1 })) }, round, money), false);
});
