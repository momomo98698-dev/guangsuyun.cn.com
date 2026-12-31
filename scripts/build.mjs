import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const arg = process.argv[2] || 'production';
const mode = arg === 'preview' ? 'preview' : arg === 'no-promo' ? 'no-promo' : 'production';
const outDir =
  mode === 'preview'
    ? 'dist-preview'
    : mode === 'no-promo'
      ? 'dist-no-promo'
      : 'dist-production';
const isIndexable = mode === 'preview' ? false : process.env.INDEXABLE !== 'false';
const promoEnabled = mode === 'no-promo' ? false : process.env.PROMO_ENABLED !== 'false';

const env = {
  ...process.env,
  BUILD_OUT_DIR: `./${outDir}`,
  INDEXABLE: isIndexable ? 'true' : 'false',
  PROMO_ENABLED: promoEnabled ? 'true' : 'false',
};

const astroBin = path.resolve('node_modules', '.bin', 'astro');
const pagefindBin = path.resolve('node_modules', '.bin', 'pagefind');

console.log(`[build] mode=${mode} outDir=${outDir} indexable=${isIndexable} promoEnabled=${promoEnabled}`);
execFileSync(astroBin, ['build'], { stdio: 'inherit', env });

const brand = JSON.parse(fs.readFileSync('src/data/brand.json', 'utf8'));
const robotsPath = path.join(outDir, 'robots.txt');
const sitemapPath = path.join(outDir, 'sitemap.xml');

const noindexRoutes = new Set(['/search/']);

// Recursively find built HTML files (excluding 404.html)
function collectHtmlRoutes(dir, base = '') {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.posix.join(base, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'pagefind') continue;
      results.push(...collectHtmlRoutes(full, rel));
    } else if (entry.name === 'index.html') {
      const route = base === '' ? '/' : `/${base}/`;
      results.push({ file: full, route });
    }
  }
  return results;
}

const htmlRoutes = collectHtmlRoutes(outDir).sort((a, b) => a.route.localeCompare(b.route));
const indexableRoutes = htmlRoutes.filter((r) => !noindexRoutes.has(r.route));

const navSrc = fs.readFileSync('src/data/site-nav.ts', 'utf8');
const lastmodByRoute = new Map();
for (const m of navSrc.matchAll(/url:\s*'([^']+)'[\s\S]*?lastmod:\s*'(\d{4}-\d{2}-\d{2})'/g)) {
  lastmodByRoute.set(m[1], m[2]);
}

if (isIndexable) {
  fs.writeFileSync(
    robotsPath,
    `User-agent: *\nAllow: /\n\nSitemap: ${brand.canonicalUrl}sitemap.xml\n`,
    'utf8'
  );
  const urlEntries = indexableRoutes
    .map(({ route }) => {
      const lastmod = lastmodByRoute.get(route) ?? '2026-12-30';
      const priority =
        route === '/'
          ? '1.0'
          : route.includes('pillar')
            ? '0.9'
            : ['/plans/', '/guides/', '/faq/', '/billing/'].includes(route)
              ? '0.8'
              : '0.7';
      return `  <url>\n    <loc>${brand.canonicalUrl.replace(/\/$/, '')}${route}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${priority}</priority>\n  </url>`;
    })
    .join('\n');

  fs.writeFileSync(
    sitemapPath,
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`,
    'utf8'
  );

  // Generate clean RSS 2.0 feed for pillar, hubs, and guides (zero promo links)
  const rssItems = indexableRoutes
    .filter(({ route }) => route.startsWith('/guide') || ['/plans/', '/guides/', '/faq/', '/billing/'].includes(route))
    .map(({ file, route }) => {
      const html = fs.readFileSync(file, 'utf8');
      const title = ((html.match(/<title>([^<]*)<\/title>/i) || [])[1] || route).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const desc = ((html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const url = `${brand.canonicalUrl.replace(/\/$/, '')}${route}`;
      return `    <item>\n      <title>${title}</title>\n      <link>${url}</link>\n      <guid isPermaLink="true">${url}</guid>\n      <description>${desc}</description>\n      <pubDate>Wed, 30 Dec 2026 00:00:00 +0800</pubDate>\n    </item>`;
    })
    .join('\n');

  fs.writeFileSync(
    path.join(outDir, 'rss.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${brand.nameZh}官网｜流量计算与套餐选型指南</title>\n    <link>${brand.canonicalUrl}</link>\n    <description>${brand.seo.description}</description>\n    <language>zh-CN</language>\n    <lastBuildDate>Wed, 30 Dec 2026 00:00:00 +0800</lastBuildDate>\n    <atom:link href="${brand.canonicalUrl}rss.xml" rel="self" type="application/rss+xml" />\n${rssItems}\n  </channel>\n</rss>\n`,
    'utf8'
  );
} else {
  fs.writeFileSync(robotsPath, `User-agent: *\nDisallow: /\n`, 'utf8');
  if (fs.existsSync(sitemapPath)) fs.unlinkSync(sitemapPath);
  const rssPath = path.join(outDir, 'rss.xml');
  if (fs.existsSync(rssPath)) fs.unlinkSync(rssPath);
}

// Verify EVERY built HTML matches indexing mode
for (const { file, route } of htmlRoutes) {
  const html = fs.readFileSync(file, 'utf8');
  const expected = isIndexable && !noindexRoutes.has(route) ? 'index, follow' : 'noindex, nofollow';
  if (!html.includes(`content="${expected}"`)) {
    console.error(`[build] ERROR: expected robots meta "${expected}" on ${route}`);
    process.exit(1);
  }
}

// Check 404.html is always noindex, nofollow
const notFoundPath = path.join(outDir, '404.html');
if (fs.existsSync(notFoundPath)) {
  const nf = fs.readFileSync(notFoundPath, 'utf8');
  if (!nf.includes('noindex, nofollow')) {
    console.error('[build] ERROR: 404.html must emit noindex, nofollow');
    process.exit(1);
  }
}

// Build isolated Pagefind full-text index inside this outDir
if (fs.existsSync(pagefindBin)) {
  console.log(`[build] running Pagefind on ${outDir}...`);
  execFileSync(
    pagefindBin,
    [
      '--site',
      outDir,
      '--exclude-selectors',
      'header,footer,.site-directory,.mobile-quick-bar,.breadcrumb-nav,.toc-sidebar,.related-links-box',
    ],
    { stdio: 'inherit' }
  );
}

console.log(
  `[build] SUCCESS: ${outDir}/ ready (${indexableRoutes.length} indexable routes, ${htmlRoutes.length - indexableRoutes.length} noindex route(s), indexable=${isIndexable}, promoEnabled=${promoEnabled})`
);
