const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const prefix = 'squishy-studio:work:';
const recipe = { styleId: 'cloud', coreMaterial: 'butter', coreColor: 'sky',
  shellMaterial: 'polish', shellColor: 'mint', waxThickness: null };
const input = { recipeVersion: 1, recipe };
let api, rows, store;
const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
before(async () => { api = await import('../src/local-works.mjs'); });
beforeEach(() => {
  rows = new Map();
  store = {
    get length() { return rows.size; },
    key(index) { return [...rows.keys()][index] ?? null; },
    getItem(key) { return rows.get(key) ?? null; },
    setItem(key, value) { rows.set(key, value); },
    removeItem(key) { rows.delete(key); },
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store });
});
after(() => {
  if (original) Object.defineProperty(globalThis, 'localStorage', original);
  else delete globalThis.localStorage;
});

test('只序列化最终六字段，重复保存独立，重载、试捏与移除互不污染', async () => {
  const noisy = { ...recipe, feelId: 'clay', damage: 1, sketch: [1], fragments: [], shellColors: {}, preset: { speed: 0 } };
  noisy.mesh = noisy;
  const a = await api.save({ ...input, recipe: noisy });
  const b = await api.save(input);
  assert.notEqual(a.id, b.id);
  assert.deepEqual(JSON.parse(rows.get(prefix + a.id)), { id: a.id, createdAt: a.createdAt, version: 1, ...input });
  noisy.coreMaterial = 'clay';
  a.recipe.styleId = 'orb';
  const fresh = await import('../src/local-works.mjs?reload');
  const plays = [];
  const host = { supports: () => true, onOpen: work => {
    plays.push(work.recipe);
    work.recipe.damage = 1;
    return 'opened';
  } };
  assert.equal(await fresh.openWork(a.id, host), 'opened');
  await fresh.openWork(a.id, { ...host, onOpen: work => plays.push(work.recipe) });
  assert.deepEqual(plays, [{ ...recipe, damage: 1 }, recipe]);
  assert.deepEqual((await fresh.get(b.id)).recipe, recipe);
  rows.set('squishy-studio-theme', 'night');
  assert.equal(await fresh.remove(a.id), true);
  assert.equal(await fresh.remove(a.id), false);
  assert.equal(await fresh.remove('squishy-studio-theme'), false);
  assert.equal(rows.get('squishy-studio-theme'), 'night');
  assert.deepEqual(await fresh.list(), { works: [b], issues: [] });
  await assert.rejects(fresh.get(a.id), { code: 'NOT_FOUND' });
});

test('七造型、三内芯、三档蜡及指甲油均无损往返，按时间倒序列出', async t => {
  let timestamp = 1780000000000;
  t.mock.method(Date, 'now', () => timestamp++);
  const saved = [];
  for (const styleId of ['orb', 'cloud', 'cylinder', 'donut', 'pyramid', 'flower', 'star']) {
    for (const coreMaterial of ['clay', 'marshmallow', 'butter']) {
      for (const waxThickness of ['thin', 'medium', 'thick', null]) {
        const expected = { ...recipe, styleId, coreMaterial, shellMaterial: waxThickness ? 'wax' : 'polish', waxThickness };
        const work = await api.save({ ...input, recipe: expected });
        assert.deepEqual((await api.get(work.id)).recipe, expected);
        saved.push(work);
      }
    }
  }
  assert.deepEqual((await api.list()).works, saved.reverse());
});

test('拒绝缺字段、错误类型、暂缓选项和无效版本，不猜测默认值', async () => {
  for (const field of Object.keys(recipe)) {
    const partial = { ...recipe };
    delete partial[field];
    await assert.rejects(api.save({ ...input, recipe: partial }), { code: 'INVALID_RECIPE' });
  }
  for (const changes of [{ styleId: 'paw' }, { styleId: 'unknown' }, { coreMaterial: 'slow-rebound' },
    { coreColor: 'constructor' }, { coreColor: ['rose'] }, { shellColor: null }, { shellColor: '#abc' },
    { shellMaterial: 'sugar' }, { shellMaterial: 'wax' }, { shellMaterial: 'wax', waxThickness: 'huge' },
    { waxThickness: 'thin' }, { waxThickness: undefined }]) {
    await assert.rejects(api.save({ ...input, recipe: { ...recipe, ...changes } }), { code: 'INVALID_RECIPE' });
  }
  await assert.rejects(api.save({ recipeVersion: 2, recipe }), { code: 'UNSUPPORTED_VERSION' });
  await assert.rejects(api.save({ recipe }), { code: 'CORRUPT' });
  assert.equal(rows.size, 0);
});

test('损坏、旧版和失效记录单独隔离，保留原数据；点击时重新检查可用性', async () => {
  const good = await api.save(input);
  const bad = await api.save(input);
  const key = prefix + bad.id;
  const noOpen = { supports: () => true, onOpen: () => assert.fail('不能打开') };
  for (const [raw, code] of [
    ['{', 'CORRUPT'], ['null', 'CORRUPT'], [JSON.stringify(good), 'CORRUPT'],
    [JSON.stringify({ ...bad, createdAt: 1e19 }), 'CORRUPT'],
    [JSON.stringify({ ...bad, version: 0 }), 'UNSUPPORTED_VERSION'],
    [JSON.stringify({ ...bad, recipeVersion: 3 }), 'UNSUPPORTED_VERSION'],
    [JSON.stringify({ ...bad, recipe: { ...recipe, styleId: 'paw' } }), 'INVALID_RECIPE'],
  ]) {
    rows.set(key, raw);
    assert.deepEqual(await api.list(), { works: [good], issues: [{ id: bad.id, code }] });
    await assert.rejects(api.openWork(bad.id, noOpen), { code });
    assert.equal(rows.get(key), raw);
  }
  await assert.rejects(api.openWork(good.id, { ...noOpen, supports: () => false }), { code: 'UNPLAYABLE' });
  rows.clear();
  await assert.rejects(api.openWork(good.id, noOpen), { code: 'NOT_FOUND' });
});

test('写入后读回失败只撤销当次新键，重试成功仅多一份作品', async () => {
  const previous = await api.save(input);
  const read = store.getItem;
  let reads = 0;
  store.getItem = key => {
    if (++reads === 2) throw new DOMException('', 'SecurityError');
    return read(key);
  };
  await assert.rejects(api.save(input), { code: 'UNAVAILABLE' });
  assert.deepEqual((await api.list()).works, [previous]);
  const retry = await api.save(input);
  assert.deepEqual(new Set((await api.list()).works.map(work => work.id)), new Set([previous.id, retry.id]));
});

test('保留已有记录，明确区分空间不足、拒绝、静默写失败和标识碰撞', async t => {
  const first = await api.save(input);
  const before = [...rows];
  t.mock.method(globalThis.crypto, 'getRandomValues', () => Uint8Array.from(Buffer.from(first.id, 'hex')));
  await assert.rejects(api.save(input), { code: 'WRITE_FAILED' });
  t.mock.restoreAll();
  store.setItem = () => {};
  await assert.rejects(api.save(input), { code: 'WRITE_FAILED' });
  for (const [name, code] of [['QuotaExceededError', 'QUOTA'], ['SecurityError', 'UNAVAILABLE']]) {
    store.setItem = () => { throw new DOMException('', name); };
    await assert.rejects(api.save(input), { code });
  }
  assert.deepEqual([...rows], before);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new DOMException('', 'SecurityError'); } });
  for (const call of [api.list(), api.save(input), api.get(first.id), api.remove(first.id)]) {
    await assert.rejects(call, { code: 'UNAVAILABLE' });
  }
});
