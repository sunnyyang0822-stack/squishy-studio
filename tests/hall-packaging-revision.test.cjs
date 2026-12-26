const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

test('hall revision keeps the requested visual and access constraints', () => {
  const spec = JSON.parse(readFileSync('assets-source/hall-packaging/spec.json', 'utf8'));
  const manifest = JSON.parse(readFileSync('assets/hall-packaging/manifest.json', 'utf8'));
  const runtime = readFileSync('src/hall-packaging/runtime.mjs', 'utf8');
  const gallery = readFileSync('collections/index.html', 'utf8');
  const galleryScript = readFileSync('collections/gallery-packaging.js', 'utf8');

  assert.equal(spec.render.tiltDegrees, 8);
  assert.ok(manifest.styles.cloud.contactShare <= .45, `cloud contactShare ${manifest.styles.cloud.contactShare}`);
  assert.equal(spec.styles.cloud.tag.shape, 'cloud');
  assert.equal(spec.styles.star.tag.shape, 'ticket');
  assert.match(runtime, /texture2D\(filmShade, vUv\)/);
  assert.match(runtime, /power: 3\.8/);
  assert.match(gallery, /hall-package-canvas/);
  assert.match(gallery, /href="\/squishy\/cloud\/\?style=cloud"/);
  assert.match(gallery, /href="\/squishy\/cloud\/\?style=star"/);
  assert.match(galleryScript, /placeName\(name, result\.quad/);
  assert.match(readFileSync('collections/gallery.css', 'utf8'), /squishy-pocket-ink\.woff2/);
  assert.match(galleryScript, /minimum: 10/);
});

test('hall packaging entry stays one keyboard-accessible semantic link', () => {
  const html = readFileSync('collections/index.html', 'utf8');
  for (const id of ['cloud', 'star']) {
    const card = html.match(new RegExp(`<li class="style-card" id="style-${id}">([\\s\\S]*?)</li>`))[1];
    assert.equal((card.match(/<a\b/g) || []).length, 1, id);
    assert.match(card, new RegExp(`href="/squishy/cloud/\\?style=${id}"`));
    assert.match(card, /aria-label=/);
  }
});
