import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve(process.env.E2E_DIR || 'dist-preview');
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

const results = [];
function record(id, name, expected, actual, pass) {
  results.push({ id, name, expected, actual, status: pass ? 'PASS' : 'FAIL' });
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${id} ${name} => ${actual}`);
}

const { server, url } = await startServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const externalRequests = [];
  const consoleErrors = [];
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  page.on('request', (req) => {
    const reqUrl = req.url();
    if (!reqUrl.startsWith(url) && !reqUrl.startsWith('data:') && !reqUrl.startsWith('blob:')) {
      externalRequests.push(reqUrl);
    }
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto(url, { waitUntil: 'networkidle' });

  const readState = () => page.evaluate(() => ({
    gauge: document.getElementById('gauge-value')?.textContent?.trim(),
    caption: document.getElementById('gauge-caption')?.textContent?.trim(),
    resBadge: document.getElementById('res-badge')?.textContent?.trim(),
    resName: document.getElementById('res-name')?.textContent?.trim(),
    resTraffic: document.getElementById('res-traffic')?.textContent?.trim(),
    resPrice: document.getElementById('res-price')?.textContent?.trim(),
    feedback: document.getElementById('calc-feedback')?.textContent?.trim() ?? '',
    matchedRow: document.querySelector('tr.plan-row.is-matched')?.getAttribute('data-plan-id') ?? null,
  }));

  // 01 Default 5GB x 30 days = 150 GB -> 极速A版, remaining 18GB
  let s = await readState();
  record('01', '5GB × 30天默认示例', '150GB / 极速A版', `${s.gauge}GB / ${s.resName} / row=${s.matchedRow}`, s.gauge === '150' && s.resName === '极速A版' && s.matchedRow === 'JC-001-P03');

  // 02 10GB x 30 days = 300 GB -> 量子B版
  await page.fill('#daily-gb-input', '10');
  s = await readState();
  record('02', '10GB × 30天', '300GB / 量子B版 / 剩余268GB', `${s.gauge}GB / ${s.resName} / ${s.feedback.includes('268') ? 'rem268' : 'noRem'}`, s.gauge === '300' && s.resName === '量子B版' && s.feedback.includes('268') && s.matchedRow === 'JC-001-P05');

  // Open advanced panel for directTotal & multiplier boundary tests
  await page.click('#calc-advanced > summary');

  const boundaryTests = [
    ['03', '168', '极速A版', 'JC-001-P03'],
    ['04', '168.01', '流光C版', 'JC-001-P04'],
    ['05', '268', '流光C版', 'JC-001-P04'],
    ['06', '268.01', '量子B版', 'JC-001-P05'],
    ['07', '568', '量子B版', 'JC-001-P05'],
    ['08', '568.01', '无界A版', 'JC-001-P06'],
    ['09', '938', '无界A版', 'JC-001-P06'],
    ['10', '938.01', '现有标准月付套餐额度不足', null],
  ];

  for (const [id, val, expName, expRow] of boundaryTests) {
    await page.fill('#direct-total-input', val);
    s = await readState();
    record(id, `边界值 ${val} GB`, expName, `${s.gauge}GB / ${s.resName} / row=${s.matchedRow}`, s.gauge === val && s.resName === expName && s.matchedRow === expRow);
  }

  // 11 Zero demand
  await page.fill('#direct-total-input', '0');
  s = await readState();
  record('11', '输入 0 GB 不强制推荐', '无需求 / row=null', `${s.resBadge} / ${s.resName} / row=${s.matchedRow}`, s.matchedRow === null && s.resBadge === '无需求');

  // 12 Invalid values (-5, blank, abc, 99999999)
  await page.fill('#direct-total-input', '');
  let allInvalidOk = true;
  const badSamples = ['-5', '', 'abc', '99999999'];
  for (const bad of badSamples) {
    await page.fill('#daily-gb-input', bad);
    s = await readState();
    const clean = !s.gauge?.includes('NaN') && !s.gauge?.includes('Infinity') && s.matchedRow === null && s.resBadge === '输入提示';
    if (!clean) allInvalidOk = false;
  }
  record('12', '负数/空白/非数字/极值校验', '无 NaN/Infinity 且提示错误', allInvalidOk ? '全部正确拦截' : '存在异常', allInvalidOk);

  // Reset
  await page.click('#calc-reset-btn');

  // 13 Annual 轻量B版 detail check
  await page.click('button[data-toggle-detail="detail-jc-001-p02"]');
  const p02Text = await page.locator('#detail-jc-001-p02').textContent();
  record('13', '年付99元折算8.25元与首付说明', '含 99 / 8.25 / 不支持单月支付', p02Text?.includes('8.25') && p02Text?.includes('99') && p02Text?.includes('不支持单月支付') ? '字段完整' : '缺失', Boolean(p02Text?.includes('8.25') && p02Text?.includes('99') && p02Text?.includes('不支持单月支付')));

  // 14 One-time 147元 / 共247GB check
  await page.click('button[data-toggle-detail="detail-jc-001-p01"]');
  const p01Text = await page.locator('#detail-jc-001-p01').textContent();
  const fullTableText = await page.locator('#plans').textContent();
  record('14', '一次性147元总量247GB', '不含247 GB/月', !/247\s*GB\s*\/\s*月/.test(fullTableText ?? '') && Boolean(p01Text?.includes('247 GB')), !/247\s*GB\s*\/\s*月/.test(fullTableText ?? '') && Boolean(p01Text?.includes('247 GB')));

  // 15 Actual transfer 10GB x 2 = 20GB vs already_billed 20GB stays 20GB
  await page.fill('#days-input', '1');
  await page.fill('#multiplier-input', '2');
  await page.fill('#daily-gb-input', '10');
  await page.selectOption('#input-basis-select', 'actual_transfer');
  const sActual = await readState();
  await page.fill('#daily-gb-input', '20');
  await page.selectOption('#input-basis-select', 'already_billed');
  const sBilled = await readState();
  record('15', '倍率与已计费口径防重复乘倍率', 'actual=20GB, billed=20GB', `actual=${sActual.gauge}, billed=${sBilled.gauge}`, sActual.gauge === '20' && sBilled.gauge === '20');

  // 16 Exact 7 plans rendered
  const rowCount = await page.locator('tr.plan-row').count();
  const expectedNames = ['轻量B版', '极速A版', '流光C版', '量子B版', '无界A版', '一次性套餐', '定制套餐'];
  const actualNames = await page.locator('tr.plan-row .plan-name-btn span:first-child').allTextContents();
  record('16', '7款产品名称与顺序', expectedNames.join('/'), actualNames.join('/'), rowCount === 7 && expectedNames.every((n, i) => actualNames[i]?.trim() === n));

  // 17 Custom plan excluded even at exact 500GB
  await page.click('#calc-reset-btn');
  await page.fill('#direct-total-input', '500');
  s = await readState();
  record('17', '500GB不自动匹配定制套餐', '量子B版 (JC-001-P05)', `${s.resName} (${s.matchedRow})`, s.matchedRow === 'JC-001-P05');

  // 18 Anchor navigation
  const anchorIds = ['calculator', 'plans', 'faq', 'contact'];
  let anchorsOk = true;
  for (const id of anchorIds) {
    const exists = await page.locator(`#${id}`).count();
    if (exists !== 1) anchorsOk = false;
  }
  record('18', '页面锚点可定位', '4个主锚点均存在', anchorsOk ? '全部存在' : '缺失', anchorsOk);

  // 19 FAQ keyboard open/close
  const faqSummary = page.locator('#faq-calc > summary');
  await faqSummary.focus();
  await page.keyboard.press('Enter');
  const opened = await page.locator('#faq-calc').getAttribute('open');
  await page.keyboard.press('Space');
  const closed = await page.locator('#faq-calc').getAttribute('open');
  record('19', 'FAQ键盘展开/关闭', 'open!=null then null', `opened=${opened !== null}, closed=${closed === null}`, opened !== null && closed === null);

  // 20 Contact @XXFF555333 & copy feedback
  const contactText = await page.locator('#contact').textContent();
  await page.click('#copy-contact-btn');
  await page.waitForFunction(() => (document.getElementById('copy-status')?.textContent ?? '').includes('@XXFF555333'));
  const copyFeedback = await page.locator('#copy-status').textContent();
  record('20', '站长联系 @XXFF555333 与复制反馈', '含 @XXFF555333 与反馈文字', `${contactText?.includes('@XXFF555333')} / ${copyFeedback}`, Boolean(contactText?.includes('@XXFF555333')) && Boolean(copyFeedback && copyFeedback.includes('@XXFF555333')));

  // 21 Domain check
  const domainOk = (await page.locator('body').textContent())?.includes('guangsuyun.cn.com');
  record('21', '规范域名 guangsuyun.cn.com', '页面展示且正确', String(Boolean(domainOk)), Boolean(domainOk));

  // 22 No-JS static readability
  const noJsCtx = await browser.newContext({ javaScriptEnabled: false });
  const noJsPage = await noJsCtx.newPage();
  await noJsPage.goto(url, { waitUntil: 'load' });
  const noJsText = await noJsPage.locator('body').textContent();
  await noJsCtx.close();
  record('22', '禁用JS可读静态套餐/公式/FAQ', '含 极速A版 / ¥25/月 / 预计计费流量', noJsText?.includes('极速A版') && noJsText?.includes('¥25/月') && noJsText?.includes('预计计费流量') ? '静态完整' : '缺失', Boolean(noJsText?.includes('极速A版') && noJsText?.includes('¥25/月') && noJsText?.includes('预计计费流量')));

  // 23 Reduced motion check
  const rmCtx = await browser.newContext({ reducedMotion: 'reduce' });
  const rmPage = await rmCtx.newPage();
  await rmPage.goto(url, { waitUntil: 'networkidle' });
  await rmPage.fill('#daily-gb-input', '10');
  const rmGauge = await rmPage.locator('#gauge-value').textContent();
  await rmCtx.close();
  record('23', '减少动态效果下核心功能正常', '300GB', String(rmGauge?.trim()), rmGauge?.trim() === '300');

  // 24 No login/register/pay/order forms
  const formCheck = await page.evaluate(() => {
    const html = document.documentElement.innerHTML;
    const hasPass = Boolean(document.querySelector('input[type="password"]'));
    const hasCheckout = /立即购买|立即支付|加入购物车|登录账号|注册账号/.test(document.body.innerText);
    return { hasPass, hasCheckout, hasFormAction: Boolean(document.querySelector('form[action]')) };
  });
  record('24', '无登录/注册/支付/订单接口', '全部 false', JSON.stringify(formCheck), !formCheck.hasPass && !formCheck.hasCheckout && !formCheck.hasFormAction);

  // 25 Zero unauthorized external requests
  record('25', '无未授权外部网络数据传输', '0 条外部请求', `${externalRequests.length} 条 (${consoleErrors.length} console errors)`, externalRequests.length === 0 && consoleErrors.length === 0);

  await context.close();
} finally {
  await browser.close();
  server.close();
}

const passed = results.filter((r) => r.status === 'PASS').length;
const failed = results.filter((r) => r.status === 'FAIL').length;

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/e2e-results.json', JSON.stringify({ total: results.length, passed, failed, results }, null, 2));
console.log(`[test:e2e] Summary: ${passed}/${results.length} PASS, ${failed} FAIL`);
if (failed > 0) process.exit(1);
