// Export the existing renderer without the page's halo or theme background.
const { chromium } = require('playwright');
const fs = require('node:fs');
(async () => {
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_BROWSER_PATH || (fs.existsSync(edge) ? edge : undefined) });
  try {
    for (const theme of ['day', 'night']) {
      const page = await browser.newPage({viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5});
      await page.addInitScript(t => localStorage.setItem('squishy-studio-theme',t), theme);
      await page.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:4297/');
      await page.waitForSelector('.brand-stage.is-3d-ready');
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.brand-canvas')).opacity === '1');
      await page.addStyleTag({content: `
        html,body,main,.scene { background: transparent !important; transition:none !important }
        body * { visibility:hidden !important } .brand-canvas { visibility:visible !important }
      `});
      await page.locator('.brand-canvas').screenshot({omitBackground:true,path:'assets/brand-'+theme+'.png'});
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
