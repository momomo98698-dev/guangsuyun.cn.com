import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const mimeMap = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath.endsWith('/')) relPath += 'index.html';
      let filePath = path.join(rootDir, relPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': mimeMap[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

const prodServer = await startStaticServer(path.resolve('dist-production'));
const noPromoServer = await startStaticServer(path.resolve('dist-no-promo'));
const browser = await chromium.launch({ channel: 'chrome', headless: true });

fs.mkdirSync('screenshots/seo-expansion', { recursive: true });
const report = { searchTests: [], parityTests: [], viewportTests: [], failed: 0 };

try {
  // 1) Pagefind Search E2E on dist-production
  const sCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const sPage = await sCtx.newPage();
  const sErrors = [];
  sPage.on('console', (m) => { if (m.type() === 'error') sErrors.push(m.text()); });
  sPage.on('pageerror', (e) => sErrors.push(e.message));
  await sPage.goto(`${prodServer.baseUrl}/search/`, { waitUntil: 'networkidle' });

  const searchCases = [
    { label: 'core term 光速云', query: '光速云', expectResults: true },
    { label: 'entity alias 147', query: '147', expectResults: true },
    { label: 'long-tail 30天刷新', query: '30天刷新', expectResults: true },
    { label: 'empty input', query: '   ', expectResults: false, expectStatusIncludes: '空输入' },
    { label: 'unknown term', query: 'qqzzwwxx9988', expectResults: false, expectStatusIncludes: '未找到' },
    { label: 'special chars XSS probe', query: '<script>alert(1)</script>', expectResults: false },
  ];

  for (const tc of searchCases) {
    await sPage.fill('#site-search-input', tc.query);
    await sPage.click('.search-submit');
    await sPage.waitForFunction(
      () => {
        const txt = document.getElementById('site-search-status')?.textContent || '';
        return !txt.includes('正在检索') && !txt.includes('请输入关键词后点击');
      },
      { timeout: 10000 }
    );
    const statusText = (await sPage.textContent('#site-search-status')) || '';
    const count = await sPage.locator('#site-search-results .search-result-card').count();
    const xssTriggered = await sPage.evaluate(() => Boolean(window.__xssCheck));
    const ok =
      !xssTriggered &&
      (tc.expectResults ? count > 0 : count === 0) &&
      (!tc.expectStatusIncludes || statusText.includes(tc.expectStatusIncludes));
    report.searchTests.push({ label: tc.label, query: tc.query, count, statusText: statusText.trim().slice(0, 80), pass: ok });
    if (!ok) report.failed++;
    if (tc.query === '光速云') {
      await sPage.screenshot({ path: 'screenshots/seo-expansion/search-1280.png', fullPage: true });
    }
  }
  if (sErrors.length > 0) {
    report.searchConsoleErrors = sErrors;
    report.failed++;
  }
  await sCtx.close();

  // 2) No-promo parity test: calculator outputs match production & 0 promo links in no-promo
  async function readCalcState(url) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'networkidle' });
    const defaultResult = (await p.textContent('#plan-result-bar'))?.replace(/\s+/g, ' ').trim();
    const promoLinks = await p.locator('a[href*="sahude.gsyvipaff.com"]').count();
    await p.fill('#daily-gb-input', '10');
    await p.dispatchEvent('#daily-gb-input', 'input');
    const changedResult = (await p.textContent('#plan-result-bar'))?.replace(/\s+/g, ' ').trim();
    await ctx.close();
    return { defaultResult, changedResult, promoLinks };
  }

  const prodCalc = await readCalcState(`${prodServer.baseUrl}/`);
  const npCalc = await readCalcState(`${noPromoServer.baseUrl}/`);
  const parityOk =
    prodCalc.defaultResult === npCalc.defaultResult &&
    prodCalc.changedResult === npCalc.changedResult &&
    prodCalc.promoLinks >= 1 &&
    npCalc.promoLinks === 0;
  report.parityTests.push({ prodCalc, npCalc, pass: parityOk });
  if (!parityOk) report.failed++;

  // Also test no-promo search returns 0 promo link/domain/code hits and 0 exact "官网注册入口" excerpts
  const npSCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const npSPage = await npSCtx.newPage();
  await npSPage.goto(`${noPromoServer.baseUrl}/search/`, { waitUntil: 'networkidle' });
  const npForbiddenQueries = ['sahude.gsyvipaff.com', 'keqgvT5Y', '官网注册入口'];
  const npHits = {};
  for (const q of npForbiddenQueries) {
    await npSPage.fill('#site-search-input', q);
    await npSPage.click('.search-submit');
    await npSPage.waitForFunction(
      () => {
        const txt = document.getElementById('site-search-status')?.textContent || '';
        return !txt.includes('正在检索') && !txt.includes('请输入关键词后点击');
      },
      { timeout: 10000 }
    );
    const exactMatchCards = await npSPage.evaluate((needle) => {
      const cards = Array.from(document.querySelectorAll('#site-search-results .search-result-card'));
      return cards.filter((c) => (c.textContent || '').includes(needle)).length;
    }, q);
    npHits[q] = exactMatchCards;
  }
  const npSearchOk = Object.values(npHits).every((c) => c === 0);
  report.parityTests.push({ label: 'no-promo Pagefind search 0 exact promo hits', hits: npHits, pass: npSearchOk });
  if (!npSearchOk) report.failed++;
  await npSCtx.close();

  // 3) 6-viewport responsive & image decoding check on key pages
  const viewports = [
    { width: 360, height: 780 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 900 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
  ];
  const pagesToCheck = [
    { route: '/', slug: 'home' },
    { route: '/search/', slug: 'search' },
    { route: '/sitemap/', slug: 'sitemap' },
    { route: '/guide/traffic-selection-pillar/', slug: 'pillar' },
    { route: '/guides/usage-estimation-examples/', slug: 'guide-usage' },
    { route: '/guides/annual-vs-monthly-vs-onetime-matrix/', slug: 'guide-matrix' },
  ];

  for (const pg of pagesToCheck) {
    for (const vp of viewports) {
      const ctx = await browser.newContext({ viewport: vp });
      const p = await ctx.newPage();
      const consoleErrors = [];
      const pageErrors = [];
      p.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
      p.on('pageerror', (e) => pageErrors.push(e.message));

      await p.goto(`${prodServer.baseUrl}${pg.route}`, { waitUntil: 'networkidle' });
      const metrics = await p.evaluate(async () => {
        const imgs = Array.from(document.querySelectorAll('img'));
        for (const img of imgs) {
          img.loading = 'eager';
          if (!img.complete) {
            await new Promise((r) => { img.onload = r; img.onerror = r; });
          }
        }
        const brokenImages = imgs.filter((i) => !i.complete || i.naturalWidth === 0).length;
        const overflowX = document.documentElement.scrollWidth > window.innerWidth + 1;
        return { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, overflowX, totalImages: imgs.length, brokenImages };
      });

      const ok = !metrics.overflowX && metrics.brokenImages === 0 && consoleErrors.length === 0 && pageErrors.length === 0;
      report.viewportTests.push({ route: pg.route, vp: `${vp.width}x${vp.height}`, ...metrics, consoleErrors: consoleErrors.length, pageErrors: pageErrors.length, pass: ok });
      if (!ok) report.failed++;

      if ((pg.slug === 'sitemap' || pg.slug === 'search' || pg.slug === 'guide-usage' || pg.slug === 'guide-matrix') && (vp.width === 1280 || vp.width === 390)) {
        await p.screenshot({ path: `screenshots/seo-expansion/${pg.slug}-${vp.width}.png`, fullPage: true });
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  prodServer.server.close();
  noPromoServer.server.close();
}

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/seo-expansion-e2e.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  searchPassed: report.searchTests.filter((t) => t.pass).length + '/' + report.searchTests.length,
  parityPassed: report.parityTests.filter((t) => t.pass).length + '/' + report.parityTests.length,
  viewportPassed: report.viewportTests.filter((t) => t.pass).length + '/' + report.viewportTests.length,
  failed: report.failed,
}, null, 2));

if (report.failed > 0) {
  console.error('[seo-expansion-e2e] FAIL — inspect reports/seo-expansion-e2e.json');
  process.exit(1);
}
console.log('[seo-expansion-e2e] PASS — all search, parity, and 6-viewport checks passed!');
