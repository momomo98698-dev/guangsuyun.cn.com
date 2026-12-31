import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const targetDir = process.env.AUDIT_DIR || 'dist-production';
const noPromoMode = process.env.NO_PROMO === 'true' || targetDir.includes('no-promo');
if (!fs.existsSync(targetDir)) {
  console.error(`[privacy:audit] Missing ${targetDir}`);
  process.exit(1);
}

const forbiddenPatterns = [
  { label: 'local user absolute path', re: /\/Users\/[A-Za-z0-9._-]+/ },
  { label: 'other brand ID JC-002..JC-079', re: /\bJC-0(?:0[2-9]|[1-7]\d)\b/ },
  { label: 'sibling site guangsucloud.com.cn', re: /guangsucloud\.com\.cn/i },
  { label: 'private DB filename leak', re: /通用机场品牌数据库|机场信息汇总_79家/ },
  { label: 'private keyword report leak', re: /KEYWORD-MASTER|STRATEGIC-TERM-COVERAGE|KEYWORD-BENCHMARK-50K|private\/reports/i },
  { label: 'aff/promo query param', re: /[?&](?:aff|invite_code|ref|promo)=/i },
  { label: 'source map reference', re: /sourceMappingURL=/ },
  { label: 'unauthorized login/register/checkout API', re: /\/api\/(?:login|register|checkout|pay|order|subscribe)/i },
  { label: 'external analytics/telemetry beacon', re: /google-analytics\.com|googletagmanager\.com|clarity\.ms|hm\.baidu\.com|sentry\.io/i },
  { label: 'fake payment endpoint', re: /stripe\.com|paypal\.com|alipay\.com|wx\.tenpay/i },
  { label: 'API key placeholder leak', re: /(?:sk-[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16})/ },
];

if (noPromoMode) {
  forbiddenPatterns.push(
    { label: 'no-promo leak: sahude.gsyvipaff.com', re: /sahude\.gsyvipaff\.com/i },
    { label: 'no-promo leak: keqgvT5Y promo code', re: /keqgvT5Y/i },
    { label: 'no-promo leak: 官网注册入口 label', re: /官网注册入口/ }
  );
}

const textExts = new Set(['.html', '.js', '.mjs', '.css', '.json', '.xml', '.txt', '.svg']);
const findings = [];
let filesScanned = 0;

function scanText(relPath, content) {
  for (const pat of forbiddenPatterns) {
    if (pat.re.test(content)) {
      findings.push({ file: relPath, label: pat.label });
    }
  }
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    if (entry.name.endsWith('.map')) {
      findings.push({ file: full, label: 'source map file present' });
      continue;
    }
    const ext = path.extname(entry.name).toLowerCase();
    const rel = path.relative(process.cwd(), full);

    if (textExts.has(ext)) {
      filesScanned++;
      const content = fs.readFileSync(full, 'utf8');
      scanText(rel, content);
    } else if (full.includes(`${path.sep}pagefind${path.sep}`) && (ext === '.pf_fragment' || ext === '.pf_index' || ext === '.pf_meta')) {
      // Pagefind artifacts are gzipped after a "pagefind_dcd" magic prefix in some builds; inspect safely.
      filesScanned++;
      const buf = fs.readFileSync(full);
      try {
        const idx = buf.indexOf(Buffer.from([0x1f, 0x8b]));
        const inflated = idx >= 0 ? zlib.gunzipSync(buf.subarray(idx)) : buf;
        scanText(rel, inflated.toString('utf8'));
      } catch {
        scanText(rel, buf.toString('utf8'));
      }
    }
  }
}

walk(targetDir);

// Also verify no machine-local absolute paths exist in src/, scripts/, or tests/
for (const srcDir of ['src', 'scripts', 'tests']) {
  if (!fs.existsSync(srcDir)) continue;
  const checkSrc = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) {
        checkSrc(full);
        continue;
      }
      const ext = path.extname(entry.name).toLowerCase();
      if (!['.astro', '.ts', '.js', '.mjs', '.css', '.json'].includes(ext)) continue;
      if (full.endsWith('privacy-audit.mjs')) continue;
      const content = fs.readFileSync(full, 'utf8');
      if (/\/Users\/[A-Za-z0-9._-]+/.test(content)) {
        findings.push({ file: full, label: 'machine-local path in repo source' });
      }
    }
  };
  checkSrc(srcDir);
}

// Verify private/ or design/reference/ not leaked into built output
for (const forbiddenDir of ['private', 'design']) {
  if (fs.existsSync(path.join(targetDir, forbiddenDir))) {
    findings.push({ file: `${targetDir}/${forbiddenDir}`, label: 'private/design directory leaked into build' });
  }
}

fs.mkdirSync('reports', { recursive: true });
const reportName = noPromoMode ? 'reports/privacy-audit-no-promo.json' : 'reports/privacy-audit.json';
fs.writeFileSync(reportName, JSON.stringify({ targetDir, noPromoMode, filesScanned, findings }, null, 2));

if (findings.length > 0) {
  console.error(`[privacy:audit] FAIL (${findings.length} findings in ${targetDir})`);
  for (const f of findings) console.error(' -', f.file, ':', f.label);
  process.exit(1);
}

console.log(`[privacy:audit] PASS (${filesScanned} built files scanned in ${targetDir}, noPromo=${noPromoMode}, 0 leaks)`);
