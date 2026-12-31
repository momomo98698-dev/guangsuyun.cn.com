import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve(process.env.CAPTURE_DIR || 'dist-preview');
const OUT_DIR = path.resolve('screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

const VIEWPORTS = [
  { name: 'ref-778', width: 778, height: 2021, fullPage: true },
  { name: 'desktop-1280', width: 1280, height: 900, fullPage: true },
  { name: 'desktop-1440', width: 1440, height: 900, fullPage: true },
  { name: 'desktop-1920', width: 1920, height: 1080, fullPage: true },
  { name: 'tablet-768', width: 768, height: 1024, fullPage: true },
  { name: 'mobile-390', width: 390, height: 844, fullPage: true },
  { name: 'mobile-360', width: 360, height: 740, fullPage: true },
];

const { server, url } = await startServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const layoutProbe = {};

  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      document.documentElement.classList.add('freeze-motion');
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const imgs = Array.from(document.querySelectorAll('img'));
      await Promise.all(
        imgs.map(async (img) => {
          img.loading = 'eager';
          if (!img.complete) {
            await new Promise((res) => {
              img.addEventListener('load', res, { once: true });
              img.addEventListener('error', res, { once: true });
            });
          }
          try { await img.decode(); } catch {}
        })
      );
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    await page.waitForTimeout(250);

    const outPath = path.join(OUT_DIR, `capture-${vp.name}.png`);
    await page.screenshot({ path: outPath, fullPage: vp.fullPage });

    const metrics = await page.evaluate(() => {
      const box = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        docHeight: document.documentElement.scrollHeight,
        header: box('.site-header'),
        hero: box('.hero'),
        h1: box('#hero-title'),
        btnPrimary: box('.btn-primary'),
        btnSecondary: box('.btn-secondary'),
        calcCard: box('.calc-card'),
        gauge: box('.gauge-svg-wrap'),
        resultBar: box('#plan-result-bar'),
        tableWrap: box('.table-wrapper'),
        scenariosCard: box('.scenarios-card'),
        faqSection: box('#faq'),
        footer: box('.site-footer'),
      };
    });

    layoutProbe[vp.name] = metrics;
    console.log(`[visual:capture] ${vp.name}: ${vp.width}x${metrics.docHeight}, overflowX=${metrics.overflowX}`);
    await context.close();
  }

  fs.mkdirSync('reports', { recursive: true });
  fs.writeFileSync('reports/layout-probe.json', JSON.stringify(layoutProbe, null, 2));
} finally {
  await browser.close();
  server.close();
}
