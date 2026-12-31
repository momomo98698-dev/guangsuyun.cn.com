import { execFileSync } from 'node:child_process';

const steps = [
  ['npm', ['run', 'data:validate'], {}],
  ['npm', ['run', 'plans:validate'], {}],
  ['npm', ['run', 'review:check'], {}],
  ['npm', ['run', 'check'], {}],
  ['npm', ['run', 'test'], {}],
  ['npm', ['run', 'build:preview'], {}],
  ['npm', ['run', 'build:production'], {}],
  ['npm', ['run', 'build:no-promo'], {}],
  ['npm', ['run', 'audit:v43'], {}],
  ['npm', ['run', 'seo:audit'], {}],
  ['npm', ['run', 'seo:audit'], { AUDIT_DIR: 'dist-preview' }],
  ['npm', ['run', 'seo:audit'], { AUDIT_DIR: 'dist-no-promo' }],
  ['npm', ['run', 'links:audit'], {}],
  ['npm', ['run', 'links:audit'], { AUDIT_DIR: 'dist-no-promo' }],
  ['npm', ['run', 'privacy:audit'], {}],
  ['npm', ['run', 'privacy:audit'], { AUDIT_DIR: 'dist-no-promo', NO_PROMO: 'true' }],
  ['npm', ['run', 'audit:deep'], { SKIP_EXTERNAL_HTTP: process.env.SKIP_EXTERNAL_HTTP || 'true' }],
  ['npm', ['run', 'indexnow:dry-run'], {}],
];

let failed = false;
for (const [cmd, args, extraEnv] of steps) {
  const envTag = Object.keys(extraEnv).length ? ` (${JSON.stringify(extraEnv)})` : '';
  console.log(`\n=== release:check :: ${cmd} ${args.join(' ')}${envTag} ===`);
  try {
    execFileSync(cmd, args, { stdio: 'inherit', env: { ...process.env, ...extraEnv } });
  } catch {
    failed = true;
    console.error(`[release:check] FAILED at ${cmd} ${args.join(' ')}${envTag}`);
    break;
  }
}

if (failed) process.exit(1);
console.log('\n[release:check] PASS — ALL V1.5 pre-launch checks, triple builds & dual privacy audits succeeded!');
