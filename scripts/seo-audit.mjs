import fs from 'node:fs';
import path from 'node:path';

const targetDir = process.env.AUDIT_DIR || 'dist-production';
const expectedIndexable = targetDir.includes('preview') ? false : process.env.INDEXABLE !== 'false';
const htmlPath = path.join(targetDir, 'index.html');
const robotsPath = path.join(targetDir, 'robots.txt');
const sitemapPath = path.join(targetDir, 'sitemap.xml');

if (!fs.existsSync(htmlPath)) {
  console.error(`[seo:audit] Missing ${htmlPath}. Build first.`);
  process.exit(1);
}

const html = fs.readFileSync(htmlPath, 'utf8');
const faqs = JSON.parse(fs.readFileSync('src/data/faq.json', 'utf8'));
const errors = [];
const checks = [];

function check(name, pass, detail = '') {
  checks.push({ name, status: pass ? 'PASS' : 'FAIL', detail });
  if (!pass) errors.push(`${name}: ${detail}`);
}

// Title & Meta
const titleMatch = html.match(/<title>([^<]+)<\/title>/);
check('title present', Boolean(titleMatch && titleMatch[1].includes('光速云')), titleMatch?.[1] ?? 'missing');

const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/);
check('meta description present', Boolean(descMatch && descMatch[1].length >= 30), `len=${descMatch?.[1]?.length ?? 0}`);

const expectedRobots = expectedIndexable ? 'index, follow' : 'noindex, nofollow';
check('robots meta matches mode', html.includes(`name="robots" content="${expectedRobots}"`), `expected ${expectedRobots}`);

check('canonical absolute URL', html.includes('<link rel="canonical" href="https://guangsuyun.cn.com/">'));
check('Open Graph tags', html.includes('property="og:title"') && html.includes('property="og:image"'));
check('favicon linked', html.includes('rel="icon"') && fs.existsSync(path.join(targetDir, 'favicon.svg')));

// Headings
const h1Matches = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)];
check('single H1 == 光速云', h1Matches.length === 1 && h1Matches[0][1].replace(/<[^>]+>/g, '').trim() === '光速云', `count=${h1Matches.length}`);

const h2Matches = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
const uniqueH2 = new Set(h2Matches);
check('no duplicate H2 headings', uniqueH2.size === h2Matches.length, `h2=${h2Matches.join(', ')}`);

// No unparsed markdown **
check('zero unparsed ** tokens', !/\*\*[^*\s]/.test(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')));

// Static plan visibility
for (const name of ['轻量B版', '极速A版', '流光C版', '量子B版', '无界A版', '一次性套餐', '定制套餐', '¥99/年', '¥25/月', '¥34/月', '¥68/月', '¥138/月', '¥147/次', '展示价 ¥680/月', '共247 GB']) {
  check(`static HTML contains ${name}`, html.includes(name));
}

// No 247 GB/月 false wording
check('no false 247 GB/月 claim', !/247\s*GB\s*\/\s*月/.test(html));

// No ISO raw timestamp T00:00:00
check('no raw ISO T00:00:00 dates', !/T00:00:00/.test(html));

// JSON-LD & FAQ verbatim sync
const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/);
if (!ldMatch) {
  check('JSON-LD present', false, 'missing script');
} else {
  const ld = JSON.parse(ldMatch[1]);
  const graph = ld['@graph'] || [];
  const types = graph.map((n) => n['@type']);
  for (const t of ['Organization', 'WebSite', 'WebPage', 'ItemList', 'FAQPage']) {
    check(`JSON-LD includes ${t}`, types.includes(t));
  }
  const hasFakeRating = JSON.stringify(ld).includes('AggregateRating') || JSON.stringify(ld).includes('Review');
  check('no fake AggregateRating/Review schema', !hasFakeRating);

  const faqNode = graph.find((n) => n['@type'] === 'FAQPage');
  const schemaQuestions = (faqNode?.mainEntity ?? []).map((q) => q.name);
  const summaryMatches = [...html.matchAll(/<details\s+class="faq-item"[^>]*>\s*<summary>\s*<span>([^<]+)<\/span>/g)].map((m) => m[1].trim());
  const exactSync =
    schemaQuestions.length === faqs.length &&
    summaryMatches.length === faqs.length &&
    schemaQuestions.every((q, i) => q === summaryMatches[i]);
  check('FAQPage JSON-LD matches visible summary verbatim', exactSync, `schema=${schemaQuestions.length}, dom=${summaryMatches.length}`);
}

// Image explicit width/height
const imgs = [...html.matchAll(/<img\s+[^>]*>/g)].map((m) => m[0]);
const missingDims = imgs.filter((tag) => !/width="/.test(tag) || !/height="/.test(tag));
check('all <img> declare width & height', missingDims.length === 0, `total=${imgs.length}, missing=${missingDims.length}`);

// Robots & sitemap
if (expectedIndexable) {
  const robots = fs.existsSync(robotsPath) ? fs.readFileSync(robotsPath, 'utf8') : '';
  check('production robots.txt Allow / + Sitemap', robots.includes('Allow: /') && robots.includes('Sitemap: https://guangsuyun.cn.com/sitemap.xml'));
  const sm = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, 'utf8') : '';
  check('sitemap.xml has real lastmod', /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(sm) && !sm.includes('T00:00:00'));
  check('sitemap.xml excludes /search/', !sm.includes('/search/'));
  const searchHtmlPath = path.join(targetDir, 'search', 'index.html');
  if (fs.existsSync(searchHtmlPath)) {
    const sh = fs.readFileSync(searchHtmlPath, 'utf8');
    check('/search/ emits noindex, nofollow', sh.includes('noindex, nofollow'));
  }
  const htmlSitemapPath = path.join(targetDir, 'sitemap', 'index.html');
  check('HTML /sitemap/ page built', fs.existsSync(htmlSitemapPath));
} else {
  const robots = fs.existsSync(robotsPath) ? fs.readFileSync(robotsPath, 'utf8') : '';
  check('preview robots.txt blocks indexing', robots.includes('Disallow: /'));
}

// 404.html always noindex
const notFoundPath = path.join(targetDir, '404.html');
if (fs.existsSync(notFoundPath)) {
  const nf = fs.readFileSync(notFoundPath, 'utf8');
  check('404.html emits noindex, nofollow', nf.includes('noindex, nofollow'));
}

// _headers no X-Robots-Tag noindex
const headersPath = path.join(targetDir, '_headers');
if (fs.existsSync(headersPath)) {
  const hdr = fs.readFileSync(headersPath, 'utf8');
  check('_headers has no X-Robots-Tag noindex', !/X-Robots-Tag:\s*noindex/i.test(hdr));
}

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync(
  `reports/seo-audit-${expectedIndexable ? 'production' : 'preview'}.json`,
  JSON.stringify({ targetDir, expectedIndexable, totalChecks: checks.length, failures: errors.length, checks }, null, 2)
);

if (errors.length > 0) {
  console.error(`[seo:audit] FAIL (${errors.length} issues)`);
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(`[seo:audit] PASS (${checks.length}/${checks.length} checks in ${targetDir})`);
