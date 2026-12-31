# HANDOFF.md｜本地运行、维护与交接说明

## 本地快速启动

需要 **Node.js >= 20**（推荐 Node 22，已配置 `.node-version`）：

```bash
npm install
npm run dev              # 启动本地开发服务（127.0.0.1:4321）
npm run build:preview    # 私有预览构建（dist-preview/，强制 noindex）
npm run preview          # 启动私有预览服务（127.0.0.1:4173）
```

## 常用校验与构建命令

| 命令 | 说明 |
| --- | --- |
| `npm run data:validate` | 校验品牌、FAQ 与场景数据结构 |
| `npm run plans:validate` | 校验 7 款已确认套餐字段、数值与展示顺序 |
| `npm run check` | Astro 与 TypeScript 严格类型检查 |
| `npm run test` | 运行 Vitest 计算器与匹配器单元测试 |
| `npm run test:e2e` | 启动无头 Chrome 跑全部 25 项浏览器功能测试 |
| `npm run test:visual` | 捕获 7 视口截图并与确认稿比对生成报告与三联对比图 |
| `npm run seo:audit` | 校验 SEO、JSON-LD、FAQ 逐字同步、图片宽高、`robots.txt` / `sitemap.xml` |
| `npm run links:audit` | 校验锚点完整性、外链 `noopener` 及 CJK 排版 |
| `npm run privacy:audit` | 扫描构建输出与源码，防止敏感信息、其他品牌、推广参数与外传泄露 |
| `npm run performance:audit` | 测量本地实验室 LCP、CLS、资源体积与请求数 |
| `npm run release:check` | 串联执行数据/套餐/类型/单测/双构建/SEO/外链/隐私/IndexNow 演练 |
| `npm run build:production` | 生成待授权生产构建 `dist-production/` |
| `npm run indexnow:dry-run` | IndexNow 安全演练模式（不发网络请求） |

## 套餐数据维护

- 全站套餐唯一事实源为 `src/data/plans.json`。更新价格或额度后，依次运行 `npm run plans:validate`、`npm run test`、`npm run release:check` 即可同步更新表格、计算器内联数据及 Schema。
- 如后续提供独立关键词词库 V5.0，可按 `private/keywords/keyword-adapter-schema.json` 格式导入至 `private/keywords/`（该目录已在 `.gitignore` 中排除，绝不会进入构建产物）。

## 交付与边界提醒

- 私有交付压缩包位于 `private-release/guangsuyun-landing-v1.1-private.zip`（纯净源码＋锁文件＋独立视觉资产＋报告＋参考对比图，已排除 `node_modules/`、构建缓存、`dist*` 与私有原始库）。
- 尚未执行正式部署、DNS 修改、远程 Git 推送、搜索索引提交、付费服务开通或定时任务启用。
