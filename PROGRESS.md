# PROGRESS.md｜Phase 00–07 工程进度日志

- **2026-12-30 Phase 00**：完成空工作区审计、Node/npm/Chrome 环境盘点、确认设计长图入库（SHA-256 校验通过）、仅提取 `JC-001`（光速云）已核实 7 款套餐事实（严格剥离推广参数与其他品牌）。
- **2026-12-30 Phase 01**：完成 `LAYOUT-MEASUREMENTS.json`、`COLOR-TOKENS.json`、`TYPOGRAPHY.json`、`ASSET-MANIFEST.json`、`REFERENCE-ANALYSIS.md`、`SITE-DNA.md`、`PROJECT.md`、`DATA-AUDIT.md`、`DECISIONS.md`、`BASELINE.md` 及 `private/keywords/` 适配器。
- **2026-12-30 Phase 02**：生成原创 `1600×900` 星空地平线、透明 `948×610` 蓝色玻璃云朵＋金色星环、镜面倒影与金色光轨页脚波浪；精准去底提取 Logo 与 3 枚 3D 场景图标；原创制作矢量 `favicon.svg` 与 `1200×630` `og-cover.png`。
- **2026-12-30 Phase 03–05**：完成全部 Astro 单页组件、7 款套餐表、可展开细节、默认 3 条＋折叠 5 条 FAQ、响应式样式、动效与 `prefers-reduced-motion` 支持、SEO/JSON-LD 及 `_headers` / `robots.txt` / `sitemap.xml`。
- **2026-12-30 Phase 06**：完成 `17/17` 单元测试、`25/25` 浏览器 E2E、5 轮视觉对比与修复迭代（最终 `778×2021` 零高度差，`header 87.03%`、`plans 81.99%`、`scenarios 81.30%`、`faq 88.91%`）、`38/38` SEO 审计、`0` 泄露隐私审计、`LCP=1084ms / CLS=0` 性能审计。
- **2026-12-30 Phase 07**：生成全套交付文档、`README.md` 与纯净私有工程包 `private-release/guangsuyun-landing-v1.1-private.zip`。未执行任何部署、DNS 修改、远程推送或索引提交。
- **2026-12-30 V1.2（全站多级 V4.3）**：在保持 `/` 确认主视觉与原 4 项顶栏前提下扩展至 28 个可索引规范 URL + `404.html`，通过紧凑深蓝页脚目录实现最大点击深度 `1`；`astro check` 达成 `0/0/0`。
- **2026-12-30 V1.3（SEO 扩容与隔离）**：完成 `private/reports/` 离线 125,960 唯一词库（8/8 方向 ≥ `15,200`，16/16 战略词 ≥ `1,020`，50k 基准幂等耗时 `145.43 / 129.87 ms`）、新增 `/sitemap/`、`/search/`（Pagefind `noindex`）、`/guides/usage-estimation-examples/`、`/guides/annual-vs-monthly-vs-onetime-matrix/`（共 31 可索引页 + 2 `noindex`）；完成 `PROMO_ENABLED` 无推广纯净构建 `dist-no-promo/` 及三套独立 Pagefind 索引。
- **2026-12-30 V1.4（上线前深度体检与零缺口终验）**：新增 8 张 `sharp` 定制 `1200×630` OG 图（共 9 张）、24 页接入 14 条实测 `HTTP 200` 一手官方权威来源、`/sitemap/` 补充双栏 TOC；修复全站 31 子页 `#top` 断链；`.gitignore` 与纯净源码包 `guangsuyun-landing-v1.1-src.zip` 排除整个 `private/`，新增只检不部署 `.github/workflows/ci.yml`；完成 `deep-audit.mjs`（0 errors）、`cwv-a11y-audit.mjs`（6/6 PASS，现场 INP `NOT_RUN`）、双构建隐私审计（0 泄露）与最终六视口 E2E。
- **2026-12-30 V1.5（P0/P1 全量升级收口）**：落地 `Product/Offer` + `WebApplication` JSON-LD、计算器 URL 查询参数预设与 12 个月三向现金流横比（Vitest `18/18`）、`og-cover.png` `1289KB→282KB`、`hero-glass-cloud.webp` `192KB→150KB`、`apple-touch-icon.png`、`rss.xml`、Pagefind 精准 `31` 页、严格 CSP（浏览器零违规）、`<ChecklistCopy />` 六项模板一键复制、`review:check`、`link-check.yml`（手动触发）与 `docs/POST-LAUNCH-PLAYBOOK.md`；`npm run release:check`、实时 HTTP 200、`verify-v15`、CWV/a11y、`25/25` E2E、`36/36` 六视口全部通过并重打纯净源码包。
