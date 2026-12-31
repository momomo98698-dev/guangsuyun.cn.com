import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const OUT_DIR = path.resolve('public/images');
fs.mkdirSync(OUT_DIR, { recursive: true });

const BG_PATH = path.resolve('src/assets/hero/hero-sky-horizon.webp');
const LOGO_PATH = path.resolve('src/assets/logo/logo-mark.webp');

const PAGES = [
  {
    file: 'og-pillar.png',
    badge: '万字旗舰支柱指南 · JC-001',
    titleLine1: '流量计算与七款套餐',
    titleLine2: '选型完全指南',
    subtitle: '双向计费 · 倍率防重算 · 30天刷新 · 十二类场景演练',
  },
  {
    file: 'og-plans.png',
    badge: '核心枢纽 · 套餐总览',
    titleLine1: '光速云七款真实套餐',
    titleLine2: '横向参数对照中心',
    subtitle: '轻量B版 · 极速A版 · 流光C版 · 量子B版 · 无界A版 · 一次性 · 定制',
  },
  {
    file: 'og-guides.png',
    badge: '核心枢纽 · 专题指南',
    titleLine1: '使用指南与计费排障',
    titleLine2: '原创专题知识库',
    subtitle: '1 篇万字支柱 + 9 篇深度专题 · 零账号本地自查',
  },
  {
    file: 'og-billing.png',
    badge: '核心枢纽 · 账期规则',
    titleLine1: '月付、年付与一次性',
    titleLine2: '三大现金流模型详解',
    subtitle: '折算月均 ≠ 实际月付 · 总量池 ≠ 每月刷新 · 滚动 30 天',
  },
  {
    file: 'og-faq.png',
    badge: '核心枢纽 · 百科核对',
    titleLine1: '光速云常见问题百科',
    titleLine2: '计费、刷新与条款核对',
    subtitle: '五大主题高频答疑 · 区分核实事实与未实测边界',
  },
  {
    file: 'og-usage-table.png',
    badge: '专题指南 · 速查对照',
    titleLine1: '每日 1 GB 至 50 GB',
    titleLine2: '月用量对照表与自测法',
    subtitle: '30天 / 31天周期差异 · 贴线缓冲 · 三天与七天本地采样',
  },
  {
    file: 'og-cost-matrix.png',
    badge: '专题指南 · 成本演练',
    titleLine1: '1 至 3 年总成本推演',
    titleLine2: '年付、月付与一次性矩阵',
    subtitle: '满载理论单价 · 闲置月份反转 · 季节性动态换档',
  },
  {
    file: 'og-sitemap.png',
    badge: '全站导航 · 规范索引',
    titleLine1: 'HTML 网站地图',
    titleLine2: '全站 31 个规范页面索引',
    subtitle: '五大业务分组直达 · 同步 sitemap.xml 与本地全文检索',
  },
];

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const baseBg = await sharp(BG_PATH)
  .resize(1200, 630, { fit: 'cover', position: 'center' })
  .toBuffer();

const logoBuf = await sharp(LOGO_PATH)
  .resize(78, 48, { fit: 'contain' })
  .png()
  .toBuffer();

for (const item of PAGES) {
  const svg = `
  <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="scrim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#031433" stop-opacity="0.90" />
        <stop offset="58%" stop-color="#062052" stop-opacity="0.80" />
        <stop offset="100%" stop-color="#041538" stop-opacity="0.92" />
      </linearGradient>
      <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ffe8a6" />
        <stop offset="55%" stop-color="#f4c15d" />
        <stop offset="100%" stop-color="#d6982e" />
      </linearGradient>
      <radialGradient id="glow" cx="85%" cy="22%" r="48%">
        <stop offset="0%" stop-color="#3f8cff" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#3f8cff" stop-opacity="0" />
      </radialGradient>
    </defs>

    <rect width="1200" height="630" fill="url(#scrim)" />
    <rect width="1200" height="630" fill="url(#glow)" />

    <ellipse cx="970" cy="315" rx="280" ry="74" transform="rotate(-18 970 315)" fill="none" stroke="#f4c15d" stroke-opacity="0.28" stroke-width="3" />
    <ellipse cx="970" cy="315" rx="340" ry="96" transform="rotate(-18 970 315)" fill="none" stroke="#7ec4ff" stroke-opacity="0.22" stroke-width="2" />

    <rect x="36" y="36" width="1128" height="558" rx="24" fill="none" stroke="url(#goldGrad)" stroke-opacity="0.45" stroke-width="2" />

    <text x="172" y="96" font-family="PingFang SC, Hiragino Sans GB, STHeiti, sans-serif" font-size="30" font-weight="800" fill="#ffffff">光速云</text>
    <text x="172" y="122" font-family="PingFang SC, Hiragino Sans GB, STHeiti, sans-serif" font-size="16" font-weight="500" fill="#9bc2f2">guangsuyun.cn.com</text>

    <rect x="76" y="170" width="${Math.max(250, item.badge.length * 16 + 44)}" height="42" rx="21" fill="#f4c15d" fill-opacity="0.16" stroke="#f4c15d" stroke-opacity="0.65" stroke-width="1.5" />
    <text x="98" y="198" font-family="PingFang SC, Hiragino Sans GB, STHeiti, sans-serif" font-size="20" font-weight="700" fill="#ffe6a3">${escapeXml(item.badge)}</text>

    <text x="76" y="302" font-family="PingFang SC, Hiragino Sans GB, STHeiti, sans-serif" font-size="60" font-weight="900" fill="url(#goldGrad)">${escapeXml(item.titleLine1)}</text>
    <text x="76" y="382" font-family="PingFang SC, Hiragino Sans GB, STHeiti, sans-serif" font-size="60" font-weight="900" fill="#ffffff">${escapeXml(item.titleLine2)}</text>

    <rect x="76" y="422" width="140" height="5" rx="2.5" fill="url(#goldGrad)" />

    <text x="76" y="476" font-family="PingFang SC, Hiragino Sans GB, STHeiti, sans-serif" font-size="25" font-weight="500" fill="#d9e8ff">${escapeXml(item.subtitle)}</text>

    <text x="76" y="556" font-family="PingFang SC, Hiragino Sans GB, STHeiti, sans-serif" font-size="20" font-weight="600" fill="#90b6e8">算算用量，选对套餐 · 2026-12-27 已核实数据源 · 纯本地零上传计算</text>
    <text x="1124" y="556" text-anchor="end" font-family="PingFang SC, Hiragino Sans GB, STHeiti, sans-serif" font-size="18" font-weight="600" fill="#f4c15d">官方核实资料</text>
  </svg>`;

  const outPath = path.join(OUT_DIR, item.file);
  await sharp(baseBg)
    .composite([
      { input: Buffer.from(svg), top: 0, left: 0 },
      { input: logoBuf, top: 72, left: 76 },
    ])
    .png({ compressionLevel: 9 })
    .toFile(outPath);

  console.log(`[og] generated ${item.file}`);
}
