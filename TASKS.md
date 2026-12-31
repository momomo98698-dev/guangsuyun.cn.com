# TASKS.md｜工程任务台账

| taskId | scope | dependencies | files | status | evidence | failureReason | nextAction |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-00 | Phase 00 审计与参考图入库 | — | `design/reference/*`, `BASELINE.md`, `DATA-AUDIT.md` | PASS | SHA-256 与尺寸已记录 | — | — |
| T-01 | Phase 01 测量与数据模型 | T-00 | `design/*.json`, `src/data/*.json` | PASS | `npm run data:validate` & `plans:validate` PASS | — | — |
| T-02 | Phase 02 独立视觉资产制作 | T-01 | `src/assets/**`, `public/images/*`, `public/favicon.svg` | PASS | `design/ASSET-MANIFEST.json` 与人工读图核验 | — | — |
| T-03 | Phase 03 首页组件与静态 HTML | T-01, T-02 | `src/components/*.astro`, `src/pages/*.astro` | PASS | `dist-preview/` & `dist-production/` 构建成功 | — | — |
| T-04 | Phase 04 计算器与套餐匹配 | T-01 | `src/lib/*.ts`, `tests/*.ts` | PASS | Vitest `17/17` PASS | — | — |
| T-05 | Phase 05 响应式、动效与 SEO | T-03, T-04 | `src/styles/*.css`, `scripts/*audit*.mjs` | PASS | `seo:audit` 38/38、`links:audit` 0 断链、`0` 溢出 | — | — |
| T-06 | Phase 06 E2E/性能/隐私/视觉修复 | T-05 | `scripts/*.mjs`, `reports/*.json`, `screenshots/*` | PASS | E2E `25/25`, LCP `1084ms`, CLS `0`, 0 泄露 | — | 视觉 raw SSIM 需人工审阅 |
| T-07 | 视觉 1:1 审阅（NEEDS_HUMAN_REVIEW） | T-06 | `VISUAL-ACCEPTANCE.md`, `compare-side-by-side.png` | NEEDS_HUMAN_REVIEW | `778×2021` 零高度差，`pixelMatch=74.05%` | 原创资产像素与系统字体自然差异 | 请项目方审阅对比图确认 |
| T-08 | Phase 07 文档与私有 ZIP 打包 | T-06 | `README.md`, `HANDOFF.md`, `private-release/*` | PASS | 已清理旧包并生成唯一最新纯净包 | — | 待明确授权后再上线 |
| T-10 | V1.3 离线 125k 词库与 50k 基准 | T-05 | `scripts/build-keyword-engine.mjs`, `private/reports/*` | PASS | `125,960` 词，`duplicates=0`，8/8 方向 & 16/16 战略词 PASS | — | — |
| T-11 | 新增 HTML 地图/Pagefind 搜索/2 篇高意图指南 | T-10 | `src/pages/sitemap/`, `search/`, `guides/*` | PASS | 31 可索引 + 2 `noindex`，`v43-audit` & 检索 `6/6` PASS | — | — |
| T-12 | `PROMO_ENABLED` 无推广隔离构建与复审 | T-11 | `scripts/build.mjs`, `privacy-audit.mjs`, `seo-expansion-e2e.mjs` | PASS | `dist-no-promo` 90 文件 0 泄露，一致性 `2/2`、六视口 `36/36` PASS | — | — |
| T-13 | V1.4 定制 OG/官方来源/CI/深度与 CWV-a11y 终验 | T-12 | `scripts/generate-og-images.mjs`, `deep-audit.mjs`, `cwv-a11y-audit.mjs`, `.github/workflows/ci.yml`, `.gitignore` | PASS | 9 张 OG、14 条 HTTP 200、69 去重 FAQ、33 页 0 断链、CWV/a11y 6/6 PASS、`private/` 全量忽略并打纯净 `*-src.zip` | — | — |
| T-14 | V1.5 P0/P1 全量升级（Schema/横比/CSP/RSS/压缩/模板/收口） | T-13 | `src/lib/calculator.ts`, `TrafficCalculator.astro`, `ChecklistCopy.astro`, `public/_headers`, `scripts/release-check.mjs`, `docs/POST-LAUNCH-PLAYBOOK.md` | PASS | `release:check`、18/18 单测、CSP、Pagefind 31 页、25/25 & 36/36 E2E 全 PASS | — | — |
| T-09 | 正式部署 / DNS / 推送 / 索引提交 | T-14 | `DEPLOYMENT.md`, `docs/POST-LAUNCH-PLAYBOOK.md` | BLOCKED | — | 未获正式发布授权 | 等待项目方明确指令 |
