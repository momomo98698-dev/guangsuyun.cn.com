import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DIST_DIR = path.resolve(process.env.V43_DIR || 'dist-production');
const BASE_URL = 'https://guangsuyun.cn.com';

const TIER_RULES = [
  { match: (r) => r === '/', tier: 'home', minHan: 0, label: '首页交互工具+落地页' },
  { match: (r) => r === '/guide/traffic-selection-pillar/', tier: 'pillar', minHan: 10000, label: '万字旗舰支柱页' },
  { match: (r) => ['/plans/', '/guides/', '/faq/', '/billing/'].includes(r), tier: 'hub', minHan: 2200, label: 'S/A核心枢纽页' },
  { match: (r) => r.startsWith('/guides/'), tier: 'guide', minHan: 900, label: '专题指南/排障页' },
  { match: (r) => r.startsWith('/recommend/') || r.startsWith('/prices/'), tier: 'filter', minHan: 550, label: '细分筛选页' },
  { match: (r) => r.startsWith('/plans/'), tier: 'entity', minHan: 500, label: '套餐实体详情页' },
  { match: (r) => ['/privacy/', '/contact/', '/sitemap/'].includes(r), tier: 'utility', minHan: 0, label: '系统说明页' },
];

const NOINDEX_ROUTES = new Set(['/search/']);

function collectPages(dir, base = '') {
  const list = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.posix.join(base, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'pagefind') continue;
      list.push(...collectPages(full, rel));
    } else if (entry.name === 'index.html') {
      const route = base === '' ? '/' : `/${base}/`;
      if (NOINDEX_ROUTES.has(route)) continue;
      list.push({ file: full, route });
    }
  }
  return list.sort((a, b) => a.route.localeCompare(b.route));
}

const stripTags = (s) =>
  s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();

const countHan = (s) => (s.match(/[\u4e00-\u9fff]/g) || []).length;

function getBodyContentHtml(html) {
  let body = html.replace(/<head[\s\S]*?<\/head>/gi, '');
  body = body
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<aside[\s\S]*?<\/aside>/gi, '')
    .replace(/<div class="mobile-quick-bar"[\s\S]*?<\/div>/gi, '')
    .replace(/<section class="sources-box"[\s\S]*?<\/section>/gi, '')
    .replace(/<section class="related-links-box"[\s\S]*?<\/section>/gi, '');
  return body;
}

function getEffectiveProseHtml(html) {
  return getBodyContentHtml(html)
    .replace(/<table[\s\S]*?<\/table>/gi, '')
    .replace(/<code[\s\S]*?<\/code>/gi, '')
    .replace(/<pre[\s\S]*?<\/pre>/gi, '')
    .replace(/<section class="subpage-faq"[\s\S]*?<\/section>/gi, '')
    .replace(/<div class="subpage-meta"[\s\S]*?<\/div>/gi, '');
}

function extractParagraphs(proseHtml) {
  const blocks = [...proseHtml.matchAll(/<(?:p|li)[^>]*>([\s\S]*?)<\/(?:p|li)>/gi)];
  return blocks
    .map((m) => stripTags(m[1]))
    .filter((t) => countHan(t) >= 18); // substantive paragraphs only
}

function build5Grams(text) {
  const hanOnly = (text.match(/[\u4e00-\u9fff]/g) || []).join('');
  const grams = new Set();
  for (let i = 0; i + 5 <= hanOnly.length; i++) {
    grams.add(hanOnly.slice(i, i + 5));
  }
  return grams;
}

function jaccard(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  const small = a.size <= b.size ? a : b;
  const large = a.size <= b.size ? b : a;
  for (const g of small) {
    if (large.has(g)) inter++;
  }
  return inter / (a.size + b.size - inter);
}

const csvEscape = (v) => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const rawPages = collectPages(DIST_DIR);
const routeSet = new Set(rawPages.map((p) => p.route));

const pageData = [];
const allTitleMap = new Map();
const allDescMap = new Map();
const paragraphOwnerMap = new Map();
const duplicateParagraphs = [];
const linkEdges = [];
const answerRegistry = [];

for (let idx = 0; idx < rawPages.length; idx++) {
  const { file, route } = rawPages[idx];
  const html = fs.readFileSync(file, 'utf8');
  const rule = TIER_RULES.find((r) => r.match(route)) || { tier: 'other', minHan: 0, label: '其他页' };

  const title = stripTags((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const desc = ((html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || '').trim();
  const canonical = ((html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i) || [])[1] || '').trim();
  const h1 = stripTags((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
  const h2List = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => stripTags(m[1]));
  const dupH2Count = h2List.length - new Set(h2List).size;

  const visibleTextAll = stripTags(html.replace(/<head[\s\S]*?<\/head>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, ''));
  const unparsedBold = (visibleTextAll.match(/\*\*[^*\s]/g) || []).length;

  const proseHtml = getEffectiveProseHtml(html);
  const proseText = stripTags(proseHtml);
  const hanChars = countHan(proseText);
  const paragraphs = extractParagraphs(proseHtml);
  const grams = build5Grams(proseText);

  for (const p of paragraphs) {
    const norm = p.replace(/[\s，。；：、！？“”‘’（）()—·\-]/g, '');
    const hash = crypto.createHash('sha1').update(norm).digest('hex').slice(0, 12);
    if (paragraphOwnerMap.has(hash)) {
      const prev = paragraphOwnerMap.get(hash);
      if (prev !== route) {
        duplicateParagraphs.push({ hash, routes: [prev, route], snippet: p.slice(0, 60) });
      }
    } else {
      paragraphOwnerMap.set(hash, route);
    }
  }

  // Extract internal links from full HTML
  const anchors = [...html.matchAll(/<a\s+([^>]*href="([^"]+)"[^>]*)>([\s\S]*?)<\/a>/gi)];
  const outLinks = [];
  const deadLinks = [];
  for (const m of anchors) {
    const href = m[2];
    const anchorText = stripTags(m[3]).slice(0, 50);
    if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:') || href.startsWith('#')) {
      continue;
    }
    const cleanTarget = href.split('#')[0].split('?')[0] || '/';
    if (cleanTarget === '/sitemap.xml' || cleanTarget === '/robots.txt') {
      if (!fs.existsSync(path.join(DIST_DIR, cleanTarget.slice(1)))) {
        deadLinks.push({ from: route, to: href });
      }
      continue;
    }
    const normalized = cleanTarget.endsWith('/') || cleanTarget.endsWith('.html') ? cleanTarget : `${cleanTarget}/`;
    if (normalized === '/404.html' || NOINDEX_ROUTES.has(normalized)) continue;
    outLinks.push(normalized);
    linkEdges.push({ from: route, to: normalized, anchor: anchorText });
    if (!routeSet.has(normalized)) {
      deadLinks.push({ from: route, to: href });
    }
  }

  // Check FAQPage JSON-LD vs visible summary verbatim sync
  let faqMismatch = 0;
  let faqCount = 0;
  const ldMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  for (const ldm of ldMatches) {
    const parsed = JSON.parse(ldm[1]);
    const graph = parsed['@graph'] || [];
    const faqNode = graph.find((n) => n['@type'] === 'FAQPage');
    if (faqNode?.mainEntity) {
      const schemaQs = faqNode.mainEntity.map((q) => q.name.trim());
      const domQs = [...html.matchAll(/<details\s+class="faq-item"[^>]*>\s*<summary>\s*<span>([^<]+)<\/span>/gi)].map((m) => stripTags(m[1]));
      faqCount = schemaQs.length;
      if (schemaQs.length !== domQs.length || !schemaQs.every((q, i) => q === domQs[i])) {
        faqMismatch++;
      }
      faqNode.mainEntity.forEach((q, qi) => {
        answerRegistry.push({
          answerId: `ANS-${String(idx + 1).padStart(3, '0')}-${qi + 1}`,
          url: route,
          canonicalUrl: canonical,
          question: q.name,
          shortAnswer: q.acceptedAnswer?.text || '',
          verifiedOn: '2026-12-27',
        });
      });
    }
  }

  // Check constant-only columns on multi-row tables (rows >= 3)
  const constantColTables = [];
  const tables = [...html.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/gi)];
  for (const tm of tables) {
    const tbody = (tm[1].match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i) || [])[1] || '';
    const rows = [...tbody.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].filter((r) => !r[0].includes('plan-detail-row'));
    if (rows.length >= 3) {
      const matrix = rows.map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => stripTags(c[1])));
      const cols = Math.max(...matrix.map((r) => r.length));
      for (let c = 0; c < cols; c++) {
        const vals = matrix.map((r) => r[c] || '');
        if (vals.every((v) => v !== '' && v === vals[0])) {
          constantColTables.push({ route, colIndex: c, repeatedValue: vals[0] });
        }
      }
    }
  }

  allTitleMap.set(title, [...(allTitleMap.get(title) || []), route]);
  allDescMap.set(desc, [...(allDescMap.get(desc) || []), route]);

  pageData.push({
    pageId: `P-${String(idx + 1).padStart(3, '0')}`,
    route,
    canonical,
    tier: rule.tier,
    tierLabel: rule.label,
    minHan: rule.minHan,
    hanChars,
    meetsFloor: hanChars >= rule.minHan,
    title,
    titleLen: [...title].length,
    descLen: [...desc].length,
    h1,
    dupH2Count,
    unparsedBold,
    paragraphCount: paragraphs.length,
    grams,
    outLinks: [...new Set(outLinks)],
    deadLinks,
    faqCount,
    faqMismatch,
    constantColTables,
  });
}

// Compute all-pairs Chinese 5-gram Jaccard similarity
const highSimPairs = [];
let maxSim = 0;
for (let i = 0; i < pageData.length; i++) {
  for (let j = i + 1; j < pageData.length; j++) {
    const a = pageData[i];
    const b = pageData[j];
    if (a.hanChars < 100 || b.hanChars < 100) continue;
    const sim = jaccard(a.grams, b.grams);
    if (sim > maxSim) maxSim = sim;
    if (sim >= 0.8) {
      highSimPairs.push({ a: a.route, b: b.route, jaccard: Number(sim.toFixed(4)) });
    }
  }
}

// BFS click depth from '/'
const adj = new Map();
const inLinksMap = new Map();
for (const p of pageData) {
  adj.set(p.route, p.outLinks);
  inLinksMap.set(p.route, 0);
}
for (const edge of linkEdges) {
  if (edge.from !== edge.to && inLinksMap.has(edge.to)) {
    inLinksMap.set(edge.to, inLinksMap.get(edge.to) + 1);
  }
}

const depthMap = new Map([['/', 0]]);
const queue = ['/'];
while (queue.length) {
  const cur = queue.shift();
  const d = depthMap.get(cur);
  for (const nxt of adj.get(cur) || []) {
    if (!depthMap.has(nxt) && routeSet.has(nxt)) {
      depthMap.set(nxt, d + 1);
      queue.push(nxt);
    }
  }
}

const maxDepth = Math.max(...pageData.map((p) => depthMap.get(p.route) ?? 999));
const unreachable = pageData.filter((p) => !depthMap.has(p.route)).map((p) => p.route);
const orphans = pageData.filter((p) => p.route !== '/' && (inLinksMap.get(p.route) || 0) === 0).map((p) => p.route);
const dupTitles = [...allTitleMap.entries()].filter(([, arr]) => arr.length > 1);
const dupDescs = [...allDescMap.entries()].filter(([, arr]) => arr.length > 1);
const overLongTitles = pageData.filter((p) => p.titleLen > 65);
const totalDeadLinks = pageData.reduce((s, p) => s + p.deadLinks.length, 0);
const totalUnparsedBold = pageData.reduce((s, p) => s + p.unparsedBold, 0);
const totalDupH2 = pageData.reduce((s, p) => s + p.dupH2Count, 0);
const totalFaqMismatch = pageData.reduce((s, p) => s + p.faqMismatch, 0);
const totalConstantCols = pageData.reduce((s, p) => s + p.constantColTables.length, 0);
const belowFloor = pageData.filter((p) => !p.meetsFloor);

// Tier summary stats (min / median / max Han chars)
const tierStats = {};
for (const p of pageData) {
  if (!tierStats[p.tier]) tierStats[p.tier] = [];
  tierStats[p.tier].push(p.hanChars);
}
const tierSummary = Object.entries(tierStats).map(([tier, arr]) => {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = sorted[Math.floor(sorted.length / 2)];
  return { tier, count: sorted.length, minHan: sorted[0], medianHan: mid, maxHan: sorted[sorted.length - 1] };
});

// ---- Write ALL 10 required V4.3 reports ----
const auditCsv = [
  'pageId,route,tier,hanChars,minHan,meetsFloor,titleLen,descLen,clickDepth,inboundLinks,outboundLinks,faqCount,status',
  ...pageData.map((p) =>
    [
      p.pageId, p.route, p.tier, p.hanChars, p.minHan, p.meetsFloor,
      p.titleLen, p.descLen, depthMap.get(p.route) ?? -1, inLinksMap.get(p.route) || 0,
      p.outLinks.length, p.faqCount, p.meetsFloor && p.faqMismatch === 0 && p.deadLinks.length === 0 ? 'PASS' : 'FAIL',
    ].map(csvEscape).join(',')
  ),
].join('\n') + '\n';
fs.writeFileSync('PAGE-AUDIT.csv', auditCsv);

const depthJson = {
  generatedOn: '2026-12-30',
  totalIndexablePages: pageData.length,
  maxClickDepth: maxDepth,
  unreachablePages: unreachable,
  orphanPages: orphans,
  tierSummary,
  pages: pageData.map((p) => ({
    pageId: p.pageId,
    route: p.route,
    tier: p.tier,
    clickDepth: depthMap.get(p.route) ?? -1,
    hanChars: p.hanChars,
    minHan: p.minHan,
    meetsFloor: p.meetsFloor,
  })),
};
fs.writeFileSync('PAGE-DEPTH-MANIFEST.json', JSON.stringify(depthJson, null, 2));
fs.writeFileSync(
  'PAGE-DEPTH-MANIFEST.csv',
  ['pageId,route,tier,clickDepth,hanChars,minHan,meetsFloor', ...depthJson.pages.map((p) => `${p.pageId},${p.route},${p.tier},${p.clickDepth},${p.hanChars},${p.minHan},${p.meetsFloor}`)].join('\n') + '\n'
);

fs.writeFileSync(
  'PAGE-DECISIONS.csv',
  [
    'decisionId,pageId,route,protectionLevel,primaryAction,reason,status',
    ...pageData.map((p, i) =>
      [
        `DEC-${String(i + 1).padStart(3, '0')}`,
        p.pageId,
        p.route,
        p.route === '/' ? 'L0' : 'LX',
        p.route === '/' ? 'KEEP' : 'CREATE',
        p.route === '/' ? '保留用户确认主视觉并新增紧凑页脚导航目录' : `按 V4.3 分组底线（>=${p.minHan} 字）原创建设`,
        p.meetsFloor ? 'PASS' : 'FAIL',
      ].map(csvEscape).join(',')
    ),
  ].join('\n') + '\n'
);

fs.writeFileSync(
  'CONTENT-FINGERPRINTS.json',
  JSON.stringify(
    {
      generatedOn: '2026-12-30',
      crossPageDuplicateParagraphs: duplicateParagraphs.length,
      duplicateSamples: duplicateParagraphs.slice(0, 20),
      highSimilarityPairsGE080: highSimPairs.length,
      max5GramJaccard: Number(maxSim.toFixed(4)),
      highSimPairs,
    },
    null,
    2
  )
);

fs.writeFileSync(
  'CONTENT-QUALITY-REPORT.csv',
  [
    'pageId,route,tier,hanChars,paragraphCount,unparsedBold,dupH2Count,faqMismatch,constantCols,status',
    ...pageData.map((p) =>
      [
        p.pageId, p.route, p.tier, p.hanChars, p.paragraphCount,
        p.unparsedBold, p.dupH2Count, p.faqMismatch, p.constantColTables.length,
        p.meetsFloor && p.unparsedBold === 0 && p.dupH2Count === 0 && p.faqMismatch === 0 && p.constantColTables.length === 0 ? 'PASS' : 'FAIL',
      ].map(csvEscape).join(',')
    ),
  ].join('\n') + '\n'
);

fs.writeFileSync(
  'CONTENT-GAP-REPORT.csv',
  [
    'gapId,route,tier,hanChars,minHan,shortfall,externalGapStatus,notes',
    ...pageData.map((p, i) =>
      [
        `GAP-${String(i + 1).padStart(3, '0')}`,
        p.route,
        p.tier,
        p.hanChars,
        p.minHan,
        Math.max(0, p.minHan - p.hanChars),
        'NOT_RUN',
        p.meetsFloor ? '本地正文达标；实测速度与分市场排名待授权' : `低于底线，需补充 ${p.minHan - p.hanChars} 字`,
      ].map(csvEscape).join(',')
    ),
  ].join('\n') + '\n'
);

fs.writeFileSync(
  'INTERNAL-LINK-GRAPH.json',
  JSON.stringify(
    {
      generatedOn: '2026-12-30',
      totalNodes: pageData.length,
      totalEdges: linkEdges.length,
      deadLinks: totalDeadLinks,
      orphanPages: orphans,
      unreachablePages: unreachable,
      maxClickDepth: maxDepth,
      nodes: pageData.map((p) => ({ route: p.route, inDegree: inLinksMap.get(p.route) || 0, outDegree: p.outLinks.length, depth: depthMap.get(p.route) ?? -1 })),
      edges: linkEdges,
    },
    null,
    2
  )
);

const pillarIn = linkEdges.filter((e) => e.to === '/guide/traffic-selection-pillar/');
const pillarOut = linkEdges.filter((e) => e.from === '/guide/traffic-selection-pillar/');
const pillarReport = {
  pillarUrl: '/guide/traffic-selection-pillar/',
  hanChars: pageData.find((p) => p.route === '/guide/traffic-selection-pillar/')?.hanChars ?? 0,
  minRequired: 10000,
  inboundEdgeCount: pillarIn.length,
  outboundEdgeCount: pillarOut.length,
  uniqueInboundPages: [...new Set(pillarIn.map((e) => e.from))].length,
  uniqueOutboundPages: [...new Set(pillarOut.map((e) => e.to))].length,
};
fs.writeFileSync('PILLAR-LINK-REPORT.json', JSON.stringify(pillarReport, null, 2));
fs.writeFileSync(
  'PILLAR-LINK-REPORT.csv',
  'pillarUrl,hanChars,minRequired,inboundEdgeCount,outboundEdgeCount,uniqueInboundPages,uniqueOutboundPages\n' +
    `${pillarReport.pillarUrl},${pillarReport.hanChars},${pillarReport.minRequired},${pillarReport.inboundEdgeCount},${pillarReport.outboundEdgeCount},${pillarReport.uniqueInboundPages},${pillarReport.uniqueOutboundPages}\n`
);

fs.writeFileSync(
  'ANSWER-REGISTRY.json',
  JSON.stringify({ generatedOn: '2026-12-30', totalAnswers: answerRegistry.length, answers: answerRegistry }, null, 2)
);

const gates = {
  totalPages: pageData.length,
  belowFloorCount: belowFloor.length,
  belowFloor: belowFloor.map((p) => ({ route: p.route, tier: p.tier, hanChars: p.hanChars, minHan: p.minHan })),
  crossPageDuplicateParagraphs: duplicateParagraphs.length,
  highSimilarityPairsGE080: highSimPairs.length,
  max5GramJaccard: Number(maxSim.toFixed(4)),
  overLongTitles: overLongTitles.length,
  duplicateTitles: dupTitles.length,
  duplicateDescriptions: dupDescs.length,
  unparsedBold: totalUnparsedBold,
  dupH2Count: totalDupH2,
  faqMismatch: totalFaqMismatch,
  deadLinks: totalDeadLinks,
  orphanPages: orphans.length,
  maxClickDepth: maxDepth,
  unreachablePages: unreachable.length,
  constantColTables: totalConstantCols,
};

const seoJson = { generatedOn: '2026-12-30', gates, tierSummary, duplicateParagraphSamples: duplicateParagraphs.slice(0, 10), highSimPairs };
fs.writeFileSync('SEO-AUDIT.json', JSON.stringify(seoJson, null, 2));

console.log(JSON.stringify(seoJson, null, 2));

const failed =
  gates.belowFloorCount > 0 ||
  gates.crossPageDuplicateParagraphs > 0 ||
  gates.highSimilarityPairsGE080 > 0 ||
  gates.overLongTitles > 0 ||
  gates.duplicateTitles > 0 ||
  gates.duplicateDescriptions > 0 ||
  gates.unparsedBold > 0 ||
  gates.dupH2Count > 0 ||
  gates.faqMismatch > 0 ||
  gates.deadLinks > 0 ||
  gates.orphanPages > 0 ||
  gates.maxClickDepth > 1 ||
  gates.unreachablePages > 0 ||
  gates.constantColTables > 0;

if (failed) {
  console.error('\n[v43:audit] FAIL — hard gate violations found (see JSON above).');
  process.exit(1);
}
console.log('\n[v43:audit] PASS — ALL V4.3-Strict hard gates satisfied!');
