<div align="center">
  <img src="public/images/logo-mark.png" alt="光速云蓝金星环 Logo" width="112" height="72" />
  <h1>光速云｜智能套餐选择官方网站</h1>
  <p><strong>算算用量，选对套餐</strong> · <a href="https://guangsuyun.cn.com/">https://guangsuyun.cn.com/</a></p>
  <p>
    <img alt="Astro 5" src="https://img.shields.io/badge/Astro-5.16-075bde?style=flat-square&logo=astro&logoColor=white" />
    <img alt="TypeScript Strict" src="https://img.shields.io/badge/TypeScript-Strict-1d3152?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="Node >=20" src="https://img.shields.io/badge/Node-22%20(.node--version)-0a6e4b?style=flat-square&logo=node.js&logoColor=white" />
    <img alt="JC-001 Verified" src="https://img.shields.io/badge/JC--001-7%20Plans%20Approved-d6982e?style=flat-square" />
    <img alt="Indexable Default" src="https://img.shields.io/badge/Indexable-true%20(env)-075bde?style=flat-square" />
    <img alt="Pagefind Search" src="https://img.shields.io/badge/Pagefind-31%20Pages%20Indexed-123c7a?style=flat-square" />
    <img alt="Zero Upload" src="https://img.shields.io/badge/Privacy-Local%20Calc%20%7C%200%20Upload-0a6e4b?style=flat-square" />
    <img alt="CSP Hardened" src="https://img.shields.io/badge/Security-CSP%20Hardened-081a42?style=flat-square" />
  </p>
  <p>
    <a href="#项目定位与核心特性">核心特性</a> ·
    <a href="#架构与数据流">架构图</a> ·
    <a href="#规模与实测指标">实测指标</a> ·
    <a href="#站点页面矩阵">页面矩阵</a> ·
    <a href="#cloudflare-pages-零配置部署">部署指南</a> ·
    <a href="#本地开发与验收命令">本地命令</a>
  </p>
</div>

---

## 项目定位与核心特性

本项目为 **光速云（GuangSu Cloud，品牌实体 ID：`JC-001`）** 独立静态官方网站，基于确认主视觉 **「方案D｜蓝金星环＋智能流量计算器融合旗舰版」** 工程落地，并扩展为 **31 个可索引规范 URL + `/search/` + `404.html`** 的多级 SEO / GEO / AEO 信息架构。

- **零账号 · 零上传 · 纯本地计算**：无登录、无注册、无支付、无订单系统；智能流量计算器、年度现金流横比与 Pagefind 中文全文检索全部在用户浏览器本地完成，不采集订阅地址或计算输入。
- **双滑杆实时智能计算器**：支持 `实际传输量` 与 `已是计费量` 双口径防重复乘倍率、小数直填、键盘调节、URL 查询参数预设回填（如 `/?daily=2&days=30&pref=annual_ok&months=4#calculator`）及分享链接一键复制。
- **12 个月 / 闲置月份三向现金流横比**：折叠高级区内实时对比 **年付轻量B版**、**按需月付（1–12 个月）** 与 **一次性总量包（共 247 GB）**，清晰区分“折算月均”与“实际首付/月付”。
- **商业披露与推广隔离双构建**：通过 `PROMO_ENABLED` 环境变量输出标准生产包（`dist-production/`）与零推广纯净包（`dist-no-promo/`），后者经自动化隐私审计确认 `0` 推广外链与 `0` 索引残留；推广按钮附紧邻佣金披露并标注 `rel="nofollow sponsored noopener noreferrer"`。
- **严格 SEO / GEO / AEO 工程化**：默认 `INDEXABLE !== 'false'` 开启公网收录，输出真实 `sitemap.xml`（逐页 `lastmod`）、`robots.txt`、`rss.xml`、9 张定制 `1200×630` OG 图、`Product`/`Offer` + `WebApplication` + `BreadcrumbList` + 逐字同步 `FAQPage` JSON-LD。

---

## 架构与数据流

```mermaid
flowchart LR
  A["单一事实源 src/data/\nbrand.json · plans.json · faq.json · site-nav.ts"] --> B["纯 TypeScript 核心\ncalculator.ts · plan-matcher.ts · validation.ts · seo.ts"]
  B --> C["Astro 5 静态构建\nscripts/build.mjs"]
  C --> D["dist-production/\nINDEXABLE=true · PROMO=true\nrobots.txt · sitemap.xml · rss.xml · Pagefind (31页)"]
  C --> E["dist-no-promo/\nINDEXABLE=true · PROMO=false\n隔离 Pagefind (31页 · 0 推广)"]
  C --> F["dist-preview/\nINDEXABLE=false\nDisallow / · noindex"]
  D --> G["Cloudflare Pages 托管\n.node-version (22) · public/_headers (CSP)"]
```

---

## 规模与实测指标

| 验收维度 | 实测结果 | 状态 |
| --- | --- | --- |
| 可索引规范页面 | `31` 个（另含 `noindex` 的 `/search/` 与 `404.html`，共 `33` 个静态 HTML） | PASS |
| 套餐数据源（单一事实源） | `7` 款 `JC-001` 已核实套餐（`V4.1.1`，核实日期 `2026-12-27`） | PASS |
| 静态类型检查（`npm run check`） | `55` 文件 · `0 errors / 0 warnings / 0 hints` | PASS |
| 单元测试（`npm test`） | Vitest `18/18 PASS`（含边界值、防重算倍率、三向年度横比） | PASS |
| Pagefind 本地全文索引 | `zh-cn` 精准索引 `31` 页（生产/预览 `18,091` 词，无推广 `18,038` 词） | PASS |
| 去重与内容深度（`v43-audit`） | 支柱 `13,261` 字 · 枢纽 `2,277–2,348` 字 · 指南 `905–1,412` 字 · `0` 跨页重复段 · `0` 常数表列 · `maxClickDepth=1` | PASS |
| 结构化与外链体检（`deep-audit`） | `31/31` 面包屑 · `69` 条唯一 `FAQPage` 0 错位 · `7/7` `Product/Offer` · `9` 张 `1200×630` OG · `14/14` 权威来源 `HTTP 200` | PASS |
| 隐私与安全隔离 | 生产与无推广双构建均 `90` 文件 `0` 泄露（含解压 Pagefind 分片）；严格 CSP 浏览器实测零违规 | PASS |
| 浏览器 E2E 与响应式 | 功能回归 `25/25` · Pagefind 检索 `6/6` · 无推广一致性 `2/2` · 六视口（`360–1920px`）`36/36` | PASS |
| 实验室性能与无障碍（`6` 路由） | 首页 LCP 探针 `1472 ms` · 内页 `464–628 ms` · 全部 `CLS=0` · `hSkip/dupId/noAlt/noLabel=0` | PASS |
| 真实用户现场 INP / GSC / 跨站比对 | 尚未采集外部线上数据，诚实标注为 `NOT_RUN` | NOT_RUN |

---

## 站点页面矩阵

| 分组 | 页面数量 | 代表路径 |
| --- | ---: | --- |
| 首页交互工具与核心枢纽 | 6 | `/`、`/#calculator`、`/guide/traffic-selection-pillar/`、`/plans/`、`/guides/`、`/faq/`、`/billing/` |
| 七款套餐实体详情 | 7 | `/plans/light-b/`、`speed-a/`、`stream-c/`、`quantum-b/`、`boundless-a/`、`one-time-147/`、`custom/` |
| 场景与预算筛选 | 6 | `/recommend/light-users/`、`daily-users/`、`heavy-users/`、`backup-onetime/`、`/prices/under-35/`、`over-60/` |
| 深度专题与排障指南 | 9 | `traffic-multiplier-math/`、`reset-cycle-30days/`、`light-b-vs-one-time/`、`speed-a-vs-stream-c/`、`device-and-client-prep/`、`over-limit-and-custom-checklist/`、`troubleshooting-quota/`、`usage-estimation-examples/`、`annual-vs-monthly-vs-onetime-matrix/` |
| 合规、导航与辅助系统 | 5 | `/privacy/`、`/contact/`、`/sitemap/`、`/search/`（`noindex`）、`/404.html`（`noindex`） |

---

## 七款已核实套餐概览（`JC-001`｜`2026-12-27`）

| 表格顺序 | 展示名称 | 价格 | 流量额度 | 关键口径说明 |
| :---: | --- | --- | --- | --- |
| 1 | 轻量B版 | ¥99/年 | 69 GB/月 | 年付一次付清；折算月均 ¥8.25 **并非**实际月付价 |
| 2 | 极速A版 | ¥25/月 | 168 GB/月 | 标准月付入门，适合首月测量真实曲线 |
| 3 | 流光C版 | ¥34/月 | 268 GB/月 | 比极速A版多 ¥9 增 100 GB |
| 4 | 量子B版 | ¥68/月 | 568 GB/月 | 常规月付满载单价甜点档 |
| 5 | 无界A版 | ¥138/月 | 938 GB/月 | 封顶 `938 GB/月`，**不代表**无限流量 |
| 6 | 一次性套餐 | ¥147/次 | 共 247 GB | 按总量扣减，**不是**每月 247 GB |
| 7 | 定制套餐 | 展示价 ¥680/月 | 500 GB/月 | 独立定制询价档，不参与标准月付自动初筛 |

---

## 目录结构

```text
├── .github/workflows/      # ci.yml（只检不部署）与 link-check.yml（手动 HTTP 200 巡检）
├── design/                 # 设计参考图、布局测量、配色/字体 Token 与素材清单
├── docs/                   # 上线后 P2 增长闭环执行手册（POST-LAUNCH-PLAYBOOK.md）
├── public/                 # favicon.svg、apple-touch-icon.png、9 张 1200×630 OG 图、robots.txt、_headers
├── reports/                # 自动化审计与浏览器实测 JSON 报告
├── scripts/                # 三模式构建、Pagefind、校验、E2E、深审、CWV/a11y 与视觉比对脚本
├── src/
│   ├── assets/             # 优化 WebP 星空地平线、透明玻璃云朵、倒影、页脚波浪与 3D 图标
│   ├── components/         # Header / Hero / TrafficCalculator / PlanTable / ChecklistCopy / SiteDirectory / Footer
│   ├── data/               # 单一事实源 JSON（brand / plans / scenarios / faq）与 site-nav / official-sources
│   ├── layouts/            # SubPageLayout.astro（面包屑 / 目录 / Product+Offer / FAQ / 来源）
│   ├── lib/                # 纯 TypeScript 计算、年度横比、校验、匹配与 Schema 生成
│   ├── pages/              # 33 个静态页面路由（含 /search/ 与 /sitemap/）
│   └── styles/             # tokens / global / responsive / animations / subpage
├── tests/                  # Vitest 单元测试
├── .node-version           # 固定 Cloudflare Pages Node 22
└── package.json            # 脚本与 engines: >=20
```

> **隐私隔离说明**：`private/`（含离线关键词词库、审计快照与原始证据）及 `private-release/` 已被 `.gitignore` 整目录忽略，**不会进入公开仓库或构建产物**。

---

## 本地开发与验收命令

```bash
npm install                  # 安装依赖（Node.js >= 20，推荐 22）
npm run dev                  # 本地开发服务器（127.0.0.1:4321）
npm run check                # Astro / TypeScript 类型检查（0/0/0）
npm test                     # Vitest 单元测试（18/18）
npm run build                # 默认生产构建（dist-production/，indexable=true，含 Pagefind 与 rss.xml）
npm run build:no-promo       # 无推广纯净构建（dist-no-promo/，0 推广外链）
npm run build:preview        # 私有预览构建（dist-preview/，强制 noindex）
npm run preview              # 启动本地私有预览（127.0.0.1:4173）
npm run review:check         # 校验套餐 confirmedOn 与 reviewDue 保鲜状态
npm run audit:deep           # 全站结构化 / FAQ / OG / 外部官方源实时 HTTP 200 体检
npm run audit:cwv            # 6 核心路由 CWV 与无障碍实验室审计
npm run test:e2e             # 25 项核心功能浏览器回归
npm run audit:seo-expansion  # Pagefind 检索、无推广一致性与六视口 E2E
npm run release:check        # 一键全量 18 步上线前验收
```

---

## Cloudflare Pages 零配置部署

仓库根目录已内置 `.node-version`（`22`）、`package.json`（`"engines": { "node": ">=20" }`）以及 `public/_headers`（含安全响应头、CSP 与静态缓存规则，**不含** `X-Robots-Tag: noindex`）：

| Cloudflare Pages 配置项 | 填写值 |
| --- | --- |
| 框架预设（Framework preset） | `Astro`（或 `None`） |
| 构建命令（Build command） | `npm run build` |
| **构建输出目录（Output directory）** | **`dist-production`** |
| Node 版本 | 自动读取 `.node-version`（`22`） |
| 默认公网索引 | **开启**（`INDEXABLE !== 'false'`；仅临时预发可设 `INDEXABLE=false`） |
| 可选验证环境变量（留空不输出） | `SITE_VERIFY_GOOGLE` / `SITE_VERIFY_BING` / `SITE_VERIFY_BAIDU` / `SITE_VERIFY_SHENMA` |

部署完成后绑定自定义域名 `guangsuyun.cn.com`，并依次验证 `https://guangsuyun.cn.com/robots.txt`、`https://guangsuyun.cn.com/sitemap.xml`、`https://guangsuyun.cn.com/rss.xml` 与 `404.html` 响应状态。更多细节见 [DEPLOYMENT.md](DEPLOYMENT.md) 与 [docs/POST-LAUNCH-PLAYBOOK.md](docs/POST-LAUNCH-PLAYBOOK.md)。

---

## 联系与版权说明

- **官方唯一登记站长 Telegram**：[@XXFF555333](https://t.me/XXFF555333)
- **数据边界**：套餐参数依据项目方确认于 `2026-12-27` 的版本快照，未开展独立节点测速；含推广链接处均已明确披露并标注 `rel="nofollow sponsored noopener noreferrer"`。
- **版权说明**：`Copyright © 2026 光速云 (GuangSu Cloud)`。保留所有权利，仅限项目方授权使用与部署。
