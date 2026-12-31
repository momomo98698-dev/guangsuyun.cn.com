# PERFORMANCE-REPORT.md｜性能与资源审计报告

执行命令：`npm run performance:audit`（环境：本地无头 Chrome 实验室，`dist-production/`）

| 指标 | 目标值 | 实测值 | 状态 |
| --- | --- | --- | --- |
| LCP（实验室） | ≤ 2500 ms | **1084 ms** | PASS |
| CLS（实验室） | ≤ 0.1 | **0** | PASS |
| INP（真实现场 CrUX） | ≤ 200 ms | 未采集 | **NOT_RUN**（本地未上线阶段无真实用户现场数据） |
| 总传输体积 | 轻量首屏 | **339.2 KB** | PASS |
| 总请求数 | 精简 | **14**（全部本地静态资源，0 外部字体/追踪） | PASS |

## 主要资源体积明细（`reports/performance-audit.json`）

- HTML 文档：`49.7 KB`
- CSS（合并双包）：`31.1 KB`
- 客户端交互脚本（计算器＋场景＋FAQ＋复制）：`13.4 KB`（gzip 约 `5.0 KB`）
- `hero-glass-cloud.webp`：`151.5 KB`（948×610 透明高精细玻璃云朵主视觉）
- `hero-sky-horizon.webp`：`38.4 KB`（1600×900 星空与地平线背景）
- `hero-cloud-reflection.webp`：`33.9 KB`（镜面柔化倒影）
- `footer-wave-bg.webp`：`9.0 KB`（1556×310 金色光轨波浪页脚）
- 3 枚场景图标 + 2 份 Logo WebP + `favicon.svg`：合计约 `12.3 KB`

## 动效与节能策略

- 全部动效仅驱动 `transform`、`opacity`、`stroke-dashoffset`，支持 `prefers-reduced-motion` 自动静止。
- 通过 `IntersectionObserver` 与 `visibilitychange` 在页面隐藏或区块离开视口时自动暂停非必要动画。

## 六核心路由 CWV 与无障碍实验室审计（2026-12-30，`scripts/cwv-a11y-audit.mjs`）

| 路由 | 实验室 LCP | CLS | Long Task 累计 | 传输体积 | 请求数 | 无障碍硬项（`hSkip/dupId/noAlt/noLabel`） | 状态 |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `/` | 1472 ms（实测探针；前轮 1880 ms） | 0 | 212 ms | 354.1 KB | 14 | `0 / 0 / 0 / 0` | PASS |
| `/guide/traffic-selection-pillar/` | 628 ms | 0 | 325 ms | 112.9 KB | 6 | `0 / 0 / 0 / 0` | PASS |
| `/plans/` | 536 ms | 0 | 223 ms | 76.8 KB | 6 | `0 / 0 / 0 / 0` | PASS |
| `/guides/usage-estimation-examples/` | 592 ms | 0 | 200 ms | 74.4 KB | 6 | `0 / 0 / 0 / 0` | PASS |
| `/sitemap/` | 464 ms | 0 | 157 ms | 79.1 KB | 6 | `0 / 0 / 0 / 0` | PASS |
| `/search/` | 552 ms | 0 | 0 ms | 72.3 KB | 7 | `0 / 0 / 0 / 0` | PASS |

*注*：本轮同步将 `og-cover.png` 由 `1,289 KB` 压缩至 `282 KB`（-78%），`hero-glass-cloud.webp` 由 `192 KB` 优化至 `150 KB`（-22%），并新增 `180×180` `apple-touch-icon.png`（`25 KB`）。首页无头 Chrome `waitUntil: 'load'` 后双帧实测 LCP 候选 `IMG` = `1472 ms`；真实现场 CrUX INP 尚未上线采集，诚实标记为 **`NOT_RUN`**。
