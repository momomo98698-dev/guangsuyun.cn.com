export type PageTier = 'home' | 'pillar' | 'hub' | 'guide' | 'filter' | 'entity' | 'utility' | 'system';

export interface SitePageEntry {
  pageId: string;
  url: string;
  title: string;
  navLabel: string;
  group: 'core' | 'plans' | 'recommend' | 'guides' | 'support';
  tier: PageTier;
  parentUrl: string;
  minHanChars: number;
  lastmod: string;
  indexable: boolean;
}

export const SITE_PAGES: SitePageEntry[] = [
  { pageId: 'P-001', url: '/', title: '光速云官网｜套餐价格、流量计算器与套餐选择指南', navLabel: '首页计算器', group: 'core', tier: 'home', parentUrl: '/', minHanChars: 0, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-002', url: '/guide/traffic-selection-pillar/', title: '光速云流量计算与七款套餐选型完全指南（旗舰支柱）', navLabel: '万字选型支柱指南', group: 'core', tier: 'pillar', parentUrl: '/', minHanChars: 10000, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-003', url: '/plans/', title: '光速云套餐总览与账期决策中心｜7款套餐对照', navLabel: '套餐总览', group: 'core', tier: 'hub', parentUrl: '/', minHanChars: 2200, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-004', url: '/guides/', title: '光速云使用指南与计费排障专题中心', navLabel: '专题指南中心', group: 'core', tier: 'hub', parentUrl: '/', minHanChars: 2200, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-005', url: '/faq/', title: '光速云常见问题百科｜计费、刷新与条款核对', navLabel: '常见问题百科', group: 'core', tier: 'hub', parentUrl: '/', minHanChars: 2200, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-006', url: '/billing/', title: '光速云月付、年付与一次性套餐账期规则详解', navLabel: '账期规则详解', group: 'core', tier: 'hub', parentUrl: '/', minHanChars: 2200, lastmod: '2026-12-30', indexable: true },

  // 7 verified JC-001 plan entities
  { pageId: 'P-007', url: '/plans/light-b/', title: '光速云轻量B版详情｜99元年付69GB月度刷新解析', navLabel: '轻量B版', group: 'plans', tier: 'entity', parentUrl: '/plans/', minHanChars: 500, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-008', url: '/plans/speed-a/', title: '光速云极速A版详情｜25元月付168GB额度解析', navLabel: '极速A版', group: 'plans', tier: 'entity', parentUrl: '/plans/', minHanChars: 500, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-009', url: '/plans/stream-c/', title: '光速云流光C版详情｜34元月付268GB额度解析', navLabel: '流光C版', group: 'plans', tier: 'entity', parentUrl: '/plans/', minHanChars: 500, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-010', url: '/plans/quantum-b/', title: '光速云量子B版详情｜68元月付568GB额度解析', navLabel: '量子B版', group: 'plans', tier: 'entity', parentUrl: '/plans/', minHanChars: 500, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-011', url: '/plans/boundless-a/', title: '光速云无界A版详情｜138元月付938GB额度解析', navLabel: '无界A版', group: 'plans', tier: 'entity', parentUrl: '/plans/', minHanChars: 500, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-012', url: '/plans/one-time-147/', title: '光速云一次性套餐详情｜147元共247GB总量包解析', navLabel: '一次性套餐', group: 'plans', tier: 'entity', parentUrl: '/plans/', minHanChars: 500, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-013', url: '/plans/custom/', title: '光速云定制套餐详情｜展示价680元月500GB参考解析', navLabel: '定制套餐', group: 'plans', tier: 'entity', parentUrl: '/plans/', minHanChars: 500, lastmod: '2026-12-30', indexable: true },

  // 6 filter / recommend / price pages (>= 550 Han chars + unique FAQ)
  { pageId: 'P-014', url: '/recommend/light-users/', title: '轻度用户怎么选光速云｜每月69GB以内方案分析', navLabel: '轻度用户选型', group: 'recommend', tier: 'filter', parentUrl: '/plans/', minHanChars: 550, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-015', url: '/recommend/daily-users/', title: '日常用户怎么选光速云｜69至268GB月付对比', navLabel: '日常办公选型', group: 'recommend', tier: 'filter', parentUrl: '/plans/', minHanChars: 550, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-016', url: '/recommend/heavy-users/', title: '大流量用户怎么选光速云｜268至938GB档位解析', navLabel: '大流量选型', group: 'recommend', tier: 'filter', parentUrl: '/plans/', minHanChars: 550, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-017', url: '/recommend/backup-onetime/', title: '低频出差与备用场景｜光速云一次性总量包评估', navLabel: '备用总量包选型', group: 'recommend', tier: 'filter', parentUrl: '/plans/', minHanChars: 550, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-018', url: '/prices/under-35/', title: '35元以内光速云套餐对照｜年付折算与月付区别', navLabel: '35元以内预算', group: 'recommend', tier: 'filter', parentUrl: '/plans/', minHanChars: 550, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-019', url: '/prices/over-60/', title: '60元以上光速云套餐对照｜高额度与定制询价', navLabel: '60元以上预算', group: 'recommend', tier: 'filter', parentUrl: '/plans/', minHanChars: 550, lastmod: '2026-12-30', indexable: true },

  // 7 deep guides (>= 900 Han chars)
  { pageId: 'P-020', url: '/guides/traffic-multiplier-math/', title: '节点流量倍率与已计费口径解析｜避免重复计算', navLabel: '倍率与计费口径', group: 'guides', tier: 'guide', parentUrl: '/guides/', minHanChars: 900, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-021', url: '/guides/reset-cycle-30days/', title: '购买日起每30天刷新机制｜与自然月1日有何区别', navLabel: '30天刷新机制', group: 'guides', tier: 'guide', parentUrl: '/guides/', minHanChars: 900, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-022', url: '/guides/light-b-vs-one-time/', title: '轻量B版99元年付与一次性147元总量包深度对比', navLabel: '轻量B版vs一次性', group: 'guides', tier: 'guide', parentUrl: '/guides/', minHanChars: 900, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-023', url: '/guides/speed-a-vs-stream-c/', title: '极速A版与流光C版对比｜每月多9元多100GB值不值', navLabel: '极速A版vs流光C版', group: 'guides', tier: 'guide', parentUrl: '/guides/', minHanChars: 900, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-024', url: '/guides/device-and-client-prep/', title: '光速云多设备与客户端准备指南｜系统版本与边界', navLabel: '多设备与客户端', group: 'guides', tier: 'guide', parentUrl: '/guides/', minHanChars: 900, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-025', url: '/guides/over-limit-and-custom-checklist/', title: '月用量超938GB怎么办｜无界A版边界与定制清单', navLabel: '超额与定制核对', group: 'guides', tier: 'guide', parentUrl: '/guides/', minHanChars: 900, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-026', url: '/guides/troubleshooting-quota/', title: '流量消耗偏快与连接异常排查步骤｜本地自查清单', navLabel: '消耗异常排查', group: 'guides', tier: 'guide', parentUrl: '/guides/', minHanChars: 900, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-029', url: '/guides/usage-estimation-examples/', title: '每日1GB至50GB流量对照表｜月用量估算与自测法', navLabel: '日用量对照表', group: 'guides', tier: 'guide', parentUrl: '/guides/', minHanChars: 900, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-030', url: '/guides/annual-vs-monthly-vs-onetime-matrix/', title: '1至3年总成本推演｜年付、月付与一次性怎么算更省', navLabel: '多年成本推演', group: 'guides', tier: 'guide', parentUrl: '/guides/', minHanChars: 900, lastmod: '2026-12-30', indexable: true },

  // Utility & navigation pages
  { pageId: 'P-027', url: '/privacy/', title: '隐私与本地计算说明｜光速云官方信息页', navLabel: '隐私与边界', group: 'support', tier: 'utility', parentUrl: '/', minHanChars: 0, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-028', url: '/contact/', title: '联系站长与资料纠错入口｜光速云官方信息页', navLabel: '联系与纠错', group: 'support', tier: 'utility', parentUrl: '/', minHanChars: 0, lastmod: '2026-12-30', indexable: true },
  { pageId: 'P-031', url: '/sitemap/', title: 'HTML网站地图｜光速云全站页面索引', navLabel: '网站地图', group: 'support', tier: 'utility', parentUrl: '/', minHanChars: 0, lastmod: '2026-12-30', indexable: true },
  { pageId: 'SYS-SEARCH', url: '/search/', title: '站内全文检索｜光速云官方信息站', navLabel: '站内搜索', group: 'support', tier: 'system', parentUrl: '/', minHanChars: 0, lastmod: '2026-12-30', indexable: false },

  // System 404 (noindex)
  { pageId: 'SYS-404', url: '/404.html', title: '页面未找到｜光速云', navLabel: '404', group: 'support', tier: 'system', parentUrl: '/', minHanChars: 0, lastmod: '2026-12-30', indexable: false },
];

export const DIRECTORY_GROUPS = [
  { key: 'core', label: '核心枢纽' },
  { key: 'plans', label: '七款套餐详情' },
  { key: 'recommend', label: '场景与预算筛选' },
  { key: 'guides', label: '专题与排障指南' },
  { key: 'support', label: '站点与合规' },
] as const;
