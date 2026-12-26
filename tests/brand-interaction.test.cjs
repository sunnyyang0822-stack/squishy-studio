const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chooseBrandFeel, validatedBrandPresets } = require('../src/brand-presets.mjs');

test('首页随机池仅包含已验证手感且固定随机值可复测', () => {
  assert.deepEqual(validatedBrandPresets, ['clay', 'slow-rebound']);
  assert.equal(chooseBrandFeel(() => 0), 'clay');
  assert.equal(chooseBrandFeel(() => .99), 'slow-rebound');
});
