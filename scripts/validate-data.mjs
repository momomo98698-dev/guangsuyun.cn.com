import fs from 'node:fs';

const brand = JSON.parse(fs.readFileSync('src/data/brand.json', 'utf8'));
const faqs = JSON.parse(fs.readFileSync('src/data/faq.json', 'utf8'));
const scenarios = JSON.parse(fs.readFileSync('src/data/scenarios.json', 'utf8'));

const errors = [];

const reqBrand = ['siteId', 'brandId', 'nameZh', 'nameEn', 'domain', 'canonicalUrl', 'slogan', 'telegramHandle', 'telegramUrl', 'confirmedOn', 'verificationStatus'];
for (const key of reqBrand) {
  if (!brand[key]) errors.push(`brand.json missing required field: ${key}`);
}
if (brand.brandId !== 'JC-001') errors.push(`Expected brandId JC-001, got ${brand.brandId}`);
if (brand.domain !== 'guangsuyun.cn.com') errors.push(`Expected domain guangsuyun.cn.com, got ${brand.domain}`);
if (brand.canonicalUrl !== 'https://guangsuyun.cn.com/') errors.push(`Unexpected canonicalUrl: ${brand.canonicalUrl}`);
if (brand.telegramHandle !== '@XXFF555333') errors.push(`Unexpected telegramHandle: ${brand.telegramHandle}`);
if (brand.telegramUrl !== 'https://t.me/XXFF555333') errors.push(`Unexpected telegramUrl: ${brand.telegramUrl}`);
if (!/^\d{4}-\d{2}-\d{2}$/.test(brand.confirmedOn)) errors.push(`confirmedOn must be YYYY-MM-DD, got ${brand.confirmedOn}`);

if (!Array.isArray(faqs) || faqs.length < 3) errors.push('faq.json must contain at least 3 items');
for (const f of faqs) {
  if (!f.id || !f.question || !f.answer) errors.push(`Incomplete FAQ item: ${JSON.stringify(f)}`);
}

if (!Array.isArray(scenarios) || scenarios.length !== 3) errors.push('scenarios.json must contain exactly 3 items');

if (errors.length > 0) {
  console.error('[data:validate] FAIL');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(`[data:validate] PASS (brand=${brand.brandId}, faqs=${faqs.length}, scenarios=${scenarios.length})`);
