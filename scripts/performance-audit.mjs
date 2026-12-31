import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve(process.env.PERF_DIR || 'dist-production');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
      if (!fs.existsSync(filePath)) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

const { server, url } = await startServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();

  let totalBytes = 0;
  const resources = [];
  page.on('response', async (res) => {
    try {
      const body = await res.body();
      totalBytes += body.length;
      resources.push({
        type: res.request().resourceType(),
        name: path.basename(res.url().split('?')[0] || 'index.html'),
        bytes: body.length,
      });
    } catch {
      // ignore aborted/data URLs
    }
  });

  await page.addInitScript(() => {
    window.__perfMetrics = { lcp: 0, cls: 0 };
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__perfMetrics.lcp = entry.startTime;
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__perfMetrics.cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {
      // ignore unsupported observers
    }
  });

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);

  const metrics = await page.evaluate(() => ({
    ...window.__perfMetrics,
    domContentLoadedMs: Math.round(performance.timing?.domContentLoadedEventEnd - performance.timing?.navigationStart || 0),
    loadMs: Math.round(performance.timing?.loadEventEnd - performance.timing?.navigationStart || 0),
  }));

  const report = {
    environment: 'local-headless-chrome-lab',
    distDir: path.basename(DIST_DIR),
    lcpMs: Math.round(metrics.lcp),
    lcpTargetMs: 2500,
    lcpStatus: metrics.lcp <= 2500 ? 'PASS' : 'FAIL',
    cls: Number(metrics.cls.toFixed(4)),
    clsTarget: 0.1,
    clsStatus: metrics.cls <= 0.1 ? 'PASS' : 'FAIL',
    fieldInpStatus: 'NOT_RUN',
    fieldInpNote: 'No real-user CrUX/field telemetry yet (local pre-launch delivery).',
    totalTransferKB: Number((totalBytes / 1024).toFixed(1)),
    requestCount: resources.length,
    resources,
  };

  fs.mkdirSync('reports', { recursive: true });
  fs.writeFileSync('reports/performance-audit.json', JSON.stringify(report, null, 2));
  console.log(`[performance:audit] LCP=${report.lcpMs}ms (${report.lcpStatus}), CLS=${report.cls} (${report.clsStatus}), transfer=${report.totalTransferKB}KB, requests=${report.requestCount}`);
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}
