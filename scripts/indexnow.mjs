import fs from 'node:fs';

const dryRun = !process.argv.includes('--submit') || process.argv.includes('--dry-run');
const brand = JSON.parse(fs.readFileSync('src/data/brand.json', 'utf8'));
const key = (process.env.INDEXNOW_KEY || '').trim();

function readSitemapUrls() {
  const smPath = 'dist-production/sitemap.xml';
  if (!fs.existsSync(smPath)) return [brand.canonicalUrl];
  const xml = fs.readFileSync(smPath, 'utf8');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  return urls.length > 0 ? urls : [brand.canonicalUrl];
}

const urlList = readSitemapUrls();
const payload = {
  host: brand.domain,
  key: dryRun ? (key ? '***REDACTED***' : '') : key,
  keyLocation: key ? `${brand.canonicalUrl}${key}.txt` : null,
  urlList,
};

if (dryRun) {
  console.log('[indexnow] DRY-RUN mode (no network request sent).');
  console.log(JSON.stringify({ ...payload, urlCount: urlList.length, urlList: urlList.slice(0, 5) }, null, 2));
  process.exit(0);
}

if (!key || !/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
  console.error('[indexnow] ERROR: valid INDEXNOW_KEY env variable is required for --submit.');
  process.exit(1);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
  signal: AbortSignal.timeout(15000),
});

console.log(`[indexnow] submitted ${urlList.length} URLs -> HTTP ${res.status}`);
if (res.status !== 200 && res.status !== 202) {
  const body = await res.text().catch(() => '');
  console.error('[indexnow] response:', body.slice(0, 300));
  process.exit(1);
}
console.log('[indexnow] SUCCESS — IndexNow accepted submission.');
