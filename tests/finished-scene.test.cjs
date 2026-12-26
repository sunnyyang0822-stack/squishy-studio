const { test } = require('node:test');
const assert = require('node:assert/strict');

test('finished contract preserves every real recipe: 63 wax and 21 polish, never paw or sugar', async () => {
  const { finishedStyles, finishedConfig, supportsFinishedRecipe } = await import('../src/finished-recipe.mjs');
  assert.equal(finishedStyles.length, 7);
  let count = 0;
  for (const styleId of finishedStyles) for (const coreMaterial of ['clay', 'marshmallow', 'butter']) for (const waxThickness of ['thin', 'medium', 'thick', null]) {
    const recipe = { styleId, coreMaterial, coreColor: 'mint', shellColor: 'rose', waxThickness, shellMaterial: waxThickness ? 'wax' : 'polish' };
    assert.ok(supportsFinishedRecipe(recipe));
    const config = finishedConfig(recipe);
    assert.deepEqual(config.recipe, recipe); assert.equal(config.mode, 'finished'); assert.equal(config.waxCollection, false);
    assert.equal(config.feelId, coreMaterial === 'butter' ? 'slow-rebound' : coreMaterial);
    assert.equal(config.appearanceId, coreMaterial === 'butter' ? 'full-matte' : 'matte');
    assert.equal(config.recipeKey, finishedConfig(Object.fromEntries(Object.entries(recipe).reverse())).recipeKey);
    for (const change of [{ styleId: 'paw' }, { styleId: 'unknown' }, { shellMaterial: 'sugar' }, { coreMaterial: 'unknown' }, { coreColor: 'no-color' }, { shellColor: 'no-color' }]) {
      assert.equal(supportsFinishedRecipe({ ...recipe, ...change }), false);
      assert.throws(() => finishedConfig({ ...recipe, ...change }), { code: 'UNSUPPORTED_RECIPE' });
    }
    count++;
  }
  assert.equal(count, 84);
});

test('events follow real vertex and shell changes; stationary holds and marshmallow release invent no motion', async () => {
  const { createSceneEvents } = await import('../src/scene-events.mjs');
  const rest = Float32Array.of(0, 0, 1), positions = rest.slice(), events = [];
  const observer = createSceneEvents(rest, event => events.push(event));
  const shell = { cracked: 0, detached: 0, panels: 10 };
  observer.configure({ recipeKey: 'one', feelId: 'marshmallow' }, positions, { ...shell });
  const frame = { elapsed: .1, active: true, restoring: false, time: 1 };
  observer.sample(positions, { ...shell }, frame); assert.equal(events.length, 0);
  positions[2] = .8; shell.cracked = 1;
  observer.sample(positions, { ...shell }, frame);
  assert.deepEqual(events.map(e => e.type), ['shell-crack', 'core-deform']);
  assert.ok(events[1].speed > 1.9 && events[1].speed < 2.1);
  observer.sample(positions, { ...shell }, frame);
  assert.equal(events.at(-1).type, 'core-motion-end');
  const stationaryCount = events.length;
  observer.sample(positions, { ...shell }, { ...frame, active: false }); assert.equal(events.length, stationaryCount);
  shell.detached = 1; observer.sample(positions, { ...shell }, frame);
  assert.equal(events.at(-1).type, 'shell-fracture'); assert.equal(events.at(-1).exposure, .1);
  positions[2] = .9; observer.sample(positions, { ...shell }, { ...frame, active: false });
  assert.equal(events.at(-1).type, 'core-recover');
  observer.dispose(); observer.sample(rest, { ...shell, cracked: 10 }, frame); assert.equal(events.at(-1).type, 'core-recover');
  assert.equal(new Set(events.map(e => e.sequence)).size, events.length);
});

test('contact visibility follows the actual deformed meshes, never a global detached count', async () => {
  const THREE = await import('three');
  const { contactExposure } = await import('../src/contact-exposure.mjs');
  const ray = new THREE.Raycaster(new THREE.Vector3(0, 0, 2), new THREE.Vector3(0, 0, -1));
  const core = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const film = new THREE.Mesh(new THREE.PlaneGeometry(1, 1));
  const shell = new THREE.Group();
  shell.add(film);
  film.position.z = .01;
  shell.updateMatrixWorld(true);
  const probe = material => contactExposure(ray, core, shell, material);
  assert.equal(probe('wax'), false);
  film.geometry.translate(1, 0, 0);
  assert.equal(probe('wax'), true);
  film.geometry.translate(-1, 0, 0);
  assert.equal(probe('wax'), false);
  film.geometry.setAttribute('polishDamage', new THREE.Float32BufferAttribute([0, 0, 0, 0], 1));
  assert.equal(probe('polish'), false);
  film.geometry.attributes.polishDamage.array.fill(.9);
  assert.equal(probe('polish'), null, 'GPU-only aperture cannot be inferred from high damage');
  ray.ray.origin.x = 3;
  assert.equal(probe('wax'), null, 'no current core hit');
  core.geometry.dispose(); core.material.dispose(); film.geometry.dispose(); film.material.dispose();
});

test('v1 separates covered, exposed, unknown and inactive contacts from the global fraction', async () => {
  const { createSceneEvents } = await import('../src/scene-events.mjs');
  const rest = Float32Array.of(0, 0, 1), events = [];
  const observer = createSceneEvents(rest, event => events.push(event));
  const shell = { cracked: 1, detached: 1, panels: 10 };
  observer.configure({ shellMaterial: 'wax' }, rest, shell);
  let queries = 0;
  for (const [i, local] of [false, true, null, true].entries()) {
    observer.sample(Float32Array.of(0, 0, .9 - i / 10), shell, {
      elapsed: .01, active: i !== 3, time: 1 + i / 100, restoring: false,
      readContact: () => { queries++; return local; },
    });
  }
  assert.equal(queries, 3);
  assert.deepEqual(events.map(e => e.localExposure), [false, true, null, null]);
  assert.ok(events.every(e => e.version === 1 && e.type === 'core-deform' && e.exposure === .1));
});
