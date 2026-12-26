const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { existsSync, mkdirSync } = require('node:fs');
const { resolve } = require('node:path');
const { chromium } = require('playwright');

const port = process.env.LOCAL_WORKS_PORT || '4389';
const url = 'http://127.0.0.1:' + port + '/works/';
const wax = { styleId: 'orb', coreMaterial: 'clay', coreColor: 'mint',
  shellMaterial: 'wax', shellColor: 'rose', waxThickness: 'thin' };
const polish = { styleId: 'cloud', coreMaterial: 'butter', coreColor: 'cream',
  shellMaterial: 'polish', shellColor: 'sky', waxThickness: null };
let server, browser;
before(async () => {
  const tmp = resolve('.tmp/works');
  mkdirSync(tmp, { recursive: true });
  process.env.TEMP = process.env.TMP = tmp;
  server = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: port } });
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve);
    server.once('error', reject);
    server.once('exit', () => reject(new Error('Server stopped')));
  });
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_BROWSER_PATH || (existsSync(edge) ? edge : undefined) });
  console.log(browser.version());
});
after(async () => { await browser?.close(); server?.kill(); });

async function mobile(t, width = 390, height = 844) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(async () => { await page.context().close(); assert.deepEqual(errors, []); });
  await page.goto(url);
  return page;
}
async function shot(page, name) {
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, name);
  if (process.env.WORKS_EVIDENCE === '1') await page.screenshot({ path: 'works/evidence/' + name + '.png', animations: 'disabled' });
}
async function checkNotice(page) {
  const lines = page.locator('.works-note span');
  assert.deepEqual(await lines.allTextContents(), ['作品仅保存在当前设备的浏览器中。', '清除网站数据后，作品可能会丢失。']);
  const first = await lines.first().boundingBox();
  const second = await lines.last().boundingBox();
  assert.ok(first && second && first.height > 0 && second.height > 0);
  assert.ok(second.y >= first.y + first.height - 0.5, '清除提示另起一行');
  assert.ok(second.y + second.height <= page.viewportSize().height, '两行提示在首屏可见');
}
async function seed(page, recipes) {
  const works = await page.evaluate(async recipes => {
    const { save } = await import('/src/local-works.mjs');
    return Promise.all(recipes.map(recipe => save({ recipeVersion: 1, recipe })));
  }, recipes);
  await page.reload();
  return works;
}
const open = (page, name) => page.getByRole('button', { name: new RegExp('^打开' + name) });
const close = page => page.getByRole('button', { name: '返回作品' }).tap();

test('空状态、刷新后多作品、昼夜窄屏和暂不可玩组合', async t => {
  const page = await mobile(t);
  await page.getByText('还没有保存的作品').waitFor();
  await checkNotice(page);
  await shot(page, 'mobile-empty');
  await seed(page, [{ ...wax, styleId: 'star', coreMaterial: 'marshmallow' }, wax, polish]);
  await open(page, '云朵').waitFor();
  assert.equal(await page.locator('.work-row').count(), 3);
  assert.ok(await open(page, '五角星').isDisabled());
  assert.ok(await open(page, '云朵').isEnabled());
  await page.getByText('雾蓝 · 指甲油').waitFor();
  await page.getByText('奶油白 · 慢回弹').waitFor();
  await checkNotice(page);
  await shot(page, 'mobile-day');
  await page.setViewportSize({ width: 320, height: 568 });
  await shot(page, 'narrow-day');
  await page.evaluate(() => localStorage.setItem('squishy-studio-theme', 'night'));
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'night');
  await open(page, '云朵').waitFor();
  await checkNotice(page);
  await shot(page, 'narrow-night');
  await page.setViewportSize({ width: 844, height: 390 });
  await shot(page, 'landscape-night');
  await page.setViewportSize({ width: 1280, height: 800 });
  await checkNotice(page);
  await shot(page, 'wide-night');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByText('还没有保存的作品').waitFor();
  await checkNotice(page);
  assert.equal(await page.locator('.work-row').count(), 0);
});

test('保存控件需实际写入，配额与存储拒绝均有中文反馈，恢复权限可重试', async t => {
  const page = await mobile(t);
  // Simulate A mounting the control alongside an actual live finished product.
  const [prior] = await seed(page, [wax]);
  await open(page, '奶油圆球').tap();
  const surface = page.locator('.work-stage .orb-input');
  await surface.waitFor();
  const canvas = await page.locator('.work-stage canvas').elementHandle();
  await page.evaluate(async recipe => {
    const { mountSave } = await import('/works/ui.mjs');
    const host = document.createElement('section');
    document.querySelector('dialog').append(host);
    mountSave(host, () => ({ recipeVersion: 1, recipe }));
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('', 'QuotaExceededError'); };
    window.allowWrite = () => { Storage.prototype.setItem = original; };
  }, wax);
  const action = page.getByRole('button', { name: '保存作品' });
  await action.tap();
  await page.getByText(/保存失败，浏览器存储空间不足/).waitFor();
  assert.equal(await page.getByText(/已保存到当前浏览器/).count(), 0);
  assert.equal(await page.evaluate(() => localStorage.length), 1);
  await shot(page, 'save-quota');
  await surface.focus();
  await page.keyboard.down('Space');
  await page.waitForFunction(() => document.querySelector('.work-stage').thinWaxDiagnostics({ measure: false }).thinWax.detached > 0);
  await page.keyboard.up('Space');
  await page.evaluate(() => window.allowWrite());
  await page.getByRole('button', { name: '重试保存' }).tap();
  await page.getByText(/已保存到当前浏览器/).waitFor();
  assert.ok(await canvas.evaluate(el => el.isConnected), '保存失败、重试均保留同一成品');
  await shot(page, 'save-success');
  await page.reload();
  const { works } = await page.evaluate(async () => (await import('/src/local-works.mjs')).list());
  assert.equal(works.length, 2);
  assert.deepEqual(works[1], prior);
  assert.deepEqual(works[0].recipe, wax);
  await open(page, '奶油圆球').first().tap();
  await surface.waitFor();
  assert.equal(await page.locator('.work-stage').evaluate(el => el.thinWaxDiagnostics({ measure: false }).thinWax.detached), 0);
  await close(page);
  await page.addInitScript(() => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    window.allowStorage = () => Object.defineProperty(window, 'localStorage', descriptor);
    Object.defineProperty(window, 'localStorage', {
      configurable: true, get() { throw new DOMException('', 'SecurityError'); },
    });
  });
  await page.reload();
  await page.getByText(/无法读取作品，浏览器存储不可用/).waitFor();
  assert.equal(await page.locator('.works-empty').count(), 0);
  await shot(page, 'read-denied');
  await page.evaluate(async recipe => {
    const { mountSave } = await import('/works/ui.mjs');
    const root = document.querySelector('main');
    root.style.textAlign = 'center';
    document.documentElement.dataset.theme = 'night';
    mountSave(root, () => ({ recipeVersion: 1, recipe }));
  }, wax);
  await action.tap();
  await page.getByText(/保存失败，浏览器存储不可用/).waitFor();
  await shot(page, 'save-denied-night');
  await page.reload();
  await page.evaluate(() => window.allowStorage());
  await page.getByRole('button', { name: '重新读取' }).tap();
  await open(page, '奶油圆球').first().waitFor();
  assert.equal(await open(page, '奶油圆球').count(), 2);
});

test('坏数据、过期版本、失效配方隔离；另一标签移除后不能打开快照', async t => {
  const page = await mobile(t);
  const [good] = await seed(page, [wax]);
  await page.evaluate(() => {
    const prefix = 'squishy-studio:work:';
    localStorage.setItem(prefix + 'a'.repeat(32), '{');
    localStorage.setItem(prefix + 'b'.repeat(32), JSON.stringify({ version: 0 }));
    const id = 'c'.repeat(32);
    localStorage.setItem(prefix + id, JSON.stringify({ version: 1, recipeVersion: 1, id, createdAt: 0, recipe: {} }));
  });
  await page.reload();
  await page.getByText(/3 件作品无法打开/).waitFor();
  assert.equal(await page.locator('.work-row').count(), 1);
  await shot(page, 'mobile-invalid');
  const other = await page.context().newPage();
  await other.goto(url);
  await other.evaluate(async id => (await import('/src/local-works.mjs')).remove(id), good.id);
  await open(page, '奶油圆球').tap();
  await page.getByText(/找不到这份作品/).waitFor();
  assert.ok(await page.locator('dialog').isHidden());
  await shot(page, 'removed-elsewhere');
  await page.reload();
  assert.equal(await page.locator('.works-empty, .work-row').count(), 0);
  assert.equal(await page.evaluate(() => localStorage.length), 3);
});

test('真实薄蜡试捏脱落后同配方重开，壳芯与碎片均复原；切换指甲油使用原内芯和颜色', { timeout: 120000 }, async t => {
  const page = await mobile(t);
  const [work] = await seed(page, [wax, polish]);
  const ready = () => page.waitForFunction(() => document.querySelector('.work-stage').thinWaxDiagnostics?.({ measure: false }).enabled);
  const inspect = () => page.locator('.work-stage').evaluate(el => {
    const { thinWax, corePositions, coreRestPositions, coreColor, shellColor, presetId } = el.thinWaxDiagnostics({ measure: false });
    return { cracked: thinWax.cracked, detached: thinWax.detached, living: thinWax.living,
      atRest: corePositions.every((p, index) => p === coreRestPositions[index]), coreColor, shellColor, presetId };
  });
  await open(page, '奶油圆球').tap();
  await ready();
  const intact = await inspect();
  assert.deepEqual(intact, { cracked: 0, detached: 0, living: 0, atRest: true, coreColor: 'mint', shellColor: 'rose', presetId: 'thin-wax' });
  const input = page.locator('.work-stage .orb-input');
  await input.waitFor();
  const box = await input.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height * .44 }] });
  await page.waitForFunction(() => document.querySelector('.work-stage').thinWaxDiagnostics({ measure: false }).thinWax.detached > 0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const damaged = await inspect();
  assert.ok(damaged.detached > 0 && !damaged.atRest);
  await shot(page, 'wax-damaged');
  await close(page);
  await input.waitFor({ state: 'detached' });
  assert.deepEqual(await page.evaluate(async id => (await import('/src/local-works.mjs')).get(id), work.id), work);
  await open(page, '奶油圆球').tap();
  await ready();
  assert.deepEqual(await inspect(), intact);
  await input.waitFor();
  await shot(page, 'wax-reopened');
  await close(page);
  await open(page, '云朵').tap();
  await page.waitForFunction(() => document.querySelector('.work-stage').polishDiagnostics?.().enabled);
  const coating = await page.locator('.work-stage').evaluate(el => {
    const { coreColor, shellColor, feelId, state } = el.polishDiagnostics();
    return [el.dataset.style, coreColor, shellColor, feelId, state.maxDamage];
  });
  assert.deepEqual(coating, ['cloud', 'cream', 'sky', 'slow-rebound', 0]);
  await input.waitFor();
  await shot(page, 'polish-opened');
});

test('成品资源加载失败后可退出重试，不改写原记录', async t => {
  const page = await mobile(t);
  const [work] = await seed(page, [polish]);
  await page.route('**/*.glb', route => route.abort());
  await open(page, '云朵').tap();
  await page.getByText(/暂时无法显示成品/).waitFor();
  await close(page);
  await page.unroute('**/*.glb');
  await open(page, '云朵').tap();
  await page.locator('.work-stage canvas').waitFor();
  assert.deepEqual(await page.evaluate(async id => (await import('/src/local-works.mjs')).get(id), work.id), work);
});
