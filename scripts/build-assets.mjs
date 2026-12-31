import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const ARTIFACT_DIR = process.env.ASSET_SRC_DIR || '';
const REF_PNG = 'design/reference/homepage-approved.png';

const skySrc = path.join(ARTIFACT_DIR, 'hero_sky_horizon_1798640383180.jpg');
const cloudSrc = path.join(ARTIFACT_DIR, 'hero_glass_cloud_isolated_1798640382817.jpg');
const footerSrc = path.join(ARTIFACT_DIR, 'footer_cosmic_banner_1798640454393.jpg');

// 1. Optimize Hero Sky & Horizon Backdrop (keep full crisp 16:9 resolution)
if (skySrc && fs.existsSync(skySrc)) {
  await sharp(skySrc)
    .resize(1600, 900, { fit: 'cover' })
    .webp({ quality: 90 })
    .toFile('src/assets/hero/hero-sky-horizon.webp');

  await sharp(skySrc)
    .resize(1200, 630, { fit: 'cover', position: 'center' })
    .toFile('src/assets/hero/hero-sky-og-base.png');
  console.log('Built hero-sky-horizon.webp');
}

// 2. Extract Glass Cloud + Golden Orbital Rings with smooth optical alpha from pure black #000000
if (cloudSrc && fs.existsSync(cloudSrc)) {
  const { data, info } = await sharp(cloudSrc)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const out = Buffer.alloc(width * height * 4);

  for (let i = 0; i < width * height; i++) {
    const r = data[i * channels];
    const g = data[i * channels + 1];
    const b = data[i * channels + 2];

    const lumMax = Math.max(r, g, b);
    const lumMean = (r + g + b) / 3;
    const chroma = lumMax - Math.min(r, g, b);

    const signal = Math.max(lumMax, lumMean * 1.15, chroma * 1.05);
    let a = 0;
    if (signal > 12) {
      a = Math.min(1, Math.pow((signal - 12) / 145, 0.78));
    }
    if (b > 95 && b > r * 1.3) {
      a = Math.min(1, Math.max(a, (b - 45) / 130));
    }

    const inv = a > 0.08 ? Math.min(1.55, 1 / Math.max(a, 0.65)) : 1;
    out[i * 4] = Math.min(255, Math.round(r * inv));
    out[i * 4 + 1] = Math.min(255, Math.round(g * inv));
    out[i * 4 + 2] = Math.min(255, Math.round(b * inv));
    out[i * 4 + 3] = Math.round(a * 255);
  }

  const rawBuf = await sharp(out, { raw: { width, height, channels: 4 } })
    .trim({ threshold: 10 })
    .extend({ top: 14, bottom: 14, left: 14, right: 14, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize({ width: 920, withoutEnlargement: true })
    .png()
    .toBuffer();

  await sharp(rawBuf).webp({ quality: 92, alphaQuality: 96 }).toFile('src/assets/cloud/hero-glass-cloud.webp');
  await sharp(rawBuf).toFile('src/assets/cloud/hero-glass-cloud.png');

  const cloudMeta = await sharp(rawBuf).metadata();
  const rw = cloudMeta.width;
  const rh = Math.round(cloudMeta.height * 0.56);
  const flipped = await sharp(rawBuf)
    .flip()
    .resize(rw, rh, { fit: 'cover', position: 'top' })
    .blur(2.2)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let y = 0; y < flipped.info.height; y++) {
    const fade = Math.pow(Math.max(0, 1 - y / flipped.info.height), 1.65) * 0.7;
    for (let x = 0; x < flipped.info.width; x++) {
      const idx = (y * flipped.info.width + x) * 4;
      flipped.data[idx + 3] = Math.round(flipped.data[idx + 3] * fade);
    }
  }
  await sharp(flipped.data, { raw: flipped.info })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile('src/assets/cloud/hero-cloud-reflection.webp');

  console.log('Built hero-glass-cloud.webp, .png & hero-cloud-reflection.webp', cloudMeta.width, cloudMeta.height);
}

// 3. Footer Cosmic Wave Banner from dedicated zero-text AI artwork
if (footerSrc && fs.existsSync(footerSrc)) {
  // Crop the center sweeping wave band cleanly and save
  const meta = await sharp(footerSrc).metadata();
  const w = meta.width;
  const h = meta.height;
  // Detect top ice-blue border extent vs navy wave for best framing
  const raw = await sharp(footerSrc).raw().toBuffer({ resolveWithObject: true });
  let topY = 0;
  for (let y = 0; y < h; y++) {
    let darkCount = 0;
    for (let x = 0; x < w; x += 4) {
      const i = (y * w + x) * raw.info.channels;
      if (raw.data[i] + raw.data[i + 1] + raw.data[i + 2] < 240) darkCount++;
    }
    if (darkCount > 10) {
      topY = Math.max(0, y - 24);
      break;
    }
  }
  const cropH = Math.min(h - topY, Math.round(w * 0.28));
  // Make sure pale ice-blue top transitions smoothly to transparent alpha!
  const cropped = await sharp(footerSrc)
    .extract({ left: 0, top: topY, width: w, height: cropH })
    .resize(1600, Math.round((cropH / w) * 1600))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const cw = cropped.info.width, ch = cropped.info.height, cc = cropped.info.channels;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * cc;
      const r = cropped.data[i], g = cropped.data[i + 1], b = cropped.data[i + 2];
      // Top pale ice-blue background -> transparent
      if (y < ch * 0.45 && r > 185 && g > 205 && b > 220 && b >= r - 8) {
        const lum = (r + g + b) / 3;
        const a = lum > 220 ? 0 : Math.max(0, Math.min(1, (220 - lum) / 45));
        cropped.data[i + 3] = Math.round(a * 255);
      }
    }
  }
  await sharp(cropped.data, { raw: { width: cw, height: ch, channels: 4 } })
    .webp({ quality: 92, alphaQuality: 95 })
    .toFile('src/assets/backgrounds/footer-wave-bg.webp');
  await sharp(cropped.data, { raw: { width: cw, height: ch, channels: 4 } })
    .png()
    .toFile('src/assets/backgrounds/footer-wave-bg.png');
  console.log('Built footer-wave-bg.webp', cw, 'x', ch, 'topY:', topY);
}

// 4. Helper: extract icon with smooth border flood-fill alpha matte from approved lossless PNG
async function extractCleanIcon(crop, outName, mode = 'light', scale = 3) {
  const cropped = await sharp(REF_PNG)
    .extract(crop)
    .resize(crop.width * scale, crop.height * scale, { kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = cropped.info;
  const d = cropped.data;

  const sample = [];
  for (let x = 0; x < width; x += 2) {
    for (const y of [0, 1, height - 2, height - 1]) {
      const i = (y * width + x) * channels;
      sample.push([d[i], d[i + 1], d[i + 2]]);
    }
  }
  for (let y = 0; y < height; y += 2) {
    for (const x of [0, 1, width - 2, width - 1]) {
      const i = (y * width + x) * channels;
      sample.push([d[i], d[i + 1], d[i + 2]]);
    }
  }
  const med = [0, 1, 2].map((c) => {
    const arr = sample.map((s) => s[c]).sort((a, b) => a - b);
    return arr[Math.floor(arr.length / 2)];
  });

  function colorDist(i) {
    return Math.hypot(d[i] - med[0], d[i + 1] - med[1], d[i + 2] - med[2]);
  }

  const visited = new Uint8Array(width * height);
  const bgProb = new Float32Array(width * height);
  const queue = new Int32Array(width * height * 2);
  let head = 0, tail = 0;

  const hardThresh = mode === 'dark' ? 28 : 26;
  const softThresh = mode === 'dark' ? 68 : 60;

  function push(x, y) {
    const p = y * width + x;
    if (visited[p]) return;
    const dist = colorDist(p * channels);
    if (dist < softThresh) {
      visited[p] = 1;
      bgProb[p] = dist <= hardThresh ? 1 : 1 - (dist - hardThresh) / (softThresh - hardThresh);
      queue[tail++] = p;
    }
  }

  for (let x = 0; x < width; x++) { push(x, 0); push(x, height - 1); }
  for (let y = 0; y < height; y++) { push(0, y); push(width - 1, y); }

  while (head < tail) {
    const p = queue[head++];
    if (bgProb[p] < 0.22) continue;
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0) push(x - 1, y);
    if (x < width - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < height - 1) push(x, y + 1);
  }

  const alphaOut = new Float32Array(width * height);
  for (let p = 0; p < width * height; p++) alphaOut[p] = 1 - bgProb[p];

  const outBuf = Buffer.from(d);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      let a = alphaOut[p];
      if (a > 0 && a < 1) {
        let sum = a * 2, cnt = 2;
        if (x > 0) { sum += alphaOut[p - 1]; cnt++; }
        if (x < width - 1) { sum += alphaOut[p + 1]; cnt++; }
        if (y > 0) { sum += alphaOut[p - width]; cnt++; }
        if (y < height - 1) { sum += alphaOut[p + width]; cnt++; }
        a = sum / cnt;
      }
      outBuf[p * 4 + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
    }
  }

  const trimmed = await sharp(outBuf, { raw: { width, height, channels: 4 } })
    .trim({ threshold: 10 })
    .png()
    .toBuffer();

  await sharp(trimmed).webp({ quality: 95, alphaQuality: 98 }).toFile(`src/assets/${outName}.webp`);
  await sharp(trimmed).toFile(`src/assets/${outName}.png`);
  const m = await sharp(trimmed).metadata();
  console.log(`Extracted ${outName}: ${m.width}x${m.height}`);
}

await extractCleanIcon({ left: 26, top: 8, width: 74, height: 50 }, 'logo/logo-mark', 'dark', 4);
await sharp('src/assets/logo/logo-mark.png').resize(240, 160, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toFile('public/images/logo-mark.png');

await extractCleanIcon({ left: 82, top: 1410, width: 122, height: 88 }, 'icons/scenario-light', 'light', 3);
await extractCleanIcon({ left: 338, top: 1400, width: 106, height: 102 }, 'icons/scenario-daily', 'light', 3);
await extractCleanIcon({ left: 586, top: 1400, width: 106, height: 102 }, 'icons/scenario-heavy', 'light', 3);

// 5. Generate clean OG share cover (1200x630)
if (fs.existsSync('src/assets/hero/hero-sky-og-base.png') && fs.existsSync('src/assets/cloud/hero-glass-cloud.png')) {
  const cloudOg = await sharp('src/assets/cloud/hero-glass-cloud.png')
    .resize({ width: 640 })
    .toBuffer();

  const svgOverlay = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="leftVig" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#02102d" stop-opacity="0.72"/>
        <stop offset="52%" stop-color="#02102d" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#02102d" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="goldText" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fff2c2"/>
        <stop offset="48%" stop-color="#f4c15d"/>
        <stop offset="100%" stop-color="#d89b32"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#leftVig)"/>
    <text x="86" y="270" font-family="PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif" font-size="112" font-weight="900" fill="url(#goldText)" letter-spacing="8">光速云</text>
    <text x="90" y="346" font-family="PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif" font-size="40" font-weight="600" fill="#eef5ff" letter-spacing="4">算算用量，选对套餐</text>
    <rect x="90" y="394" width="330" height="58" rx="14" fill="rgba(7,91,222,0.34)" stroke="#f4c15d" stroke-width="2"/>
    <text x="255" y="432" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="25" font-weight="700" fill="#ffe6a3">guangsuyun.cn.com</text>
    <text x="90" y="514" font-family="PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif" font-size="24" fill="#c7dcfa">智能流量计算器 · 七款已核实套餐 · 官方站长联系 @XXFF555333</text>
  </svg>`);

  await sharp('src/assets/hero/hero-sky-og-base.png')
    .composite([
      { input: cloudOg, left: 540, top: 82 },
      { input: svgOverlay, left: 0, top: 0 },
    ])
    .png({ compressionLevel: 9 })
    .toFile('public/images/og-cover.png');
  console.log('Built public/images/og-cover.png');
}

// 6. Generate crisp scalable vector favicon.svg & logo-mark.svg
const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 64" width="96" height="64" fill="none">
  <defs>
    <linearGradient id="cloudGrad" x1="18" y1="10" x2="74" y2="54" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38b6ff"/>
      <stop offset="48%" stop-color="#0d63eb"/>
      <stop offset="100%" stop-color="#072b78"/>
    </linearGradient>
    <linearGradient id="goldRing" x1="8" y1="46" x2="88" y2="18" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#d89b32"/>
      <stop offset="45%" stop-color="#ffe6a3"/>
      <stop offset="100%" stop-color="#f4c15d"/>
    </linearGradient>
  </defs>
  <ellipse cx="48" cy="34" rx="40" ry="12" transform="rotate(-17 48 34)" stroke="url(#goldRing)" stroke-width="3.2" opacity="0.65"/>
  <path d="M28 49h40c9 0 16-6.3 16-14.2 0-7.2-5.7-13.2-13.2-14.1C68.6 12.6 60.4 7 50.6 7 39.7 7 30.6 14 28.1 23.6 20 24.4 13.5 30.3 13.5 37.5 13.5 44.1 19.9 49 28 49Z" fill="url(#cloudGrad)" stroke="#70d1ff" stroke-width="1.8"/>
  <path d="M84 22c3.5 1.8 4.4 5.2-1 9.5-7.4 5.9-22.5 12-38.5 14.3-17.2 2.4-30.2.8-32.7-3.4" stroke="url(#goldRing)" stroke-width="3.6" stroke-linecap="round"/>
</svg>`;
fs.writeFileSync('src/assets/logo/logo-mark.svg', logoSvg);
fs.writeFileSync('public/favicon.svg', logoSvg);
console.log('Built logo-mark.svg and public/favicon.svg');
