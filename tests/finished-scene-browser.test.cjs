const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
if (process.env.FINISHED_EVIDENCE === '1') process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.resolve('.tmp/playwright');
const { chromium } = require('playwright');
const { installStyleProbe } = require('./helpers/squishy-browser.cjs');
const { installWaxStyleProbe, projectedMeshContact, geometryOK } = require('./helpers/wax-style-probe.cjs');
const { armWaxUploadEnd, readWaxUploadEnd } = require('./helpers/wax-upload-observer.cjs');
const { maximumDepth } = require('../scripts/capture-thick-nonpaw.cjs');
const { inputFor } = require('../scripts/capture-thick-orb-cores.cjs');
const styles = ['orb', 'cloud', 'cylinder', 'donut', 'pyramid', 'flower', 'star'];
const cores = ['clay', 'marshmallow', 'butter'];
const cases = process.env.FINISHED_CASES?.split(',').map(value => value.split(':')) || styles.flatMap(s => cores.flatMap(c => ['thin', 'medium', 'thick'].map(w => [s, c, w])));
const devices = process.env.FINISHED_DEVICES?.split(',') || ['desktop', 'mobile'];
const port = process.env.FINISHED_PORT || '4391', base = `http://127.0.0.1:${port}`;
const evidence = process.env.FINISHED_EVIDENCE === '1';
const output = path.resolve(evidence ? 'artifacts/wax-product' : '.tmp/finished-results');
let browser, server;
before(async () => {
  fs.mkdirSync(output, { recursive: true });
  // Chrome adds /org.chromium.Chromium.XXXXXX/SingletonSocket under TMPDIR.
  // Keep this in the project and below Linux's 108-byte sockaddr_un limit.
  const temporary = path.resolve('.tmp/f'); fs.mkdirSync(temporary, { recursive: true });
  if (process.platform === 'linux') assert.ok(Buffer.byteLength(temporary + '/org.chromium.Chromium.XXXXXX/SingletonSocket') < 108,
    'Chromium SingletonSocket path exceeds the Linux socket limit');
  process.env.TEMP = process.env.TMP = process.env.TMPDIR = temporary;
  server = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: port }, stdio: 'ignore' });
  for (let i = 0; i < 100; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise(r => setTimeout(r, 100)); }
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_BROWSER_PATH || (fs.existsSync(edge) ? edge : undefined) });
});
after(async () => { await browser?.close(); server?.kill(); });
const diagnostic = (page, measure = false) => page.locator('.toy-mount').evaluate((el, measure) => el.thinWaxDiagnostics({ measure, exhaustive: measure }), measure);
const restored = page => page.waitForFunction(() => { const d = document.querySelector('.toy-mount').thinWaxDiagnostics({ measure: false }); return d.thinWax.detached === 0 && d.thinWax.cracked === 0 && d.corePositions.every((v, i) => v === d.coreRestPositions[i]); }, null, { timeout: 30000 });

for (const [style, core, thickness] of cases) for (const device of devices) test(`finished ${style}/${core}/${thickness}/${device}: actual GPU, input, geometry, restore, lifecycle`, { timeout: 180000 }, async t => {
  const mobile = device === 'mobile', name = `${style}-${core}-${thickness}-${device}`;
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 };
  const capture = evidence && (style === 'orb' && core === 'butter' && thickness === 'thin' ||
    style === 'donut' && core === 'marshmallow' && thickness === 'medium');
  let context, page;
  const report = { style, core, thickness, device, viewport, dpr: 1, actualPhone: false, browser: browser.version(), complete: false,
    bundleSha256: crypto.createHash('sha256').update(fs.readFileSync('assets/orb-preview.js')).digest('hex') };
  try {
    context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
      ...(capture ? { recordVideo: { dir: path.resolve('.tmp/finished-video'), size: viewport } } : {}) });
    page = await context.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    const { getSquishyStyle } = await import('../src/squishy-styles.mjs');
    const mesh = await installStyleProbe(page, getSquishyStyle(style)); await installWaxStyleProbe(page);
    await page.goto(`${base}/tests/fixtures/finished-scene.html?style=${style}&core=${core}&thickness=${thickness}`);
    await page.evaluate(() => window.ready);
    assert.equal(await page.locator('.orb-input').isEnabled(), true);
    await restored(page);
    let d = await diagnostic(page, true); geometryOK(d);
    assert.equal(d.enabled, true); assert.equal(d.presetId, `${thickness}-wax`);
    assert.equal(d.coreColor, 'mint'); assert.equal(d.shellColor, 'rose'); assert.equal(d.debrisStage.collectionEnabled, false);
    assert.equal(await page.locator('.toy-mount').getAttribute('data-feel-id'), core === 'butter' ? 'slow-rebound' : core);
    const send = await inputFor(page, context, mobile);
    const contact = await projectedMeshContact(page, mesh, style); report.contact = contact;
    await armWaxUploadEnd(page, { minimumDepth: .0001 });
    await send('down', contact); const short = await readWaxUploadEnd(page); await send('up', contact);
    assert.ok(short.actualGPU && short.trustedDown && short.gpuCoreError <= 1e-6);
    assert.ok(short.state.cracked > 0); assert.equal(short.state.detached, 0);
    report.short = { elapsed: short.elapsed, detached: short.state.detached, gpuCoreError: short.gpuCoreError };
    await page.locator('#restore').click(); await restored(page);
    await page.evaluate(() => { window.sceneEvents.length = 0; window.frameIntervals = []; let last;
      const mount = document.querySelector('.toy-mount');
      let count = mount.dataset.renderCount;
      window.measureFrames = time => {
        if (mount.dataset.renderCount === count || time === last) return;
        count = mount.dataset.renderCount;
        if (last !== undefined) window.frameIntervals.push(time - last);
        last = time;
      };
      window.waxStyleObservers.add(window.measureFrames);
    });
    await send('down', contact);
    await page.waitForFunction(() => { const d = document.querySelector('.toy-mount').thinWaxDiagnostics({ measure: false }); return d.thinWax.dwell > 2.1 && d.thinWax.detached > 0 && d.coreState.depth > .03; }, null, { timeout: 30000 });
    // Stop frame collection before exhaustive CPU geometry inspection.
    report.frames = await page.evaluate(() => { window.waxStyleObservers.delete(window.measureFrames); return window.frameIntervals; });
    d = await diagnostic(page, true); geometryOK(d); report.loadedGeometry = d.geometry; report.loadedDepth = maximumDepth(d);
    await page.evaluate(() => {
      window.addEventListener('pointerup', () => { const d = document.querySelector('.toy-mount').thinWaxDiagnostics({ measure: false }); window.releaseSnapshot = { ...d, corePositions: [...d.corePositions] }; }, { once: true });
    });
    await send('up', contact);
    const release = await page.evaluate(() => window.releaseSnapshot); assert.ok(release); geometryOK(await diagnostic(page, true));
    await page.waitForTimeout(650);
    const recovered = await diagnostic(page, true); geometryOK(recovered);
    assert.equal(recovered.thinWax.detached, release.thinWax.detached);
    if (core === 'marshmallow') assert.deepEqual(recovered.corePositions, release.corePositions);
    else if (core === 'butter') assert.ok(maximumDepth(recovered) < maximumDepth(release));
    else assert.ok(maximumDepth(recovered) >= maximumDepth(release) * .8);
    report.releaseDepth = maximumDepth(release); report.recoveredDepth = maximumDepth(recovered);
    const moveEnd = await projectedMeshContact(page, mesh, style, [.08, .02]);
    await send('down', contact);
    for (let i = 1; i <= 5; i++) {
      await send('move', { x: contact.x + (moveEnd.x - contact.x) * i / 5, y: contact.y + (moveEnd.y - contact.y) * i / 5 });
      geometryOK(await diagnostic(page, true));
    }
    await send('up', moveEnd);
    for (let i = 0; i < 2; i++) { await send('down', contact); await page.waitForTimeout(90); await send('up', contact); }
    geometryOK(await diagnostic(page, true));
    if (evidence) await page.screenshot({ path: `${output}/${name}.png` });
    const events = await page.evaluate(() => window.sceneEvents);
    assert.ok(events.some(e => e.type === 'core-deform')); assert.ok(events.some(e => e.type === 'shell-crack')); assert.ok(events.some(e => e.type === 'shell-fracture'));
    if (core === 'marshmallow') assert.ok(!events.some(e => e.type === 'core-recover' && !e.restoring && !e.active));
    report.eventCounts = Object.fromEntries([...new Set(events.map(e => e.type))].map(type => [type, events.filter(e => e.type === type).length]));
    const contactEvents = events.filter(e => e.active && e.type === 'core-deform');
    report.localExposure = { covered: contactEvents.filter(e => e.localExposure === false).length,
      exposed: contactEvents.filter(e => e.localExposure === true).length,
      unknown: contactEvents.filter(e => e.localExposure === null).length };
    assert.ok(report.localExposure.covered > 0, 'Real press starts through wax');
    assert.ok(events.every(e => e.active || e.localExposure == null));
    await page.evaluate(() => window.sceneEvents.length = 0);
    await page.locator('#restore').click(); await restored(page); geometryOK(await diagnostic(page, true));
    const restoreEvents = await page.evaluate(() => window.sceneEvents);
    assert.ok(restoreEvents.some(e => e.type === 'shell-restore'));
    const explicit = restoreEvents.slice(restoreEvents.findIndex(e => e.type === 'shell-restore'));
    assert.ok(explicit.filter(e => e.type === 'core-recover').every(e => e.restoring), 'Explicit restoration stays identified through its final rendered frame');
    assert.deepEqual(await page.evaluate(() => window.finished.getState().recipe), await page.evaluate(() => window.recipe));
    // Keep the actual press active until reopen takes ownership. A fixed
    // sleep followed by release races both slow frames and natural rebound.
    await send('down', contact);
    await page.waitForFunction(() => {
      const d = document.querySelector('.toy-mount').thinWaxDiagnostics({ measure: false });
      return d.thinWax.active && d.thinWax.cracked > 0 && d.corePositions.some((v, i) => Math.abs(v - d.coreRestPositions[i]) > .001);
    });
    assert.ok(maximumDepth(await diagnostic(page)) > 0);
    await page.evaluate(() => window.finished.initialize(window.recipe));
    await send('up', contact);
    const reopened = await diagnostic(page); assert.equal(maximumDepth(reopened), 0); assert.equal(reopened.thinWax.detached, 0);
    const warmed = (await diagnostic(page)).resources.geometries;
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => window.finished.update(window.recipe, { signal: new AbortController().signal }));
      const fresh = await diagnostic(page); assert.equal(maximumDepth(fresh), 0); assert.equal(fresh.thinWax.detached, 0);
    }
    assert.equal((await diagnostic(page)).resources.geometries, warmed); assert.equal(await page.locator('canvas').count(), 1); assert.equal(await page.locator('.orb-input').count(), 1);
    await page.evaluate(() => { window.finished.dispose(); window.afterDisposeCount = window.sceneEvents.length; });
    await page.waitForTimeout(150); assert.equal(await page.locator('canvas').count(), 0); assert.equal(await page.locator('.orb-input').count(), 0);
    assert.equal(await page.evaluate(() => window.sceneEvents.length), await page.evaluate(() => window.afterDisposeCount));
    assert.deepEqual(errors, []); assert.ok(report.frames.length > 0);
    const sorted = report.frames.slice().sort((a, b) => a - b);
    report.performance = { samples: sorted.length, p95: sorted[Math.floor(sorted.length * .95)], max: sorted.at(-1), over100ms: sorted.filter(v => v > 100).length, over250ms: sorted.filter(v => v > 250).length };
    report.complete = true;
    t.diagnostic(JSON.stringify({ name, depth: report.loadedDepth, performance: report.performance }));
  } catch (error) { report.error = { message: error.message, stack: error.stack }; throw error; }
  finally {
    fs.writeFileSync(`${output}/${name}.json`, JSON.stringify(report, null, 2));
    const video = page?.video(); await context?.close();
    if (capture && video) { await video.saveAs(`${output}/${name}.webm`); await video.delete(); }
  }
});

test('finished adapter rejects paused recipes, aborts races, and reports load failure without bare-core fallback', { timeout: 90000 }, async () => {
  const page = await browser.newPage();
  try {
    await page.goto(`${base}/tests/fixtures/finished-scene.html`); await page.evaluate(() => window.ready);
    const result = await page.evaluate(async () => {
      const invalid = { ...window.recipe, styleId: 'paw' };
      let code; try { await window.finished.update(invalid); } catch (error) { code = error.code; }
      const aborted = new AbortController(); aborted.abort(); let abortedName;
      try { await window.finished.update(window.recipe, { signal: aborted.signal }); } catch (error) { abortedName = error.name; }
      const late = window.finished.update({ ...window.recipe, styleId: 'cloud' }).catch(e => e.name);
      await window.finished.update({ ...window.recipe, styleId: 'star' });
      return { supports: window.finished.supports(invalid), code, abortedName, late: await late, state: window.finished.getState() };
    });
    assert.equal(result.supports, false); assert.equal(result.code, 'UNSUPPORTED_RECIPE'); assert.equal(result.abortedName, 'AbortError'); assert.equal(result.late, 'AbortError'); assert.equal(result.state.recipe.styleId, 'star');
    await page.route('**/assets/models/squishy-cloud.glb', route => route.abort());
    const failure = await page.evaluate(async () => { try { await window.finished.update({ ...window.recipe, styleId: 'cloud' }); } catch { return window.finished.getState().state; } });
    assert.equal(failure, 'failed'); assert.equal(await page.locator('canvas').count(), 1);
    await page.unroute('**/assets/models/squishy-cloud.glb');
    await page.evaluate(() => window.finished.update(window.recipe));
    await page.locator('canvas').evaluate(canvas => canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.waitForFunction(() => window.finished.getState().state === 'failed');
    await page.evaluate(() => window.finished.update(window.recipe));
    assert.equal(await page.locator('canvas').count(), 1);
    const disposedPending = await page.evaluate(async () => {
      const request = window.finished.update({ ...window.recipe, styleId: 'cloud' }).catch(error => error.name);
      window.finished.dispose(); return request;
    });
    assert.equal(disposedPending, 'AbortError'); assert.equal(await page.locator('canvas').count(), 0);
  } finally { await page.close(); }
});

test('a synchronous commit draw cannot signal ready before the full restore on shape and core changes', { timeout: 60000 }, async () => {
  const page = await browser.newPage();
  try {
    // The real adapter and recipe run against a deliberately synchronous host.
    // Its first draw happens inside commit(), before the adapter calls restore().
    await page.route('**/assets/orb-preview.js*', route => route.fulfill({
      contentType: 'text/javascript', body: `
        export function createOrbPreview(mount, { onSceneEvent }) {
          const button = document.createElement('button');
          button.className = 'orb-input';
          let draw;
          return {
            async prepare(config) {
              draw = () => onSceneEvent({ type: 'scene-ready', recipeKey: config.recipeKey });
              return { commit() { mount.replaceChildren(button); draw(); }, dispose() {} };
            },
            restore() { window.finishRestore = draw; },
            dispose() { button.remove(); }
          };
        }`,
    }));
    await page.goto(`${base}/tests/fixtures/finished-scene.html`);
    for (const [i, changes] of [{}, { styleId: 'cloud' }, { styleId: 'cloud', coreMaterial: 'butter' }].entries()) {
      await page.evaluate(({ i, changes }) => {
        window.resolved = false;
        if (i) window.ready = window.finished.update({ ...window.recipe, ...changes });
        window.ready.then(() => { window.resolved = true; });
      }, { i, changes });
      await page.waitForFunction(() => typeof window.finishRestore === 'function');
      const state = () => page.evaluate(() => [window.finished.getState().state, window.resolved,
        document.querySelector('.orb-input').disabled, window.sceneEvents.length,
        window.sceneStates.filter(s => s.state === 'ready').length]);
      assert.deepEqual(await state(), ['loading', false, true, i, i]);
      await page.evaluate(async () => {
        const finish = window.finishRestore; delete window.finishRestore;
        finish(); finish(); await window.ready;
      });
      assert.deepEqual(await state(), ['ready', true, false, i + 1, i + 1]);
    }
    const aborted = await page.evaluate(async () => {
      const controller = new AbortController();
      const request = window.finished.update(window.recipe, { signal: controller.signal }).catch(e => e.name);
      while (!window.finishRestore) await new Promise(resolve => requestAnimationFrame(resolve));
      controller.abort();
      const error = await request;
      window.finishRestore();
      return [error, window.finished.getState().state, document.querySelector('.orb-input').disabled, window.sceneEvents.length];
    });
    assert.deepEqual(aborted, ['AbortError', 'idle', true, 3]);
    await page.evaluate(() => window.finished.dispose());
  } finally { await page.close(); }
});

test('initializing a damaged product locks background rotation until its real full restore completes', { timeout: 60000 }, async () => {
  const page = await browser.newPage();
  try {
    await page.goto(`${base}/tests/fixtures/finished-scene.html`); await page.evaluate(() => window.ready);
    await page.locator('.orb-input').focus(); await page.keyboard.down('Space');
    await page.waitForFunction(() => document.querySelector('.toy-mount').thinWaxDiagnostics({ measure: false }).coreState.depth > .05);
    await page.keyboard.up('Space'); assert.ok(maximumDepth(await diagnostic(page)) > .03);
    await page.evaluate(() => { window.reopening = window.finished.initialize(window.recipe); });
    await page.waitForFunction(() => document.querySelector('.orb-input').disabled);
    await page.mouse.move(2, 2); await page.mouse.down(); await page.mouse.move(70, 35, { steps: 5 }); await page.mouse.up();
    await page.evaluate(() => window.reopening);
    assert.equal(maximumDepth(await diagnostic(page)), 0); assert.equal(await page.locator('.orb-input').isEnabled(), true);
    await page.evaluate(() => window.finished.dispose());
  } finally { await page.close(); }
});

test('trusted touch distinguishes intact wax, re-pressing the exposed point and pressing intact wax nearby', { timeout: 90000 }, async () => {
  const viewport = { width: 390, height: 844 };
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const result = { browser: browser.version(), viewport, actualPhone: false, input: 'touch', complete: false,
    bundleSha256: crypto.createHash('sha256').update(fs.readFileSync('assets/orb-preview.js')).digest('hex'), steps: [] };
  try {
    const { getSquishyStyle } = await import('../src/squishy-styles.mjs');
    const mesh = await installStyleProbe(page, getSquishyStyle('orb'));
    await page.goto(`${base}/tests/fixtures/finished-scene.html?style=orb&core=clay&thickness=thin`);
    await page.evaluate(() => window.ready);
    const send = await inputFor(page, context, true);
    const center = await projectedMeshContact(page, mesh, 'orb');
    const side = await projectedMeshContact(page, mesh, 'orb', [.76, .04]);
    const press = async (point, label, hold = false) => {
      if (evidence) await page.screenshot({ path: `${output}/touch-${label}.png` });
      await page.evaluate(() => {
        window.sceneEvents.length = 0; window.lastTouch = null;
        window.addEventListener('pointerdown', e => {
          window.lastTouch = { trusted: e.isTrusted, pointerType: e.pointerType, x: e.clientX, y: e.clientY };
        }, { once: true });
      });
      await send('down', point);
      await page.waitForFunction(() => window.sceneEvents.some(e => e.type === 'core-deform' && e.active));
      if (hold) await page.waitForFunction(() => {
        const d = document.querySelector('.toy-mount').thinWaxDiagnostics({ measure: false });
        return d.thinWax.dwell > 2.1 && d.thinWax.detached > 0;
      });
      await send('up', point);
      const step = await page.evaluate(label => ({
        label, input: window.lastTouch, event: window.sceneEvents.find(e => e.type === 'core-deform' && e.active),
      }), label);
      result.steps.push(step);
      assert.ok(step.input.trusted && step.input.pointerType === 'touch');
      assert.ok(step.event.displacement > 0);
      await page.waitForFunction(() => document.querySelector('.toy-mount').thinWaxDiagnostics({ measure: false }).thinWax.living === 0);
      return step.event;
    };
    const intact = await press(center, 'intact', true);
    const exposed = await press(center, 'repress');
    const adjacent = await press(side, 'adjacent');
    assert.equal(intact.localExposure, false); assert.equal(intact.exposure, 0);
    assert.equal(exposed.localExposure, true); assert.ok(exposed.exposure > 0);
    assert.equal(adjacent.localExposure, false); assert.equal(adjacent.exposure, exposed.exposure);
    await page.locator('#restore').click(); await restored(page);
    const repaired = await press(center, 'restored');
    assert.equal(repaired.localExposure, false); assert.equal(repaired.exposure, 0);
    await page.evaluate(() => window.finished.dispose());
    result.complete = true;
  } finally {
    fs.writeFileSync(`${output}/touch-contact.json`, JSON.stringify(result, null, 2));
    await context.close();
  }
});

test('finished polish regression retains the confirmed film for all seven styles and three cores', async t => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const evidenceRows = [];
  try {
    await page.goto(`${base}/tests/fixtures/finished-scene.html?shell=polish`); await page.evaluate(() => window.ready);
    for (const styleId of styles) for (const coreMaterial of cores) await t.test(`${styleId}/${coreMaterial}`, { timeout: 180000 }, async () => {
      await page.evaluate(({ styleId, coreMaterial }) => window.finished.update({ ...window.recipe, styleId, coreMaterial, shellMaterial: 'polish', waxThickness: null }), { styleId, coreMaterial });
      const initial = await page.locator('.toy-mount').evaluate(el => el.polishDiagnostics());
      await page.evaluate(() => window.sceneEvents.length = 0);
      assert.ok(initial.enabled && initial.supported); assert.equal(initial.state.id, 'polish-shell'); assert.equal(initial.metrics.violations, 0);
      const button = page.locator('.orb-input'); await button.focus(); await page.keyboard.down('Space');
      await page.waitForFunction(() => document.querySelector('.toy-mount').polishDiagnostics().state.maxDamage > .045);
      await page.keyboard.up('Space');
      const loaded = await page.locator('.toy-mount').evaluate(el => el.polishDiagnostics());
      const events = await page.evaluate(() => window.sceneEvents);
      assert.ok(events.some(e => e.type === 'core-deform'));
      assert.ok(events.every(e => e.type !== 'shell-fracture' && e.exposure == null));
      assert.equal(loaded.metrics.violations, 0); assert.equal(loaded.state.detached, 0); assert.ok(loaded.state.damagedVertices > 0);
      await page.locator('#restore').click();
      await page.waitForFunction(() => { const d = document.querySelector('.toy-mount').polishDiagnostics(); return d.state.maxDamage === 0 && d.corePositions.every((v, i) => v === d.coreRestPositions[i]); });
      evidenceRows.push({ styleId, coreMaterial, damagedVertices: loaded.state.damagedVertices, detached: loaded.state.detached,
        violations: loaded.metrics.violations, restored: true, contactValues: [...new Set(events.filter(e => e.active).map(e => e.localExposure))] });
    });
    assert.equal(evidenceRows.length, 21);
    await page.evaluate(() => window.finished.dispose());
  } finally {
    fs.writeFileSync(`${output}/polish.json`, JSON.stringify({ browser: browser.version(), input: 'keyboard', viewport: '390x844', actualPhone: false,
      bundleSha256: crypto.createHash('sha256').update(fs.readFileSync('assets/orb-preview.js')).digest('hex'), rows: evidenceRows }, null, 2));
    await page.close();
  }
});
