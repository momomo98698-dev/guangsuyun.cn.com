import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const REF_PATH = path.resolve('design/reference/homepage-approved.png');
const ACTUAL_PATH = path.resolve('screenshots/capture-ref-778.png');
const OUT_DIR = path.resolve('screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

if (!fs.existsSync(REF_PATH) || !fs.existsSync(ACTUAL_PATH)) {
  console.error('[visual:compare] Missing reference or capture-ref-778.png');
  process.exit(1);
}

const refMeta = await sharp(REF_PATH).metadata();
const actMeta = await sharp(ACTUAL_PATH).metadata();
const W = refMeta.width;
const H = refMeta.height;

// Keep reference untouched; pad/crop actual ONLY to common canvas height for exact pixel grid (never stretch!)
const canvasH = Math.min(H, actMeta.height);
const refBuf = await sharp(REF_PATH)
  .extract({ left: 0, top: 0, width: W, height: canvasH })
  .ensureAlpha()
  .raw()
  .toBuffer();

const actBuf = await sharp(ACTUAL_PATH)
  .extract({ left: 0, top: 0, width: Math.min(W, actMeta.width), height: canvasH })
  .resize({ width: W, height: canvasH, fit: 'contain', position: 'top', background: { r: 233, g: 243, b: 254, alpha: 1 } })
  .ensureAlpha()
  .raw()
  .toBuffer();

const diffPng = new PNG({ width: W, height: canvasH });
const mismatched = pixelmatch(refBuf, actBuf, diffPng.data, W, H === canvasH ? H : canvasH, {
  threshold: 0.14,
  includeAA: false,
});
const mismatchRatio = mismatched / (W * canvasH);
const matchPct = (1 - mismatchRatio) * 100;

// Save diff heatmap PNG
fs.writeFileSync(path.join(OUT_DIR, 'diff-ref-vs-actual.png'), PNG.sync.write(diffPng));

// Compute real windowed luminance SSIM (8x8 non-overlapping blocks, standard constants)
function computeSSIM(a, b, width, height) {
  const C1 = (0.01 * 255) ** 2;
  const C2 = (0.03 * 255) ** 2;
  const block = 8;
  let sumSSIM = 0;
  let blocks = 0;

  const lum = (buf, x, y) => {
    const i = (y * width + x) * 4;
    return 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
  };

  for (let by = 0; by + block <= height; by += block) {
    for (let bx = 0; bx + block <= width; bx += block) {
      let muX = 0, muY = 0;
      const n = block * block;
      for (let y = 0; y < block; y++) {
        for (let x = 0; x < block; x++) {
          muX += lum(a, bx + x, by + y);
          muY += lum(b, bx + x, by + y);
        }
      }
      muX /= n;
      muY /= n;
      let varX = 0, varY = 0, cov = 0;
      for (let y = 0; y < block; y++) {
        for (let x = 0; x < block; x++) {
          const dx = lum(a, bx + x, by + y) - muX;
          const dy = lum(b, bx + x, by + y) - muY;
          varX += dx * dx;
          varY += dy * dy;
          cov += dx * dy;
        }
      }
      varX /= n - 1;
      varY /= n - 1;
      cov /= n - 1;
      const ssim = ((2 * muX * muY + C1) * (2 * cov + C2)) / ((muX ** 2 + muY ** 2 + C1) * (varX + varY + C2));
      sumSSIM += ssim;
      blocks++;
    }
  }
  return sumSSIM / Math.max(1, blocks);
}

const ssim = computeSSIM(refBuf, actBuf, W, canvasH);

// Region-by-region SSIM breakdown
const regions = [
  { name: 'header', y0: 0, y1: 68 },
  { name: 'hero', y0: 68, y1: 476 },
  { name: 'calculator', y0: 476, y1: 868 },
  { name: 'plans', y0: 868, y1: 1380 },
  { name: 'scenarios', y0: 1380, y1: 1560 },
  { name: 'faq', y0: 1560, y1: 1842 },
  { name: 'footer', y0: 1842, y1: canvasH },
];

const regionScores = regions.map((reg) => {
  const yEnd = Math.min(canvasH, reg.y1);
  const rh = Math.max(8, yEnd - reg.y0);
  const subA = refBuf.subarray(reg.y0 * W * 4, (reg.y0 + rh) * W * 4);
  const subB = actBuf.subarray(reg.y0 * W * 4, (reg.y0 + rh) * W * 4);
  const rDiff = pixelmatch(subA, subB, undefined, W, rh, { threshold: 0.14, includeAA: false });
  return {
    region: reg.name,
    yRange: `${reg.y0}-${yEnd}`,
    ssim: Number(computeSSIM(subA, subB, W, rh).toFixed(4)),
    pixelMatchPct: Number(((1 - rDiff / (W * rh)) * 100).toFixed(2)),
  };
});

// Side-by-side composite PNG (Reference | Actual | Diff)
const gap = 16;
const sbsW = W * 3 + gap * 2;
const refPngBuf = await sharp(refBuf, { raw: { width: W, height: canvasH, channels: 4 } }).png().toBuffer();
const actPngBuf = await sharp(actBuf, { raw: { width: W, height: canvasH, channels: 4 } }).png().toBuffer();
const diffPngBuf = fs.readFileSync(path.join(OUT_DIR, 'diff-ref-vs-actual.png'));

await sharp({
  create: { width: sbsW, height: canvasH, channels: 4, background: { r: 24, g: 34, b: 56, alpha: 1 } },
})
  .composite([
    { input: refPngBuf, left: 0, top: 0 },
    { input: actPngBuf, left: W + gap, top: 0 },
    { input: diffPngBuf, left: (W + gap) * 2, top: 0 },
  ])
  .png()
  .toFile(path.join(OUT_DIR, 'compare-side-by-side.png'));

// 50% translucent overlay PNG (for manual alignment inspection)
const overlayRaw = Buffer.alloc(W * canvasH * 4);
for (let i = 0; i < W * canvasH * 4; i += 4) {
  overlayRaw[i] = Math.round((refBuf[i] + actBuf[i]) / 2);
  overlayRaw[i + 1] = Math.round((refBuf[i + 1] + actBuf[i + 1]) / 2);
  overlayRaw[i + 2] = Math.round((refBuf[i + 2] + actBuf[i + 2]) / 2);
  overlayRaw[i + 3] = 255;
}
await sharp(overlayRaw, { raw: { width: W, height: canvasH, channels: 4 } })
  .png()
  .toFile(path.join(OUT_DIR, 'compare-overlay-50.png'));

const summary = {
  reference: { path: 'design/reference/homepage-approved.png', width: W, height: H },
  actual: { path: 'screenshots/capture-ref-778.png', width: actMeta.width, height: actMeta.height },
  comparedHeight: canvasH,
  heightDeltaPx: actMeta.height - H,
  mismatchedPixels: mismatched,
  pixelMatchPct: Number(matchPct.toFixed(2)),
  ssim: Number(ssim.toFixed(4)),
  regions: regionScores,
};

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/visual-compare.json', JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
