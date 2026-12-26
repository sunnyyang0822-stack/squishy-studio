const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createFixture, contactPoint } = require('./helpers/thick-nonpaw-geometry.cjs');

test('finished slow cloud thick wax preserves reference motion and contact geometry', async t => {
  const runs = await Promise.all([false, true].map(certifyClearance =>
    createFixture('cloud', 'thick-wax', 'slow-rebound', false, { certifyClearance })));
  const samples = runs.map(() => ({ ms: [], queries: 0 }));
  try {
    for (const f of runs) {
      f.wax.getQueryCounters(true);
      f.begin(contactPoint(f.mesh, .4, .05));
    }
    for (let frame = 0; frame < 100; frame++) {
      for (const i of [frame % 2, 1 - frame % 2]) {
        const f = runs[i];
        if (frame >= 70 && frame < 85) f.move(contactPoint(f.mesh, .4, .05 + (frame - 70) / 110), .025);
        if (frame === 85) f.end();
        const start = performance.now();
        f.tick();
        samples[i].ms.push(performance.now() - start);
        samples[i].queries += f.wax.getQueryCounters().nearestCalls;
      }
      const [a, b] = runs.map(f => f.wax.getSurfaceSnapshot({ renderOnly: true }));
      assert.deepEqual(a.positions, b.positions, 'positions at frame ' + frame);
      assert.deepEqual(a.normals, b.normals, 'normals at frame ' + frame);
      assert.deepEqual(runs[0].wax.getState(), runs[1].wax.getState());
    }
    assert.ok(runs[0].wax.getState().detached > 0);
    for (const { ms, queries } of samples) {
      ms.sort((a, b) => a - b);
      t.diagnostic(JSON.stringify({ frames: ms.length, queries, median: ms[50], p95: ms[95], max: ms.at(-1), over100: ms.filter(v => v > 100).length }));
    }
    assert.ok(samples[1].queries < samples[0].queries);
  } finally { for (const f of runs) f.dispose(); }
});
