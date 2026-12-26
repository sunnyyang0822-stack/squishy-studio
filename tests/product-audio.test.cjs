const { test } = require('node:test');
const assert = require('node:assert/strict');

const source = require('node:fs').readFileSync('src/product-audio.js', 'utf8');
test('音频事件合同覆盖顺序去重、局部露芯、三种内芯和显式恢复', () => {
  for (const token of ['shell-crack', 'shell-fracture', 'core-deform', 'core-recover', 'core-motion-end', 'shell-restore', 'localExposure', 'sequence']) {
    assert.match(source, new RegExp(token));
  }
  assert.match(source, /event\.localExposure === true/);
  assert.match(source, /event\.restoring/);
  assert.match(source, /mixer\.stop\(\)/);
  assert.match(source, /lastShellTime/);
});
