# 上线后 P2 增长闭环执行手册（需项目方明确授权后启动）

> 本文档为只读预案：未获明确授权前，**不得**执行正式部署、DNS 修改、远程 Git 推送、搜索索引提交或定时任务启用。

## 1. 接入真实 GSC / Bing Webmaster 查询数据

1. 站点上线 2–4 周后，从 Google Search Console 与 Bing Webmaster Tools 导出按市场/设备拆分的查询 CSV，放入 `private/evidence/`（已被 `.gitignore` 忽略）。
2. 与 `private/reports/KEYWORD-MASTER.csv` 按规范词对齐，替换对应词条的 `null` 指标（保留市场、设备与日期维度，禁止跨市场混算）。
3. 优先处理三类机会：
   - **高曝光低点击**：优化 `<title>`、`<meta description>` 与首屏 `answer-first` 摘要。
   - **排名 8–30 位冲刺词**：深化对应页面的 `<h2>`、FAQ 与站内自然内链。
   - **未承接的新真实意图**：仅在确认独立任务与实操价值后新建规范 URL。

## 2. 启用 IndexNow 与站点验证

- 在 Cloudflare Pages 部署环境配置 `SITE_VERIFY_GOOGLE` / `SITE_VERIFY_BING`（留空则不渲染）。
- 正式上线并验证 `https://guangsuyun.cn.com/sitemap.xml` 可公网访问后，先执行 `npm run indexnow:dry-run` 复核，再按需提交。

## 3. 跨站正文去重与外链定期巡检

- 若取得 `guangsucloud.com.cn` 授权正文样本，执行跨站段落哈希与 5-gram Jaccard 比对，确保品牌事实一致且页面任务互不抢词。
- 外链有效性巡检已封装为手动触发 workflow（`.github/workflows/link-check.yml`），不启用自动定时任务；发布重大版本前手动运行一次即可捕获外部权威文档 404/迁移。

## 4. 现场 Core Web Vitals（INP / LCP / CLS）

- 当前报告中的实验室指标来自本地无头 Chrome；上线后需基于真实用户 CrUX 或获授权的无追踪 RUM 样本核验移动端 `INP <= 200ms`、`LCP <= 2500ms`、`CLS <= 0.1`。

## 5. 套餐数据保鲜检查

- 运行 `npm run review:check` 监测 `confirmedOn` 是否超过 90 天或 `reviewDue` 即将到期；有价格变动时统一修改 `src/data/plans.json`（单一事实源），重新运行 `npm run release:check`。
