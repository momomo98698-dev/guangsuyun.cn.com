import fs from 'node:fs';

const cmp = JSON.parse(fs.readFileSync('reports/visual-compare.json', 'utf8'));
const probe = fs.existsSync('reports/layout-probe.json')
  ? JSON.parse(fs.readFileSync('reports/layout-probe.json', 'utf8'))
  : {};

const overflows = Object.entries(probe).filter(([, v]) => v.overflowX).map(([k]) => k);
const report = {
  generatedOn: new Date().toISOString().slice(0, 10),
  overallSSIM: cmp.ssim,
  pixelMatchPct: cmp.pixelMatchPct,
  heightDeltaPx: cmp.heightDeltaPx,
  regionScores: cmp.regions,
  horizontalOverflowViewports: overflows,
  artifacts: [
    'screenshots/compare-side-by-side.png',
    'screenshots/compare-overlay-50.png',
    'screenshots/diff-ref-vs-actual.png',
    'screenshots/capture-ref-778.png',
    'screenshots/capture-desktop-1280.png',
    'screenshots/capture-desktop-1440.png',
    'screenshots/capture-desktop-1920.png',
    'screenshots/capture-tablet-768.png',
    'screenshots/capture-mobile-390.png',
    'screenshots/capture-mobile-360.png',
  ],
};

fs.writeFileSync('reports/visual-report.json', JSON.stringify(report, null, 2));
console.log(`[visual:report] SSIM=${cmp.ssim}, pixelMatch=${cmp.pixelMatchPct}%, heightDelta=${cmp.heightDeltaPx}px, overflows=${overflows.length}`);
