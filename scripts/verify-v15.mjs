import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve('dist-production');
const headersTxt = fs.readFileSync('public/_headers', 'utf8');
const cspLine = (headersTxt.match(/Content-Security-Policy:\s*(.+)/) || [])[1]?.trim() || '';
if (!cspLine) {
  console.error('[verify-v15] Missing Content-Security-Policy in public/_headers');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

const server = http.createServer((req, res) => {
  let rel = decodeURIComponent((req.url || '/').split('?')[0]);
  if (rel.endsWith('/')) rel += 'index.html';
  const filePath = path.join(DIST_DIR, rel);
  if (!fs.existsSync(filePath)) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
    'Content-Security-Policy': cspLine,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });

const results = [];
let failed = 0;

function record(name, pass, detail) {
  results.push({ name, pass, detail });
  if (!pass) failed++;
}

try {
  // 1) Home URL preset loading + 12-month compare + CSP zero violations
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const cspErrors = [];
  p.on('console', (m) => { if (m.type() === 'error') cspErrors.push(m.text()); });
  p.on('pageerror', (e) => cspErrors.push(e.message));

  await p.goto(`${baseUrl}/?daily=2&days=30&pref=annual_ok&months=4#calculator`, { waitUntil: 'networkidle' });
  const dailyVal = await p.inputValue('#daily-gb-input');
  const advOpen = await p.evaluate(() => document.getElementById('calc-advanced')?.hasAttribute('open'));
  const cmpText = (await p.textContent('#annual-compare-grid')) || '';
  const hasAnnualAndOneTime = cmpText.includes('¥99/年') && cmpText.includes('¥100') && cmpText.includes('¥147');
  record('URL preset + 12-month compare', dailyVal === '2' && advOpen && hasAnnualAndOneTime, { dailyVal, advOpen, cmpText: cmpText.slice(0, 120) });
  await p.screenshot({ path: 'screenshots/seo-expansion/calc-advanced-1280.png' });

  // 2) Share URL copy button
  await p.click('#copy-share-url-btn');
  await p.waitForFunction(() => (document.getElementById('share-url-status')?.textContent || '').length > 0);
  const shareStatus = (await p.textContent('#share-url-status')) || '';
  record('Calculator share URL button feedback', shareStatus.includes('daily=2'), shareStatus);
  record('Home under strict CSP: 0 console/page errors', cspErrors.length === 0, cspErrors);
  await ctx.close();

  // 3) Search page + Pagefind WASM under strict CSP
  const sCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const sp = await sCtx.newPage();
  const sErrors = [];
  sp.on('console', (m) => { if (m.type() === 'error') sErrors.push(m.text()); });
  sp.on('pageerror', (e) => sErrors.push(e.message));
  await sp.goto(`${baseUrl}/search/`, { waitUntil: 'networkidle' });
  await sp.fill('#site-search-input', '轻量B版');
  await sp.click('.search-submit');
  await sp.waitForFunction(() => {
    const t = document.getElementById('site-search-status')?.textContent || '';
    return !t.includes('正在检索') && !t.includes('请输入关键词后点击');
  });
  const hits = await sp.locator('#site-search-results .search-result-card').count();
  record('Pagefind WASM search under strict CSP', hits > 0 && sErrors.length === 0, { hits, sErrors });
  await sCtx.close();

  // 4) 6-item checklist copy template on /contact/
  const cCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const cp = await cCtx.newPage();
  const cErrors = [];
  cp.on('console', (m) => { if (m.type() === 'error') cErrors.push(m.text()); });
  await cp.goto(`${baseUrl}/contact/`, { waitUntil: 'networkidle' });
  await cp.click('.checklist-copy-btn');
  await cp.waitForTimeout(200);
  const copyMsg = (await cp.textContent('[data-copy-status-for="contact-inquiry-tpl"]')) || '';
  record('6-item checklist copy template feedback', (copyMsg.includes('已复制') || copyMsg.includes('已为你选中')) && cErrors.length === 0, copyMsg);
  await cCtx.close();
} finally {
  await browser.close();
  server.close();
}

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/verify-v15.json', JSON.stringify({ cspLine, failed, results }, null, 2));
console.log(JSON.stringify({ failed, results }, null, 2));
if (failed > 0) process.exit(1);
console.log('[verify-v15] PASS — CSP, URL presets, 12-month compare, Pagefind WASM & checklist copy all verified!');
