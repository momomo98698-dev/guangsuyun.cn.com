import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve(process.env.PERF_DIR || 'dist-production');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let rel = decodeURIComponent((req.url || '/').split('?')[0]);
      if (rel.endsWith('/')) rel += 'index.html';
      const filePath = path.join(DIST_DIR, rel);
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

const ROUTES = [
  '/',
  '/guide/traffic-selection-pillar/',
  '/plans/',
  '/guides/usage-estimation-examples/',
  '/sitemap/',
  '/search/',
];

const { server, baseUrl } = await startServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
let failed = 0;

try {
  for (const route of ROUTES) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => pageErrors.push(e.message));

    let totalBytes = 0;
    let requests = 0;
    const bodyPromises = [];
    page.on('response', (res) => {
      requests++;
      bodyPromises.push(
        res
          .body()
          .then((b) => { totalBytes += b.length; })
          .catch(() => {})
      );
    });

    await page.addInitScript(() => {
      window.__cwv = { lcp: 0, cls: 0, longTaskMs: 0 };
      try {
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__cwv.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cwv.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__cwv.longTaskMs += e.duration; }).observe({ type: 'longtask', buffered: true });
      } catch {}
    });

    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await Promise.all(bodyPromises);

    const audit = await page.evaluate(() => {
      const htmlLang = document.documentElement.getAttribute('lang') || '';
      const hasMain = Boolean(document.querySelector('main'));
      const h1Count = document.querySelectorAll('h1').length;
      const headings = [...document.querySelectorAll('h1, h2, h3, h4')].map((h) => Number(h.tagName.slice(1)));
      let headingSkips = 0;
      for (let i = 1; i < headings.length; i++) {
        if (headings[i] > headings[i - 1] + 1) headingSkips++;
      }

      const imgsMissingAlt = [...document.querySelectorAll('img')].filter(
        (img) => img.getAttribute('alt') === null || (img.getAttribute('alt') === '' && img.getAttribute('aria-hidden') !== 'true' && !img.closest('[aria-hidden="true"]'))
      ).length;

      const unnamedButtons = [...document.querySelectorAll('button')].filter((b) => {
        const txt = (b.textContent || '').trim();
        return !txt && !b.getAttribute('aria-label') && !b.getAttribute('title');
      }).length;

      const unlabeledInputs = [...document.querySelectorAll('input:not([type="hidden"]), select, textarea')].filter((el) => {
        const id = el.getAttribute('id');
        const hasFor = id && document.querySelector(`label[for="${CSS.escape(id)}"]`);
        return !hasFor && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby');
      }).length;

      const ids = [...document.querySelectorAll('[id]')].map((e) => e.getAttribute('id'));
      const dupIds = ids.length - new Set(ids).size;

      const unsafeBlankLinks = [...document.querySelectorAll('a[target="_blank"]')].filter(
        (a) => !(a.getAttribute('rel') || '').includes('noopener')
      ).length;

      const skipLink = Boolean(document.querySelector('a.skip-link[href="#main-content"]'));

      return {
        cwv: window.__cwv,
        htmlLang,
        hasMain,
        h1Count,
        headingSkips,
        imgsMissingAlt,
        unnamedButtons,
        unlabeledInputs,
        dupIds,
        unsafeBlankLinks,
        skipLink,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      };
    });

    const a11yPass =
      audit.htmlLang === 'zh-CN' &&
      audit.hasMain &&
      audit.h1Count === 1 &&
      audit.headingSkips === 0 &&
      audit.imgsMissingAlt === 0 &&
      audit.unnamedButtons === 0 &&
      audit.unlabeledInputs === 0 &&
      audit.dupIds === 0 &&
      audit.unsafeBlankLinks === 0 &&
      audit.skipLink &&
      !audit.overflowX &&
      consoleErrors.length === 0 &&
      pageErrors.length === 0;

    const lcpMs = Math.round(audit.cwv.lcp);
    const cls = Number(audit.cwv.cls.toFixed(4));
    const cwvPass = lcpMs <= 2500 && cls <= 0.1;
    const pass = a11yPass && cwvPass;
    if (!pass) failed++;

    results.push({
      route,
      lcpMs,
      cls,
      longTaskMs: Math.round(audit.cwv.longTaskMs),
      transferKB: Number((totalBytes / 1024).toFixed(1)),
      requests,
      a11y: {
        htmlLang: audit.htmlLang,
        hasMain: audit.hasMain,
        h1Count: audit.h1Count,
        headingSkips: audit.headingSkips,
        imgsMissingAlt: audit.imgsMissingAlt,
        unnamedButtons: audit.unnamedButtons,
        unlabeledInputs: audit.unlabeledInputs,
        dupIds: audit.dupIds,
        unsafeBlankLinks: audit.unsafeBlankLinks,
        skipLink: audit.skipLink,
      },
      consoleErrors: consoleErrors.length,
      pageErrors: pageErrors.length,
      overflowX: audit.overflowX,
      pass,
    });

    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

const report = {
  generatedOn: '2026-12-30',
  environment: 'local-headless-chrome-lab',
  fieldInpStatus: 'NOT_RUN',
  pagesChecked: results.length,
  failed,
  results,
};

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/cwv-a11y-audit.json', JSON.stringify(report, null, 2));
console.table(results.map((r) => ({ route: r.route, lcpMs: r.lcpMs, cls: r.cls, longTaskMs: r.longTaskMs, KB: r.transferKB, req: r.requests, hSkip: r.a11y.headingSkips, dupId: r.a11y.dupIds, noAlt: r.a11y.imgsMissingAlt, noLabel: r.a11y.unlabeledInputs, pass: r.pass })));
console.log(`[cwv-a11y:audit] ${failed === 0 ? 'PASS' : 'FAIL'} (${results.length - failed}/${results.length} routes passed, field INP=NOT_RUN)`);
if (failed > 0) process.exit(1);
