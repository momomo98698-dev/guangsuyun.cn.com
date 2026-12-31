import fs from 'node:fs';

const brand = JSON.parse(fs.readFileSync('src/data/brand.json', 'utf8'));
const plans = JSON.parse(fs.readFileSync('src/data/plans.json', 'utf8'));
const strict = process.env.STRICT_REVIEW_DUE === 'true';

const now = new Date();
const warnings = [];
const overdue = [];

function checkDate(label, confirmedOn, reviewDue) {
  const confirmed = new Date(`${confirmedOn}T00:00:00Z`);
  const ageDays = Math.floor((now.getTime() - confirmed.getTime()) / 86400000);
  if (ageDays > 90) {
    warnings.push(`[stale>90d] ${label}: confirmedOn=${confirmedOn} (${ageDays}d ago)`);
  }
  if (reviewDue) {
    const due = new Date(`${reviewDue}T00:00:00Z`);
    const leftDays = Math.ceil((due.getTime() - now.getTime()) / 86400000);
    if (leftDays < 0) overdue.push(`[overdue] ${label}: reviewDue=${reviewDue} (${Math.abs(leftDays)}d overdue)`);
    else if (leftDays <= 14) warnings.push(`[due<=14d] ${label}: reviewDue=${reviewDue} (${leftDays}d left)`);
  }
}

checkDate(`brand:${brand.brandId}`, brand.confirmedOn, brand.reviewDue ?? null);
for (const p of plans) {
  checkDate(`plan:${p.planId}(${p.displayName})`, p.confirmedOn, p.reviewDue ?? null);
}

console.log(JSON.stringify({ checkedItems: plans.length + 1, warningCount: warnings.length, overdueCount: overdue.length, warnings, overdue }, null, 2));

if (strict && overdue.length > 0) {
  console.error('[review:check] FAIL — overdue reviewDue items detected');
  process.exit(1);
}
console.log('[review:check] PASS');
