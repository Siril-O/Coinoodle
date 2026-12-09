const { test } = require('node:test');
const assert = require('node:assert/strict');
const { screens, screenHash, screenFromHash } = require('./routes.ts');
test('Every screen has a unique bookmarkable route', () => {
  assert.equal(new Set(screens.map(screenHash)).size, screens.length);
  for (const screen of screens) assert.equal(screenFromHash(screenHash(screen)), screen);
});
test('Old home links and unknown routes safely open activities', () => {
  for (const hash of ['', '#', '#/', '#/unknown']) assert.equal(screenFromHash(hash), 'activities');
  assert.equal(screenFromHash('#/count/'), 'count');
  assert.equal(screenFromHash('#/settings?from=home'), 'welcome');
});
