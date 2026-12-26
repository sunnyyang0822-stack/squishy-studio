const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

test('hall back-film shader samples the baked contact shade', () => {
  const source = readFileSync('src/hall-packaging/runtime.mjs', 'utf8');
  assert.match(source, /uniform sampler2D filmShade/);
  assert.match(source, /texture2D\(filmShade,\s*vUv\)/);
  assert.match(source, /\.replace\('gl_FragColor = vec4\(vec3\(filmTint\) \* filmAlpha \* \.18 \+ specular, filmAlpha\);'/);
  assert.match(source, /filmAlpha \* \.18 \+ vec3\(\.18, \.15, \.16\) \* s/);
  assert.doesNotMatch(source, /filmAlpha \* \.3 \+ vec3\(\.18, \.15, \.16\) \* s/);
});
