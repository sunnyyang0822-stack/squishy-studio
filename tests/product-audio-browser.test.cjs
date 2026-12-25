const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const { chromium } = require('playwright');

const base = 'http://127.0.0.1:4376';
let browser, server;
before(async () => {
  server = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: '4376' } });
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve);
    server.once('error', reject);
    server.once('exit', code => reject(new Error('试听服务器退出 ' + code)));
  });
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_BROWSER_PATH || (existsSync(edge) ? edge : undefined),
    args: ['--autoplay-policy=user-gesture-required'],
  });
});
after(async () => { await browser?.close(); server?.kill(); });

async function room(t, width = 390) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  await page.addInitScript(() => {
    window.probe = { contexts: [], starts: [] };
    window.AudioContext = class extends AudioContext {
      constructor(options) { super(options); probe.contexts.push(this); }
      createBufferSource() {
        const source = super.createBufferSource(), start = source.start.bind(source);
        source.start = (...args) => {
          probe.starts.push({ at: this.currentTime, duration: source.buffer.duration });
          start(...args);
        };
        return source;
      }
    };
  });
  await page.goto(base + '/audio/');
  return page;
}

test('触屏试听由手势解锁，静音、零音量及返回前台均不补播，销毁后关闭音频', async t => {
  const p = await room(t);
  const starts = () => p.evaluate(() => probe.starts.length);
  assert.equal(await p.evaluate(() => probe.contexts.length), 0);
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  const sample = p.locator('.sample').first();
  await sample.tap();
  await p.waitForFunction(() => probe.starts.length === 1);
  assert.equal(await p.evaluate(() => probe.contexts[0].state), 'running');
  await p.locator('#mute').tap();
  assert.equal(await p.locator('#mute').getAttribute('aria-pressed'), 'false');
  await p.locator('#mute').tap();
  await p.locator('#volume').fill('0');
  await sample.tap();
  assert.equal(await starts(), 1);
  await p.locator('#volume').fill('48');
  await sample.tap();
  await p.waitForFunction(() => probe.starts.length === 2);
  await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await p.waitForFunction(() => probe.contexts[0].state === 'suspended');
  await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await p.waitForFunction(() => probe.contexts[0].state === 'running');
  assert.equal(await starts(), 2);
  await p.locator('#stop').tap();
  await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
  await p.waitForFunction(() => probe.contexts[0].state === 'closed');
  assert.equal(await p.evaluate(() => probe.contexts.length), 1);
});

test('音源下载失败可重试，停止后不播放尚在加载的试听', async t => {
  const p = await room(t, 320);
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  const pattern = '**/medium-1.wav';
  await p.route(pattern, route => route.fulfill({ status: 404 }), { times: 1 });
  await p.locator('.sample').first().click();
  await p.waitForFunction(() => document.querySelector('#status').textContent.includes('重试'));
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  await p.route(pattern, async route => { await pending; await route.continue(); }, { times: 1 });
  await p.locator('.sample').first().click();
  await p.locator('#stop').click();
  finish();
  await p.waitForLoadState('networkidle');
  assert.equal(await p.evaluate(() => probe.starts.length), 0);
  await p.locator('.sample').first().click();
  await p.waitForFunction(() => probe.starts.length === 1);
  assert.equal(await p.evaluate(() => probe.contexts.length), 1);
});
