import fs from 'node:fs';
import path from 'node:path';

const targetDir = process.env.AUDIT_DIR || 'dist-production';
if (!fs.existsSync(targetDir)) {
  console.error(`[links:audit] Missing ${targetDir}`);
  process.exit(1);
}

function collectHtmlFiles(dir, base = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.posix.join(base, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'pagefind') continue;
      out.push(...collectHtmlFiles(full, rel));
    } else if (entry.name === 'index.html' || entry.name === '404.html') {
      out.push({ file: full, route: entry.name === '404.html' ? '/404.html' : base === '' ? '/' : `/${base}/` });
    }
  }
  return out.sort((a, b) => a.route.localeCompare(b.route));
}

const pages = collectHtmlFiles(targetDir);
const routeSet = new Set(pages.map((p) => p.route));
const errors = [];
let internalChecked = 0;
let externalChecked = 0;
const uniqueExternal = new Set();

for (const pg of pages) {
  const html = fs.readFileSync(pg.file, 'utf8');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const anchors = [...html.matchAll(/<a\s+([^>]+)>/g)].map((m) => m[1]);

  for (const attrs of anchors) {
    const hrefMatch = attrs.match(/href="([^"]+)"/);
    if (!hrefMatch) continue;
    const href = hrefMatch[1];

    if (href.startsWith('#')) {
      internalChecked++;
      const targetId = href.slice(1);
      if (targetId && !ids.has(targetId)) errors.push(`[${pg.route}] Broken anchor link: ${href}`);
    } else if (href.startsWith('https://') || href.startsWith('http://')) {
      externalChecked++;
      uniqueExternal.add(href);
      if (href.includes('t.me/') && href !== 'https://t.me/XXFF555333') {
        errors.push(`[${pg.route}] Unexpected Telegram link: ${href}`);
      }
      if (href.includes('sahude.gsyvipaff.com')) {
        if (!/rel="[^"]*nofollow[^"]*"/.test(attrs) || !/rel="[^"]*sponsored[^"]*"/.test(attrs)) {
          errors.push(`[${pg.route}] Promo link missing rel="nofollow sponsored noopener": ${href}`);
        }
      }
      if (!/rel="[^"]*noopener/.test(attrs)) {
        errors.push(`[${pg.route}] External link missing rel="noopener": ${href}`);
      }
    } else if (href === '/' || href.startsWith('/')) {
      internalChecked++;
      const clean = href.split('#')[0].split('?')[0] || '/';
      if (clean === '/sitemap.xml' || clean === '/robots.txt') {
        if (!fs.existsSync(path.join(targetDir, clean.slice(1)))) {
          errors.push(`[${pg.route}] Missing static file link: ${href}`);
        }
      } else {
        const norm = clean.endsWith('/') || clean.endsWith('.html') ? clean : `${clean}/`;
        if (!routeSet.has(norm)) errors.push(`[${pg.route}] Broken internal link: ${href}`);
      }
    } else {
      errors.push(`[${pg.route}] Unexpected href scheme: ${href}`);
    }
  }

  const bodyOnly = html
    .replace(/<head[\s\S]*?<\/head>/, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' ');
  if (/https?:\/\/[^\s]+[。，；：、）】》]/.test(bodyOnly)) {
    errors.push(`[${pg.route}] Detected bare URL adjacent to CJK punctuation`);
  }
}

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync(
  'reports/links-audit.json',
  JSON.stringify(
    { targetDir, pagesScanned: pages.length, internalChecked, externalChecked, uniqueExternalCount: uniqueExternal.size, uniqueExternal: [...uniqueExternal].sort(), errors },
    null,
    2
  )
);

if (errors.length > 0) {
  console.error(`[links:audit] FAIL (${errors.length} issues across ${pages.length} pages)`);
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(`[links:audit] PASS (pages=${pages.length}, internal=${internalChecked}, external=${externalChecked}, uniqueExternal=${uniqueExternal.size}, 0 broken)`);
