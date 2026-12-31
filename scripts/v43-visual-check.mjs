import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve('dist-production');
const OUT_DIR = path.resolve('screenshots/v43');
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
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

const SAMPLES = [
  { name: 'home', route: '/' },
  { name: 'pillar', route: '/guide/traffic-selection-pillar/' },
  { name: 'hub-plans', route: '/plans/' },
  { name: 'hub-faq', route: '/faq/' },
  { name: 'entity-light-b', route: '/plans/light-b/' },
  { name: 'filter-light', route: '/recommend/light-users/' },
  { name: 'guide-multiplier', route: '/guides/traffic-multiplier-math/' },
];

const { server, baseUrl } = await startServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = [];
let failed = false;

try {
  for (const s of SAMPLES) {
    for (const vp of [{ tag: 'desktop-1280', width: 1280, height: 860 }, { tag: 'mobile-390', width: 390, height: 844 }]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

      await page.goto(`${baseUrl}${s.route}`, { waitUntil: 'networkidle' });
      const check = await page.evaluate(async () => {
        document.documentElement.classList.add('freeze-motion');
        const imgs = Array.from(document.querySelectorAll('img'));
        await Promise.all(imgs.map((img) => {
          img.loading = 'eager';
          return img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; });
        }));
        const brokenImgs = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
        return {
          overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          imgCount: imgs.length,
          brokenImgs,
          hasSidebar: Boolean(document.querySelector('.toc-sidebar')),
        };
      });

      const outFile = path.join(OUT_DIR, `${s.name}-${vp.tag}.png`);
      await page.screenshot({ path: outFile, fullPage: false });
      const ok = !check.overflowX && check.brokenImgs.length === 0 && errors.length === 0;
      if (!ok) failed = true;
      report.push({ sample: s.name, route: s.route, viewport: vp.tag, ...check, consoleErrors: errors.length, status: ok ? 'PASS' : 'FAIL' });
      console.log(`[${ok ? 'PASS' : 'FAIL'}] ${s.route} @ ${vp.tag} overflowX=${check.overflowX} imgs=${check.imgCount} broken=${check.brokenImgs.length} errs=${errors.length}`);
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/v43-visual-check.json', JSON.stringify(report, null, 2));
if (failed) process.exit(1);
