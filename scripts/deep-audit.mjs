import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const DIST_DIR = path.resolve(process.env.AUDIT_DIR || 'dist-production');
const SKIP_HTTP = process.env.SKIP_EXTERNAL_HTTP === 'true';

if (!fs.existsSync(DIST_DIR)) {
  console.error(`[deep-audit] Missing ${DIST_DIR}`);
  process.exit(1);
}

function collectPages(dir, base = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'pagefind') continue;
      out.push(...collectPages(full, path.posix.join(base, e.name)));
    } else if (e.name === 'index.html') {
      out.push({ file: full, route: base === '' ? '/' : `/${base}/` });
    }
  }
  return out.sort((a, b) => a.route.localeCompare(b.route));
}

const stripTags = (s) =>
  s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();

const pages = collectPages(DIST_DIR);
const FAQ_EXEMPT = new Set(['/privacy/', '/contact/', '/search/']);
const TOC_EXEMPT = new Set(['/', '/search/']);
const PLAN_ENTITY_ROUTES = new Set([
  '/plans/light-b/',
  '/plans/speed-a/',
  '/plans/stream-c/',
  '/plans/quantum-b/',
  '/plans/boundless-a/',
  '/plans/one-time-147/',
  '/plans/custom/',
]);

const errors = [];
const allFaqQs = new Map();
const titleMap = new Map();
const descMap = new Map();
const ogSet = new Set();
const externalHrefSet = new Set();
let pagesWithSources = 0;

for (const pg of pages) {
  const html = fs.readFileSync(pg.file, 'utf8');
  const title = stripTags((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const desc = ((html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || '').trim();
  const ogImg = ((html.match(/<meta\s+property="og:image"\s+content="([^"]*)"/i) || [])[1] || '').trim();

  if ([...title].length > 48) errors.push(`[title>48] ${pg.route}: len=${[...title].length} "${title}"`);
  if ([...desc].length < 40) errors.push(`[desc<40] ${pg.route}: len=${[...desc].length}`);
  titleMap.set(title, [...(titleMap.get(title) || []), pg.route]);
  descMap.set(desc, [...(descMap.get(desc) || []), pg.route]);

  if (ogImg) {
    ogSet.add(ogImg);
    const relOg = ogImg.replace(/^https:\/\/guangsuyun\.cn\.com\//, '');
    const ogDiskPath = path.join(DIST_DIR, relOg);
    if (!fs.existsSync(ogDiskPath)) {
      errors.push(`[og-missing] ${pg.route}: ${relOg}`);
    }
  } else {
    errors.push(`[og-meta-missing] ${pg.route}`);
  }

  if (!TOC_EXEMPT.has(pg.route) && !html.includes('class="toc-sidebar"')) {
    errors.push(`[toc-missing] ${pg.route}`);
  }

  if (html.includes('class="sources-box"')) {
    pagesWithSources++;
  }

  const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  if (!ldMatch) {
    errors.push(`[jsonld-missing] ${pg.route}`);
  } else {
    const graph = JSON.parse(ldMatch[1])['@graph'] || [];
    const hasBc = graph.some((n) => n['@type'] === 'BreadcrumbList');
    if (pg.route !== '/' && !hasBc) errors.push(`[breadcrumb-missing] ${pg.route}`);
    if (pg.route === '/' && !graph.some((n) => n['@type'] === 'WebApplication')) {
      errors.push('[schema-webapp-missing] /');
    }
    if (PLAN_ENTITY_ROUTES.has(pg.route)) {
      const hasProductOffer = graph.some((n) => n['@type'] === 'Product' && n.offers && n.offers['@type'] === 'Offer');
      if (!hasProductOffer) errors.push(`[schema-product-offer-missing] ${pg.route}`);
    }

    const faqNode = graph.find((n) => n['@type'] === 'FAQPage');
    const domQs = [...html.matchAll(/<details\s+class="faq-item"[^>]*>\s*<summary>\s*<span>([^<]+)<\/span>/gi)].map((m) => stripTags(m[1]));

    if (!FAQ_EXEMPT.has(pg.route)) {
      if (!faqNode?.mainEntity?.length) {
        errors.push(`[faq-missing] ${pg.route}`);
      } else {
        const schemaQs = faqNode.mainEntity.map((q) => q.name.trim());
        if (schemaQs.length !== domQs.length || !schemaQs.every((q, i) => q === domQs[i])) {
          errors.push(`[faq-mismatch] ${pg.route}: schema=${schemaQs.length}, dom=${domQs.length}`);
        }
        for (const q of schemaQs) {
          allFaqQs.set(q, [...(allFaqQs.get(q) || []), pg.route]);
        }
      }
    }
  }

  for (const m of html.matchAll(/<a\s+[^>]*href="(https?:\/\/[^"]+)"/gi)) {
    const u = m[1];
    if (!u.startsWith('https://guangsuyun.cn.com')) externalHrefSet.add(u);
  }
}

for (const [q, routes] of allFaqQs.entries()) {
  if (routes.length > 1) errors.push(`[dup-faq] "${q}" repeated on ${routes.join(', ')}`);
}
for (const [t, routes] of titleMap.entries()) {
  if (routes.length > 1) errors.push(`[dup-title] "${t}" on ${routes.join(', ')}`);
}
for (const [d, routes] of descMap.entries()) {
  if (routes.length > 1) errors.push(`[dup-desc] "${d}" on ${routes.join(', ')}`);
}

// Verify all OG PNGs are exactly 1200x630 via sharp
const ogDetails = [];
for (const ogUrl of [...ogSet].sort()) {
  const rel = ogUrl.replace(/^https:\/\/guangsuyun\.cn\.com\//, '');
  const full = path.join(DIST_DIR, rel);
  if (!fs.existsSync(full)) continue;
  const meta = await sharp(full).metadata();
  ogDetails.push({ file: rel, width: meta.width, height: meta.height, format: meta.format });
  if (meta.width !== 1200 || meta.height !== 630) {
    errors.push(`[og-dims] ${rel}: expected 1200x630, got ${meta.width}x${meta.height}`);
  }
}
if (ogDetails.length < 8) {
  errors.push(`[og-custom-count] expected >= 8 distinct OG images, got ${ogDetails.length}`);
}

// Verify .gitignore excludes entire private/
const gi = fs.readFileSync('.gitignore', 'utf8');
const gitignoreExcludesPrivate = /^private\/\s*$/m.test(gi);
if (!gitignoreExcludesPrivate) {
  errors.push('[gitignore] missing top-level "private/" exclusion rule');
}

// Verify apple-touch-icon.png and rss.xml in production/no-promo builds
const hasAppleIcon = fs.existsSync(path.join(DIST_DIR, 'apple-touch-icon.png'));
if (!hasAppleIcon) errors.push('[apple-touch-icon-missing] apple-touch-icon.png');
const rssPath = path.join(DIST_DIR, 'rss.xml');
const hasRss = fs.existsSync(rssPath);
if (!hasRss) errors.push('[rss-missing] rss.xml');
else {
  const rss = fs.readFileSync(rssPath, 'utf8');
  if (!rss.includes('<rss version="2.0"') || rss.includes('sahude.gsyvipaff.com')) {
    errors.push('[rss-invalid] rss.xml missing RSS 2.0 root or contains promo URL');
  }
}

// Live HTTP 200 verification for external official citations & contact links
const httpResults = [];
if (!SKIP_HTTP) {
  for (const url of [...externalHrefSet].sort()) {
    const cleanUrl = url.split('#')[0];
    try {
      const res = await fetch(cleanUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GuangSuCloudLinkCheck/1.0)' },
        signal: AbortSignal.timeout(12000),
      });
      httpResults.push({ url, status: res.status, finalUrl: res.url, pass: res.status === 200 });
      if (res.status !== 200) errors.push(`[external-http] ${url} returned HTTP ${res.status}`);
    } catch (err) {
      httpResults.push({ url, status: 0, error: String(err?.message || err), pass: false });
      errors.push(`[external-http-err] ${url}: ${err?.message || err}`);
    }
  }
}

const report = {
  generatedOn: '2026-12-30',
  distDir: path.basename(DIST_DIR),
  pagesScanned: pages.length,
  pagesWithSources,
  uniqueFaqQuestions: allFaqQs.size,
  distinctOgImages: ogDetails.length,
  ogDetails,
  gitignoreExcludesPrivate,
  externalHttpSkipped: SKIP_HTTP,
  externalHttpResults: httpResults,
  errorCount: errors.length,
  errors,
};

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/deep-audit.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  pagesScanned: report.pagesScanned,
  pagesWithSources: report.pagesWithSources,
  uniqueFaqQuestions: report.uniqueFaqQuestions,
  distinctOgImages: report.distinctOgImages,
  gitignoreExcludesPrivate: report.gitignoreExcludesPrivate,
  externalHttpChecked: httpResults.length,
  externalHttpAll200: SKIP_HTTP ? 'SKIPPED' : httpResults.every((r) => r.pass),
  errorCount: report.errorCount,
}, null, 2));

if (errors.length > 0) {
  console.error('[deep-audit] FAIL');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}
console.log('[deep-audit] PASS — all schema, FAQ, OG, TOC, .gitignore & HTTP-200 checks passed!');
