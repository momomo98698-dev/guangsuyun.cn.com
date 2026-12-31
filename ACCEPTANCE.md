# ACCEPTANCE.md｜Phase 00–07 总验收清单

| 验收项 | 状态 | 证据 / 备注 |
| --- | --- | --- |
| Phase 00 工程与附件审计 | PASS | `PROJECT.md`, `SITE-DNA.md`, `DATA-AUDIT.md`, `BASELINE.md`, `DECISIONS.md` |
| 蓝金星环确认设计图入库与分析 | PASS | `design/reference/homepage-approved.png`、`design/REFERENCE-ANALYSIS.md`、`LAYOUT-MEASUREMENTS.json`、`COLOR-TOKENS.json`、`TYPOGRAPHY.json`、`ASSET-MANIFEST.json` |
| 独立视觉资产制作（非整图伪装） | PASS | 10 项独立优化资产（原创星空地平线、透明玻璃云朵＋星环、倒影、页脚波浪、OG 封面、矢量 Favicon、3 枚去底 3D 图标、Logo） |
| 单一事实源 7 款套餐数据校验 | PASS | `npm run plans:validate` PASS（`PLAN-VALIDATION.md`） |
| 品牌/FAQ/场景数据校验 | PASS | `npm run data:validate` PASS |
| TypeScript / Astro 静态类型检查 | PASS | `npm run check`（53 文件）：`0 errors, 0 warnings, 0 hints` |
| 单元测试（计算器与匹配器） | PASS | `npm run test`：17/17 PASS |
| 强制 25 项浏览器 E2E 测试 | PASS | `npm run test:e2e`：25/25 PASS（`CALCULATOR-TEST.md`） |
| 离线关键词词库扩容（`private/reports/`） | PASS | `125,960` 去重规范词（`duplicates=0`），8/8 方向 ≥ `15,200`，16/16 战略词 ≥ `1,020`，未核验指标全 `null`，50k 基准幂等耗时 `145.43 / 129.87 ms` |
| 全站多级页面与 V4.3 硬门禁 | PASS | 31 个可索引规范 URL + `/search/`、`404.html`（`noindex`），`v43-audit.mjs` 全门禁 PASS（`max5GramJaccard=0.0289`, `maxClickDepth=1`） |
| Pagefind 全文搜索与无推广隔离 E2E | PASS | `seo-expansion-e2e.mjs`：检索 `6/6`、无推广一致性 `2/2`、六视口 `36/36` PASS |
| V1.5 P0/P1 全量升级与 `release:check` | PASS | 7 实体页 `Product/Offer`、首页 `WebApplication`、计算器 URL 预设＋12月横比（18/18 单测）、`og-cover.png` `282KB`、`rss.xml`、`apple-touch-icon`、CSP 实测零违规（`verify-v15.mjs`）、Pagefind 精准 `31` 页、6 项清单一键复制、`review:check`、`link-check.yml`（手动）与 `docs/POST-LAUNCH-PLAYBOOK.md` |
| 全站上线前深度体检（`deep-audit.mjs`） | PASS | 32 页 `BreadcrumbList` 0 缺失、69 条去重 FAQ 0 错位、`<title>` 最大 30 / 描述最小 51、9 张 `1200×630` OG、24 页权威来源、14 条外链实测 `HTTP 200`、`private/` 已全量忽略 |
| CWV / 无障碍实验室审计（`cwv-a11y-audit.mjs`） | PASS | 6 路由 `LCP 608–1880ms`、`CLS=0`、`hSkip/dupId/noAlt/noLabel=0`（现场 INP 诚实标 `NOT_RUN`） |
| 全站级链接与隐私隔离 | PASS | `links-audit.mjs` 扫描 33 页 0 断链（含修复子页 `#top`）；双构建隐私审计均 90 文件 0 泄露；新增 `.github/workflows/ci.yml`（只检不部署） |
| 视觉截图对比（778×2021） | NEEDS_HUMAN_REVIEW | 已执行 5 轮修复并锁定 `0px` 高度差（`778×2021`）；`pixelMatchPct=74.05%`、`SSIM=0.5129`（受原创资产像素差异与系统字体差异影响，详见 `VISUAL-ACCEPTANCE.md`） |
| 多视口响应式检查（360–1920px） | PASS | 六视口 × 6 核心页（`36/36`）与 `v43-visual-check.mjs`（`14/14`）全部 `overflowX: false`、图片完整解码 |
| SEO / GEO / AEO 审计 | PASS | 生产 `41/41`、无推广 `41/41`、预览 `37/37`、`links:audit` 0 断链（`SEO-AUDIT.md`） |
| 隐私与纯净度审计（含 `no-promo`） | PASS | 生产 90 文件 `0` 泄露、无推广 90 文件 `0` 泄露（含解压 Pagefind 分片，`PRIVACY-AUDIT.md`） |
| 性能审计（实验室 LCP / CLS） | PASS | `LCP=1084ms`、`CLS=0`、`339.2KB`（`PERFORMANCE-REPORT.md`） |
| 性能现场 INP | NOT_RUN | 尚未上线，无真实现场 telemetry |
| 外部搜索指数 / GSC / Bing 导出 | NOT_RUN | 未获真实站长导出数据，词库指标保持 `null` |
| 跨站正文重复度比对 | NOT_RUN | 未提供另一综合站授权正文 |
| 真实 Apache 部署环境测试 | NOT_RUN | 当前无 Apache 环境，已提供配置说明（`DEPLOYMENT.md`） |
| 正式部署 / DNS / 远程 Git / 提交索引 | BLOCKED | 按授权边界严格未执行，等待项目方明确授权 |
