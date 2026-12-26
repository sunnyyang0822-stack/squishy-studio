const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');
const root = process.cwd(), out = name => `${root}/artifacts/issue-37/review/${name}`;
const port = 45317, base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: String(port) }, windowsHide: true });
let browser;
(async () => {
  await new Promise((resolve, reject) => { server.stdout.once('data', resolve); server.once('exit', code => reject(Error(`server exited ${code}`))); });
  browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', args: ['--force_high_performance_gpu', '--ignore-gpu-blocklist'] });
  const report = { browser: browser.version(), renderer: null, errors: [], pages: [] };
  for (const [name, width, height, dpr] of [['desktop', 1440, 900, 1], ['phone', 390, 844, 3], ['small', 360, 800, 2]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: name !== 'desktop', hasTouch: name !== 'desktop' });
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) report.errors.push(`${response.status()} ${response.url()}`); });
    await page.route('**/.local/reference/pvc-bag-hall.jpg', route => route.fulfill({ path: `${root}/artifacts/issue-37/review/reference.jpg` }));
    await page.goto(`${base}/artifacts/issue-37/review/`);
    await page.waitForSelector('body[data-ready="true"]', { timeout: 90000 });
    const stats = await page.locator('#stats').textContent();
    report.renderer = await page.evaluate(() => { const canvas = document.querySelector('canvas'); const gl = canvas?.getContext('webgl2'); const ext = gl?.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER); });
    await page.screenshot({ path: out(`${name}-revision.png`), fullPage: true });
    report.pages.push({ name, width, height, dpr, stats });
    await page.close();
  }
  fs.writeFileSync(out('report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => { await browser?.close(); server.kill(); });
