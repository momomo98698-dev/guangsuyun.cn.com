import fs from 'node:fs';

const dryRun = !process.argv.includes('--submit') || process.argv.includes('--dry-run');
const brand = JSON.parse(fs.readFileSync('src/data/brand.json', 'utf8'));
const key = process.env.INDEXNOW_KEY || '';

const payload = {
  host: brand.domain,
  key: key ? '***REDACTED***' : '',
  keyLocation: key ? `${brand.canonicalUrl}${key}.txt` : null,
  urlList: [brand.canonicalUrl],
};

if (dryRun) {
  console.log('[indexnow] DRY-RUN mode (no network request sent, awaiting explicit production authorization).');
  console.log(JSON.stringify(payload, null, 2));
  process.exit(0);
}

if (!key) {
  console.error('[indexnow] BLOCKED: INDEXNOW_KEY env variable is not set.');
  process.exit(1);
}

console.log('[indexnow] Explicit submission disabled in local Phase 00-07 delivery package.');
process.exit(1);
