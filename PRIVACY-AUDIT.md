# PRIVACY-AUDIT.md｜隐私与无推广隔离审计报告

执行命令（2026-12-30）：
- `npm run privacy:audit`（`dist-production/`）→ **PASS（90 built files scanned, `noPromo=false`, 0 leaks）**
- `AUDIT_DIR=dist-no-promo NO_PROMO=true npm run privacy:audit`（`dist-no-promo/`）→ **PASS（90 built files scanned, `noPromo=true`, 0 leaks）**

## 扫描范围与检查规则

已扫描两套构建产物全部 HTML、JS、CSS、JSON、XML、TXT、SVG 以及解压后的 Pagefind 索引分片（`.pf_fragment` / `.pf_index` / `.pf_meta`），同时复查 `src/`、`scripts/`、`tests/` 源码：

- 本机绝对路径泄露（`/Users/...`）：**0**
- 其他品牌编号（`JC-002..JC-079`）或综合站域名引用：**0**
- 私有数据库文件名与私有词库报告（`KEYWORD-MASTER` / `STRATEGIC-TERM-COVERAGE` / `KEYWORD-BENCHMARK-50K` / `private/reports`）泄露：**0**
- 推广/返佣查询参数（`aff=` / `ref=` / `promo=` / `invite_code=`）：**0**
- Source Maps（`.map` / `sourceMappingURL=`）：**0**
- 登录/注册/支付/订单/订阅 API 接口：**0**
- 外部统计追踪/监控信标（GA/GTM/Clarity/Baidu/Sentry）：**0**
- API 密钥泄露：**0**
- `private/`、`design/` 目录混入构建输出：**否（0 文件）**
- **`dist-no-promo/` 专项断言**：`sahude.gsyvipaff.com` = **0**，`keqgvT5Y` = **0**，`官网注册入口` = **0**，且与 `dist-production/` 的计算器结果完全一致（`5×30=150 → 极速A版`、`10×30=300 → 量子B版`），独立 Pagefind 索引内对三者精确匹配卡片数均为 **0**。

## 运行时隐私实测

- 浏览器 E2E 第 25 项实测：加载与计算全过程产生 **0 条未授权外部网络请求**，**0 条控制台错误**。
- 六视口检查（`360 / 390 / 768 / 1280 / 1440 / 1920px`）共 36 组采样均为 **`0 consoleErrors / 0 pageErrors`**。
- Pagefind 站内搜索与流量计算器全部在本地浏览器内存中运行，XSS 探针 `<script>alert(1)</script>` 被安全转义且无执行。
