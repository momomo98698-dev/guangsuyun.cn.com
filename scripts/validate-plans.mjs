import fs from 'node:fs';

const plans = JSON.parse(fs.readFileSync('src/data/plans.json', 'utf8'));
const requiredKeys = [
  'planId', 'brandId', 'name', 'displayName', 'currency', 'price',
  'billingType', 'billingPeriod', 'monthlyTrafficGB', 'totalTrafficGB',
  'firstPayment', 'monthlyEquivalent', 'trafficMultiplier', 'resetPolicy',
  'rollover', 'deviceLimit', 'validity', 'renewal', 'custom', 'isActive',
  'sourceVersion', 'confirmedOn', 'reviewDue', 'publicPermission',
];

const expectedOrder = [
  { planId: 'JC-001-P02', displayName: '轻量B版', price: 99, monthlyTrafficGB: 69, totalTrafficGB: null, billingType: 'annual', firstPayment: 99, monthlyEquivalent: 8.25, custom: false },
  { planId: 'JC-001-P03', displayName: '极速A版', price: 25, monthlyTrafficGB: 168, totalTrafficGB: null, billingType: 'monthly', custom: false },
  { planId: 'JC-001-P04', displayName: '流光C版', price: 34, monthlyTrafficGB: 268, totalTrafficGB: null, billingType: 'monthly', custom: false },
  { planId: 'JC-001-P05', displayName: '量子B版', price: 68, monthlyTrafficGB: 568, totalTrafficGB: null, billingType: 'monthly', custom: false },
  { planId: 'JC-001-P06', displayName: '无界A版', price: 138, monthlyTrafficGB: 938, totalTrafficGB: null, billingType: 'monthly', custom: false },
  { planId: 'JC-001-P01', displayName: '一次性套餐', price: 147, monthlyTrafficGB: null, totalTrafficGB: 247, billingType: 'one_time', custom: false },
  { planId: 'JC-001-P07', displayName: '定制套餐', price: 680, monthlyTrafficGB: 500, totalTrafficGB: null, billingType: 'custom', custom: true },
];

const errors = [];
if (!Array.isArray(plans) || plans.length !== 7) {
  errors.push(`Expected exactly 7 plans, got ${plans.length}`);
}

const seenIds = new Set();
plans.forEach((p, idx) => {
  if (seenIds.has(p.planId)) errors.push(`Duplicate planId: ${p.planId}`);
  seenIds.add(p.planId);

  for (const k of requiredKeys) {
    if (!(k in p)) errors.push(`${p.planId} missing key: ${k}`);
  }
  if (p.brandId !== 'JC-001') errors.push(`${p.planId} has wrong brandId: ${p.brandId}`);
  if (p.confirmedOn !== '2026-12-27') errors.push(`${p.planId} unexpected confirmedOn: ${p.confirmedOn}`);

  const exp = expectedOrder[idx];
  if (exp) {
    for (const [k, v] of Object.entries(exp)) {
      if (p[k] !== v) errors.push(`${p.planId}.${k} mismatch: got ${JSON.stringify(p[k])}, expected ${JSON.stringify(v)}`);
    }
  }
});

if (errors.length > 0) {
  console.error('[plans:validate] FAIL');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log('[plans:validate] PASS (7 verified JC-001 plans, schema & order exact)');
