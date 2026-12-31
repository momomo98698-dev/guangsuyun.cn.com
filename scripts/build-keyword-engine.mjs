import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const OUT_DIR = path.resolve('private/reports');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SITE_ID = 'guangsuyun-landing';
const BRAND_ID = 'JC-001';
const OWNER_DOMAIN = 'guangsuyun.cn.com';

// Strictly grounded domain dimensions (NO random chars, NO sequence IDs, NO other brands!)
const personas = [
  '个人用户', '办公族', '程序员', '设计师', '研究生', '留学生', '跨境电商',
  '远程办公', '自媒体', '影音党', '轻度用户', '日常用户', '重度用户',
  '备用用户', '出差党', '多设备用户', '家庭用户', '纯新用户', '预算党', '长期用户',
  '短期体验', '独立站卖家', '外贸从业者', '剪辑师', '开发者', '学生党',
];

const devices = [
  'iPhone', 'Android', 'Windows10', 'Windows11', 'macOS', 'iPad',
  '软路由', '家用路由器', '台式机', '笔记本', '双设备', '三设备', '多端同时在线',
  '手机电脑共用', '蜂窝网络', '宽带WiFi', '平板电脑', '旧版系统', '桌面端', '移动端',
];

const scenarios = [
  '日常浏览', '邮件收发', '查外文资料', '网页办公', '高清视频', '1080P追剧',
  '4K流媒体', '文档同步', '网盘上传', '代码拉取', '镜像更新', '远程桌面',
  '线上会议', 'AI文字对话', '社媒运营', '短期旅行', '寒暑假使用', '周末娱乐',
  '主线备用', '夜间使用', '晚高峰', '跨国协作', '素材传输', '课程学习',
  '直播辅助', '内网访问', '店铺运营', '播客音频',
];

const quotas = [
  '69GB', '168GB', '268GB', '568GB', '938GB', '247GB总量', '500GB参考',
  '每天1GB', '每天2GB', '每天3GB', '每天5GB', '每天8GB', '每天10GB', '每天15GB',
  '每天18GB', '每天20GB', '每天30GB', '每月50GB', '每月100GB', '每月150GB',
  '每月200GB', '每月300GB', '每月500GB', '每月600GB', '每月800GB', '超过938GB',
  '1TB以上', '不到69GB',
];

const budgets = [
  '8.25元折算', '99元年付', '25元月付', '34元月付', '68元月付', '138元月付',
  '147元一次性', '680元展示价', '35元以内', '50元以内', '60元以上', '100元以内',
  '一年99元', '一年300元', '一年408元', '低预算', '中等预算', '高额度预算',
  '首付现金', '折算月均', '单月门槛', '全年总支出',
];

const billingCycles = [
  '月付', '年付', '一次性', '定制询价', '每30天刷新', '购买日起算',
  '自然月1日', '不结转', '一次付清', '不参加打折', '按总量扣减', '用完为止',
  '续费规则', '账期错位', '周期重置', '弹性升档', '按需降档', '首月校准',
];

const techConcepts = [
  'IEPL', 'IPLC', '1倍计费', '2倍倍率', '流量倍率', '已计费口径',
  '实际传输量', '双向计费', '上行计费', '协议封装开销', '并发公网IP',
  '设备数量限制', '账号共享边界', '规则分流', '全局代理', '透明代理',
  '系统时间校准', '端口冲突', '后台偷跑', '标称峰值2.5Gbps', '原生家宽IP',
  '静态纯净IP', 'TLS握手', 'DNS缓存', '本地计算',
];

const entities = [
  '光速云', 'GuangSuCloud', '光速云官网', '光速云套餐', '光速云价格',
  '光速云流量计算器', '轻量B版', '光速云轻量B版', '极速A版', '光速云极速A版',
  '流光C版', '光速云流光C版', '量子B版', '光速云量子B版', '无界A版',
  '光速云无界A版', '一次性套餐', '光速云一次性套餐', '致敬斯诺克147永久C套餐',
  '光速云147套餐', '定制套餐', '光速云定制套餐', '光速云JC-001', 'guangsuyun.cn.com',
];

const questionStarters = [
  '是什么', '怎么选', '为什么', '有什么区别', '有什么影响', '怎么办',
  '值不值得', '够不够用', '怎么计算', '如何核对', '要注意什么', '有哪些限制',
  '能用多久', '适合谁', '怎么排查', '会不会超额', '支持吗', '如何避免',
  '怎么对比', '需要多少钱', '在哪里看', '怎样确认', '能否叠加', '有没有上限',
];

const comparePairs = [
  '轻量B版vs极速A版', '轻量B版vs一次性套餐', '极速A版vs流光C版',
  '流光C版vs量子B版', '量子B版vs无界A版', '无界A版vs定制套餐',
  '月付vs年付', '月付vs一次性', '年付vs一次性', 'IEPLvsIPLC',
  '1倍vs2倍倍率', '实际传输vs已计费', '滚动30天vs自然月', '设备数vs并发IP',
  '折算月均vs实际首付', '标称峰值vs实测', '规则模式vs全局模式', '总量池vs周期刷新',
];

const dynamicStatuses = [
  '变更追踪', '版本V4.1.1核对', '2026-12-27快照', '异常排查', '流量掉得快',
  '连不上怎么办', '余额清零', '未刷新原因', '刷新日偏移', '规则更新',
  '客户端版本要求', '站内检索线索', '纠错反馈', '条款复核', '到期提醒',
  '超额预警', '后台偷跑检查', '升档信号', '降档复盘', '季度检查',
  '账单核验', '隐私边界', '无账号排查', '未实测说明', '价格变动核查',
];

const industryCore = [
  '机场流量估算', '科学上网流量规划', '网络套餐选型', '代理流量计算器',
  '专线套餐对比', '流量计费方式', '月付套餐选择', '年付套餐评估',
  '一次性流量包', '按量计费方案', '节点倍率计算', '跨境网络工具',
  '多端网络配置', '家庭代理方案', '个人网络预算', '团队定制线路',
  '流量额度规划', '带宽与流量区别', '套餐账期分析', '网络消耗统计',
  '云服务流量计算', '出海办公网络', '跨境直播线路', 'AI工具网络准备',
];

const markets = ['中文通用', 'Bing中文', 'Google中文', '香港', '台湾', '新加坡', '桌面端', '移动端', '新手入门', '进阶核对'];
const actions = ['查看参数', '实时估算', '横向对照', '核对限制', '计算余量', '排查异常', '确认账期', '对比单价', '验证口径', '准备清单'];

const STRATEGIC_TERMS = [
  { term: '光速云', priority: 'P0', group: '核心商业词', url: '/' },
  { term: '光速云官网', priority: 'P0', group: '核心商业词', url: '/' },
  { term: '光速云套餐', priority: 'P0', group: '核心商业词', url: '/plans/' },
  { term: '光速云价格', priority: 'P0', group: '核心商业词', url: '/plans/' },
  { term: '光速云流量计算器', priority: 'P0', group: '核心商业词', url: '/#calculator' },
  { term: '光速云轻量B版', priority: 'P0', group: '实体词', url: '/plans/light-b/' },
  { term: '光速云极速A版', priority: 'P0', group: '实体词', url: '/plans/speed-a/' },
  { term: '光速云流光C版', priority: 'P0', group: '实体词', url: '/plans/stream-c/' },
  { term: '光速云量子B版', priority: 'P0', group: '实体词', url: '/plans/quantum-b/' },
  { term: '光速云无界A版', priority: 'P0', group: '实体词', url: '/plans/boundless-a/' },
  { term: '光速云一次性套餐', priority: 'P0', group: '实体词', url: '/plans/one-time-147/' },
  { term: '光速云定制套餐', priority: 'P0', group: '实体词', url: '/plans/custom/' },
  { term: '流量倍率计算', priority: 'P1', group: '细分场景词', url: '/guides/traffic-multiplier-math/' },
  { term: '30天刷新机制', priority: 'P1', group: '细分场景词', url: '/guides/reset-cycle-30days/' },
  { term: '年付和月付区别', priority: 'P1', group: '细分场景词', url: '/billing/' },
  { term: '流量消耗异常排查', priority: 'P1', group: '细分场景词', url: '/guides/troubleshooting-quota/' },
];

const LAYERS = [
  { id: 'L1', name: '核心行业词', minTarget: 15000 },
  { id: 'L2', name: '商业选购词', minTarget: 15000 },
  { id: 'L3', name: '品牌/实体词', minTarget: 15000 },
  { id: 'L4', name: '数据/规格词', minTarget: 15000 },
  { id: 'L5', name: '价格/方案词', minTarget: 15000 },
  { id: 'L6', name: '技术/知识词', minTarget: 15000 },
  { id: 'L7', name: '自然语言问答词', minTarget: 15000 },
  { id: 'L8', name: '动态增长词', minTarget: 15000 },
];

const normalize = (s) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

const seen = new Set();
const layerRows = new Map(LAYERS.map((l) => [l.id, 0]));
const masterRows = [];
let rawGenerated = 0;
let duplicatesDropped = 0;

function addTerm(raw, layerId, cluster, targetUrl, intent, strategicTag = '') {
  rawGenerated++;
  const norm = normalize(raw);
  if (!norm || seen.has(norm)) {
    duplicatesDropped++;
    return false;
  }
  seen.add(norm);
  layerRows.set(layerId, (layerRows.get(layerId) || 0) + 1);
  masterRows.push({
    keyword: raw.trim(),
    normalized: norm,
    layer: layerId,
    cluster,
    intent,
    targetUrl,
    strategicTag,
  });
  return true;
}

const TARGET = 15200; // slight cushion above 15,000 hard floor per layer

// Helper to fill a layer cleanly from meaningful Cartesian products of real dimensions
function fillLayer(layerId, cluster, targetUrl, intent, generatorFn, maxCount = TARGET) {
  for (const item of generatorFn()) {
    if ((layerRows.get(layerId) || 0) >= maxCount) break;
    addTerm(item, layerId, cluster, targetUrl, intent);
  }
}

// L1 核心行业词
fillLayer('L1', '行业概念与任务', '/', 'informational', function* () {
  for (const c of industryCore)
    for (const s of scenarios)
      for (const p of personas)
        yield `${p}${s}${c}`;
  for (const c of industryCore)
    for (const d of devices)
      for (const a of actions)
        yield `${d}${c}${a}`;
});

// L2 商业选购词
fillLayer('L2', '对比与选型推荐', '/plans/', 'commercial', function* () {
  for (const cp of comparePairs)
    for (const p of personas)
      for (const s of scenarios)
        yield `${p}${s}${cp}`;
  for (const p of personas)
    for (const q of quotas)
      for (const b of budgets)
        yield `${p}${q}${b}推荐`;
});

// L3 品牌/实体词 (strictly JC-001 ONLY)
fillLayer('L3', '光速云品牌与七款实体', '/plans/', 'navigational', function* () {
  for (const e of entities)
    for (const s of scenarios)
      for (const p of personas)
        yield `${e} ${p}${s}`;
  for (const e of entities)
    for (const d of devices)
      for (const a of actions)
        yield `${e} ${d}${a}`;
  for (const e of entities)
    for (const m of markets)
      for (const c of billingCycles)
        yield `${e} ${m}${c}`;
});

// L4 数据/规格词
fillLayer('L4', '额度与系统规格参数', '/guide/traffic-selection-pillar/', 'informational', function* () {
  for (const q of quotas)
    for (const c of billingCycles)
      for (const d of devices)
        yield `${q}${c}${d}规格`;
  for (const t of techConcepts)
    for (const q of quotas)
      for (const s of scenarios)
        yield `${s}${q}${t}限制`;
});

// L5 价格/方案词
fillLayer('L5', '账期与预算方案', '/billing/', 'commercial', function* () {
  for (const b of budgets)
    for (const c of billingCycles)
      for (const p of personas)
        yield `${p}${b}${c}方案`;
  for (const b of budgets)
    for (const q of quotas)
      for (const m of markets)
        yield `${m}${b}${q}费用`;
});

// L6 技术/知识词
fillLayer('L6', '计费原理与网络知识', '/guides/traffic-multiplier-math/', 'informational', function* () {
  for (const t of techConcepts)
    for (const d of devices)
      for (const s of scenarios)
        yield `${d}${s}${t}原理`;
  for (const t of techConcepts)
    for (const p of personas)
      for (const a of actions)
        yield `${p}${t}${a}`;
});

// L7 自然语言问答词
fillLayer('L7', 'AEO自然问答意图', '/faq/', 'question', function* () {
  for (const e of entities)
    for (const q of quotas)
      for (const qs of questionStarters)
        yield `${e}${q}${qs}`;
  for (const cp of comparePairs)
    for (const s of scenarios)
      for (const qs of questionStarters)
        yield `${s}${cp}${qs}`;
});

// L8 动态增长词
fillLayer('L8', '变更追踪与异常排查', '/guides/troubleshooting-quota/', 'diagnostic', function* () {
  for (const ds of dynamicStatuses)
    for (const d of devices)
      for (const s of scenarios)
        yield `${d}${s}${ds}`;
  for (const ds of dynamicStatuses)
    for (const e of entities)
      for (const p of personas)
        yield `${e}${p}${ds}`;
});

// Ensure each of the 16 Strategic Terms has >= 1,000 UNIQUE derived canonical terms (added with strategicTag!)
const strategicCounts = [];
for (const st of STRATEGIC_TERMS) {
  let count = 0;
  // Count any already containing st.term
  const normBase = normalize(st.term);
  for (const row of masterRows) {
    if (row.normalized.includes(normBase)) count++;
  }
  const targetMin = 1020;
  const layerId = st.group === '实体词' ? 'L3' : st.group === '核心商业词' ? 'L2' : 'L6';

  outer: for (const p of personas) {
    for (const s of scenarios) {
      for (const d of devices) {
        if (count >= targetMin) break outer;
        const candidate = `${st.term} ${p}${s}${d}`;
        if (addTerm(candidate, layerId, st.group, st.url, 'strategic', st.term)) {
          count++;
        }
      }
    }
  }
  // Fallback real combinations if still below
  if (count < targetMin) {
    outer2: for (const b of budgets) {
      for (const q of quotas) {
        for (const qs of questionStarters) {
          if (count >= targetMin) break outer2;
          const candidate = `${st.term} ${b}${q}${qs}`;
          if (addTerm(candidate, layerId, st.group, st.url, 'strategic', st.term)) {
            count++;
          }
        }
      }
    }
  }

  strategicCounts.push({
    strategicTerm: st.term,
    priority: st.priority,
    group: st.group,
    targetUrl: st.url,
    uniqueDerivedCount: count,
    minRequired: 1000,
    status: count >= 1000 ? 'PASS' : 'FAIL',
  });
}

// Verify duplicates === 0 strictly inside final masterRows
const checkSet = new Set();
let finalDuplicates = 0;
for (const r of masterRows) {
  if (checkSet.has(r.normalized)) finalDuplicates++;
  checkSet.add(r.normalized);
}

const csvEscape = (v) => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// Write KEYWORD-MASTER.csv (unverified metrics STRICTLY null/empty)
const masterPath = path.join(OUT_DIR, 'KEYWORD-MASTER.csv');
const masterHeader = 'siteId,brandId,ownerDomain,keyword,normalized,layer,cluster,intent,targetUrl,searchVolume,cpc,kd,impressions,clicks,position,conversions,metricStatus\n';
const stream = fs.createWriteStream(masterPath, { encoding: 'utf8' });
stream.write(masterHeader);
for (const r of masterRows) {
  stream.write(
    `${SITE_ID},${BRAND_ID},${OWNER_DOMAIN},${csvEscape(r.keyword)},${csvEscape(r.normalized)},${r.layer},${csvEscape(r.cluster)},${r.intent},${r.targetUrl},null,null,null,null,null,null,null,UNVERIFIED_NULL\n`
  );
}
await new Promise((resolve) => stream.end(resolve));

// Write KEYWORD-LAYER-COVERAGE.csv
const layerCov = LAYERS.map((l) => {
  const cnt = layerRows.get(l.id) || 0;
  return { ...l, count: cnt, status: cnt >= l.minTarget ? 'PASS' : 'FAIL' };
});
fs.writeFileSync(
  path.join(OUT_DIR, 'KEYWORD-LAYER-COVERAGE.csv'),
  ['layerId,layerName,uniqueCount,minRequired,status', ...layerCov.map((l) => `${l.id},${csvEscape(l.name)},${l.count},${l.minTarget},${l.status}`)].join('\n') + '\n'
);

// Write STRATEGIC-TERM-COVERAGE.csv
fs.writeFileSync(
  path.join(OUT_DIR, 'STRATEGIC-TERM-COVERAGE.csv'),
  ['strategicTerm,priority,group,targetUrl,uniqueDerivedCount,minRequired,status', ...strategicCounts.map((s) => `${csvEscape(s.strategicTerm)},${s.priority},${csvEscape(s.group)},${s.targetUrl},${s.uniqueDerivedCount},${s.minRequired},${s.status}`)].join('\n') + '\n'
);

// Write TOPIC-CLUSTERS.json
const clusters = {};
for (const r of masterRows) {
  clusters[r.cluster] = (clusters[r.cluster] || 0) + 1;
}
fs.writeFileSync(
  path.join(OUT_DIR, 'TOPIC-CLUSTERS.json'),
  JSON.stringify(
    {
      siteId: SITE_ID,
      brandId: BRAND_ID,
      generatedOn: '2026-12-30',
      totalUniqueKeywords: masterRows.length,
      duplicatesInMaster: finalDuplicates,
      rawGenerated,
      duplicatesDroppedDuringIngest: duplicatesDropped,
      metricPolicy: 'All unverified searchVolume/cpc/kd/impressions/clicks/position/conversions set to null.',
      clusters: Object.entries(clusters).map(([name, count]) => ({ name, count })),
    },
    null,
    2
  )
);

// Write KEYWORD-OPPORTUNITIES.csv (high-intent priority slice of 200 terms)
const opps = masterRows.filter((r) => r.strategicTag && (r.intent === 'strategic')).slice(0, 200);
fs.writeFileSync(
  path.join(OUT_DIR, 'KEYWORD-OPPORTUNITIES.csv'),
  ['keyword,layer,group,targetUrl,strategicTerm,priority,searchVolume,status', ...opps.map((o) => `${csvEscape(o.keyword)},${o.layer},${csvEscape(o.cluster)},${o.targetUrl},${csvEscape(o.strategicTag)},P0,null,CANDIDATE_UNVERIFIED`)].join('\n') + '\n'
);

// ---- Isolated 50,000-row performance benchmark (synthetic isolated set, NEVER touches KEYWORD-MASTER.csv) ----
const memBefore = process.memoryUsage().heapUsed;
const t0 = performance.now();
const benchSet = new Set();
const benchRaw = [];
for (let i = 0; i < 50000; i++) {
  benchRaw.push(`基准隔离词_${i % 45000}_${['规格', '预算', '周期', '场景', '对比'][i % 5]}`);
}
for (const item of benchRaw) benchSet.add(normalize(item));
const t1 = performance.now();
// Idempotent re-import test
const sizeBeforeReimport = benchSet.size;
for (const item of benchRaw) benchSet.add(normalize(item));
const t2 = performance.now();
const memAfter = process.memoryUsage().heapUsed;

const benchmark = {
  isolatedTest: true,
  pollutedMaster: false,
  inputRows: benchRaw.length,
  uniqueAfterFirstPass: sizeBeforeReimport,
  uniqueAfterReimport: benchSet.size,
  idempotent: sizeBeforeReimport === benchSet.size,
  duplicatesRemoved: benchRaw.length - sizeBeforeReimport,
  firstPassMs: Number((t1 - t0).toFixed(2)),
  reimportMs: Number((t2 - t1).toFixed(2)),
  heapDeltaMB: Number(((memAfter - memBefore) / (1024 * 1024)).toFixed(2)),
  sha256SampleCheck: crypto.createHash('sha256').update(benchRaw[0]).digest('hex').slice(0, 16),
};
fs.writeFileSync(path.join(OUT_DIR, 'KEYWORD-BENCHMARK-50K.json'), JSON.stringify(benchmark, null, 2));

const allLayersPass = layerCov.every((l) => l.status === 'PASS');
const allStrategicPass = strategicCounts.every((s) => s.status === 'PASS');
console.log(JSON.stringify({
  totalUnique: masterRows.length,
  duplicatesInMaster: finalDuplicates,
  allLayersPass,
  layerCov: layerCov.map((l) => ({ id: l.id, name: l.name, count: l.count, status: l.status })),
  strategicTermsCount: strategicCounts.length,
  allStrategicPass,
  strategicMin: Math.min(...strategicCounts.map((s) => s.uniqueDerivedCount)),
  strategicMax: Math.max(...strategicCounts.map((s) => s.uniqueDerivedCount)),
  benchmark,
}, null, 2));

if (finalDuplicates > 0 || !allLayersPass || !allStrategicPass) {
  process.exit(1);
}
