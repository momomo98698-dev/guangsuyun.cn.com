# CHANGELOG.md｜版本与升级记录

## V1.5（2026-12-30）｜P0/P1 全量升级：Schema、年度横比、CSP、RSS 与工程收口

- **结构化数据**：7 个套餐实体页（`/plans/*`）补齐基于 `plans.json` 的真实 `Product` + `Offer` JSON-LD（零虚构评分/评价/库存）；确认首页 `WebApplication` JSON-LD（免费计算器）。
- **计算器交互升级**：新增 `compareAnnualBillingStrategies()` 纯 TS 逻辑与单元测试（Vitest 升至 **`18/18 PASS`**）；在 `.calc-advanced` 折叠区（默认视觉零变化）内新增「预计每年使用月数（1–12）」与三向年度现金流横比（年付轻量B版 / 按需月付 / 一次性总量包）；新增 URL 查询参数安全回填（如 `/?daily=2&days=30&pref=annual_ok&months=4#calculator`）与「复制分享链接」按钮，7 个实体页侧栏 CTA 直连对应预设。
- **资产瘦身与索引精准化**：`og-cover.png` `1,289 KB → 282 KB`（-78%），`hero-glass-cloud.webp` `192 KB → 150 KB`（-22%），新增 `180×180` `public/apple-touch-icon.png`；为 `404.astro` 与 `/search/` 根节点加 `data-pagefind-ignore="all"`，Pagefind 三套隔离索引精准收敛至 **`31` 页**（生产/预览 `18,091` 词，无推广 `18,038` 词）。
- **安全与订阅**：`public/_headers` 补齐实测可用的严格 `Content-Security-Policy`（含 `'wasm-unsafe-eval'` 兼容 Pagefind WASM，经 `scripts/verify-v15.mjs` 浏览器实测零违规）；`scripts/build.mjs` 自动生成纯净 `rss.xml`（零推广外链）。
- **沟通模板与运维收口**：新增 `<ChecklistCopy />` 六项定制核对一键复制组件（接入 `/contact/` 与 `/guides/over-limit-and-custom-checklist/`，各自独立上下文提示语）；新增 `scripts/check-review-due.mjs`（数据保鲜告警）、`.github/workflows/link-check.yml`（手动触发，无 cron）与 `docs/POST-LAUNCH-PLAYBOOK.md`；将全部审计统一接入 `package.json` 与 `npm run release:check`。

## V1.4（2026-12-30）｜上线前深度体检与零缺口终验升级

- 使用 `sharp` 为 8 个重点页面生成定制 `1200×630` PNG OG 图（全站共 `9` 张独立 OG 图，并补齐 `og:image:width/height`），为 `/sitemap/` 补充五组双栏目录侧栏。
- 新增 `src/data/official-sources.ts`（全部 `14` 条外部官方/标准与联系 URL 经实时 HTTP 请求实测返回 **`HTTP 200`**，剔除超时的 Microsoft 旧版规格页并改用 `learn.microsoft.com/en-us/windows/release-health/`），为 **24 个**文章/枢纽/支柱/实体/合规页补齐一手权威来源。
- 升级 `scripts/links-audit.mjs` 扫描全站 **33 个** HTML 文件，修复 31 个子页面页脚返回顶部链接 `#top` 缺失锚点的问题（在 `SubPageLayout.astro` 补充 `id="top"`）。
- `.gitignore` 升级为排除整个 `private/` 目录，新增只检不部署 `.github/workflows/ci.yml`，新增 `scripts/deep-audit.mjs`（结构化/FAQ 去重与同步/标题描述长度/OG 尺寸/目录/HTTP 200）与 `scripts/cwv-a11y-audit.mjs`（6 路由 CWV 与无障碍实验室审计）。
- 清理旧私有包，改打排除整个 `private/` 的轻量纯净源码包 `private-release/guangsuyun-landing-v1.1-src.zip`。

## V1.3（2026-12-30）｜SEO 词库引擎扩容、Pagefind 检索与无推广隔离

- 新建离线关键词词库引擎脚本 `scripts/build-keyword-engine.mjs`，物理隔离输出至 `private/reports/`（已加入 `.gitignore`，严禁进入 `dist*`）：
  - **125,960 条去重规范词**（`duplicates === 0`），8 大方向全部 `>= 15,200` 条（8/8 PASS）。
  - **16 个专属战略词**衍生唯一规范词范围 `1,020–18,594`（16/16 PASS）。
  - 未核验指标（`searchVolume` / `cpc` / `kd` / `impressions` / `clicks` / `position` / `conversions`）严格为 `null`。
  - 隔离 50,000 行性能基准（`KEYWORD-BENCHMARK-50K.json`）：去重 5,000 条、幂等 `true`、首轮 `145.43 ms`、重导 `129.87 ms`、内存增量 `28.29 MB`。
- 新增 4 个页面（全站总计 **31 个可索引规范 URL + `/search/` `noindex` + `404.html` `noindex` = 33 个静态文件**）：
  - HTML 网站地图 `/sitemap/`（卡片式分组索引，无常数表列）
  - Pagefind 本地站内全文检索 `/search/`（`noindex, nofollow`，排除出 `sitemap.xml`，安全 `<mark>` 高亮渲染防 XSS）
  - 高意图入口指南 `/guides/usage-estimation-examples/`（`1,412` 有效汉字）
  - 高意图入口指南 `/guides/annual-vs-monthly-vs-onetime-matrix/`（`1,317` 有效汉字）
- 新增 `PROMO_ENABLED` 环境变量开关及 `npm run build:no-promo`（`dist-no-promo/`），覆盖 `Hero.astro`、`SubPageLayout.astro`、`SiteDirectory.astro`、`/privacy/`、`/contact/`、`/guide/traffic-selection-pillar/`、`/faq/`；为 `production`、`preview`、`no-promo` 三套构建分别生成隔离 Pagefind 索引。
- 增强 `scripts/privacy-audit.mjs`（支持 `NO_PROMO=true` 扫描含解压 `.pf_fragment/.pf_index/.pf_meta` 在内的 90 份文件，0 推广链接与域名泄露）并新增 `scripts/seo-expansion-e2e.mjs`（检索 `6/6`、无推广一致性 `2/2`、六视口响应 `36/36`）。
- 排版微调：缩短 `/search/` 输入框占位符防止 390px 窄屏截断，多年成本推演表表头改为 `1年累计 / 2年累计 / 3年累计` 并禁止折行。

## V1.2（2026-12-30）｜全站多级页面 V4.3-Strict 深度升级

- 保留首页 `/` 顶部导航（原 4 项）与主视觉/计算器/表格/场景/FAQ/波浪页脚与确认设计图一致；首页首屏次按钮已按用户最新指令更新为 `官网注册入口`（`https://sahude.gsyvipaff.com/#/?code=keqgvT5Y`，`rel="nofollow sponsored noopener noreferrer"`）。
- 在页脚波浪下方新增紧凑深蓝全站目录条（`SiteDirectory.astro`），实现 **28 个可索引 URL 从首页最大点击深度 = 1**。
- 新建 27 个独立多级静态页面（全站总计 **28 个可索引 URL + `404.html`**）：
  - **1 篇万字旗舰支柱页**：`/guide/traffic-selection-pillar/`（**13,261** 有效去重汉字，14 章完整体系＋桌面双栏悬浮目录）
  - **4 个核心枢纽页**：`/plans/`（2,320+）、`/guides/`（2,234+）、`/faq/`（2,320+）、`/billing/`（2,330+），全部 `>= 2,200` 有效汉字
  - **7 个已核实套餐详情页**：`/plans/light-b/` 至 `/plans/custom/`（`660–875` 有效汉字＋差异化字段表＋专属问答）
  - **6 个场景与预算筛选页**：`/recommend/*` 与 `/prices/*`（`576–615` 有效汉字＋专属 FAQ）
  - **7 篇专题与排障指南**：`/guides/*`（`905–1,321` 有效汉字）
  - **2 个合规与联系说明页**：`/privacy/`、`/contact/`
- 修复 `Footer.astro` 弃用 API `document.execCommand('copy')`，使 `astro check` 达到 **`0 errors / 0 warnings / 0 hints`**。
- 修复 `device-and-client-prep` 表格常数列，将全局下载说明上移至表头提示框，满足 `constantColTables === 0`。
- 新增 `scripts/v43-audit.mjs` 与 `scripts/v43-visual-check.mjs`，产出全部 10 份 V4.3 必交核心报告（`PAGE-AUDIT.csv`、`PAGE-DEPTH-MANIFEST.csv/.json`、`PAGE-DECISIONS.csv`、`CONTENT-FINGERPRINTS.json`、`CONTENT-QUALITY-REPORT.csv`、`CONTENT-GAP-REPORT.csv`、`INTERNAL-LINK-GRAPH.json`、`PILLAR-LINK-REPORT.json/.csv`、`SEO-AUDIT.json`、`ANSWER-REGISTRY.json`）。

## V1.1（2026-12-30）｜单页落地官网基线交付

- 完成蓝金星环＋智能流量计算器首版工程构建、独立原创主视觉资产、7 款套餐数据源、25 项 E2E 测试、5 轮视觉对比修复（`778×2021`，`0px` 高度差）。
