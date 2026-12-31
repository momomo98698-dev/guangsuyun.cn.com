# SEO-AUDIT.md｜全站上线前深度体检与 SEO/GEO/AEO 终验报告

## 自动化审计汇总（2026-12-30）

- **V4.3 全站硬门禁**（`node scripts/v43-audit.mjs`，31 个可索引规范 URL）：**PASS**
- **深度体检门禁**（`node scripts/deep-audit.mjs`，32 个页面含 `/search/`）：**PASS（0 errors）**
- **全站链接审计**（`npm run links:audit`，33 文件含 `404.html`）：
  - `dist-production`：**PASS**（`internal=1782`, `external=172`, `uniqueExternal=14`, `0 broken`）
  - `dist-no-promo`：**PASS**（`internal=1783`, `external=140`, `uniqueExternal=13`, `0 broken`）
- **单页基准 SEO 审计**（`npm run seo:audit`）：生产 **`41/41`** · 无推广 **`41/41`** · 预览 **`37/37`**
- **双模式隐私审计**（`npm run privacy:audit`，含解压 Pagefind 分片）：生产 90 文件 **0 泄露** · 无推广 90 文件 **0 泄露**
- **CWV 与无障碍实验室审计**（`node scripts/cwv-a11y-audit.mjs`，6 核心路由）：**`6/6 PASS`**（`CLS=0`、`LCP=608–1880 ms`、`hSkip=0`、`dupId=0`、`noAlt=0`、`noLabel=0`；现场 INP `NOT_RUN`）

## 结构化数据、OG 图与权威来源核验

- 非首页 `BreadcrumbList`：**31/31** 零缺失
- `FAQPage` 专属去重与 DOM 逐字同步：**`69` 条唯一问题**，跨页重复 **`0`**，DOM 错位 **`0`**
- `<title>` 最大长度：**`30`**（全部 `<= 48`）；`meta description` 最小长度：**`51`**（全部 `>= 40`）；重复 title/desc 均为 **`0`**
- 双栏目录（`toc-sidebar`）：全部内容页零缺失（含新增 `/sitemap/` 五组目录）
- 定制 `1200×630` PNG OG 图：**`9` 张**（首页 `og-cover.png` + `sharp` 生成 8 张旗舰页专属图，经 `sharp` 尺寸实测均为 `1200×630`）
- 实时 HTTP 200 一手官方权威来源：**`24` 个页面接入**，**`14` 条外部唯一 URL 实测 `HTTP 200`（0 条 404/失效）**

## 离线关键词词库隔离与 `.gitignore`

- 离线词库位于 `private/reports/`（`125,960` 去重规范词，`duplicates=0`，8/8 方向 ≥ `15,200`，16/16 战略词 ≥ `1,020`，全部未核验指标为 `null`，50k 隔离基准首轮 `145.43 ms` / 重导 `129.87 ms` / 幂等 `true`）。
- `.gitignore` 已升级为忽略整个 **`private/`** 目录；纯净源码 ZIP（`guangsuyun-landing-v1.1-src.zip`）已排除整个 **`private/`**、构建目录、`node_modules/` 与截图目录。
- 新增只检不部署 CI：`.github/workflows/ci.yml`。

## 诚实外部缺口边界

- 真实搜索量 / GSC / Bing Webmaster 导出 / CrUX 现场 INP / 分市场实测排名：`NOT_RUN`
- 跨站旧官网正文重复度比对 / 外部节点测速 / 多期历史快照：`NOT_RUN`
- 首页原图 1:1 像素人工审阅：`NEEDS_HUMAN_REVIEW`（`VISUAL-ACCEPTANCE.md`）
- 真实 Apache 环境、正式域名部署、DNS、远程 Git 推送与搜索引擎提交：`NOT_RUN` / `BLOCKED`
