# DECISIONS.md｜关键工程与设计决策记录

1. **项目根目录位置**：因当前工作区目录 `guangsuyun.cn.com/` 初始为空且专用于本项目，直接于工作区根目录初始化 Astro 工程（避免多余 `guangsuyun-landing/` 嵌套层级，便于 Cloudflare Pages 与本地脚本零配置运行），`package.json` 名称与 `siteId` 保持 `guangsuyun-landing`。
2. **双构建产物与索引策略**：源码层严格采用 `process.env.INDEXABLE !== 'false'`。`npm run build:preview` 显式注入 `INDEXABLE=false`，输出 `dist-preview/`（写入 `noindex, nofollow` 与 `Disallow: /`，且不生成 `sitemap.xml`）；`npm run build:production` 输出 `dist-production/`（写入 `index, follow`、`Allow: /` 与真实 `lastmod` 的 `sitemap.xml`）。正式上线发布须等待项目方最终明确授权。
3. **独立高保真视觉资产策略**：主视觉星空地平线、透明蓝色玻璃云朵＋金色星环、以及深蓝金色流光页脚波浪均通过独立高质量生成并优化为 WebP / PNG 资产（透明通道光学校正、无烘焙文字）；页头/页脚纯图形 Logo 与三个 3D 蓝金场景图标在无额外源图层的情况下自用户确认无损稿 `homepage-approved.png` 精准提取并 3–4× Lanczos 放大去底，同时原创编写 `logo-mark.svg` / `public/favicon.svg` 与 `og-cover.png`。
4. **FAQ 视觉一致性与完整内容兼容**：默认仅呈现确认稿中的 3 条核心 FAQ 行（`流量是怎么估算的？`、`月付和年付有什么区别？`、`如何联系站长？`），将其余 5 条已确认问题置入默认折叠的 `查看更多问题（5）` `<details>` 组件中。既保证默认截屏与确认稿 1:1 视觉一致，又保证全部 8 条问答均以真实静态 HTML 存在并与 `FAQPage` JSON-LD 逐字同步。
5. **高级计算器选项收折策略**：默认展示与确认稿完全一致的双滑杆 + 半圆仪表盘 + 深蓝结果条；将“流量输入口径（实际传输/已计费）、流量倍率、付款周期偏好（年付/一次性核对）、直填总流量与重置”收纳于默认折叠的 `高级选项` 中，兼顾视觉零杂乱与完整功能测试要求。
6. **无外部字体与无追踪依赖**：使用系统现代中文无衬线与等宽数字栈，零第三方 CDN 字体请求、零统计/追踪脚本，达成零未授权外部网络请求与快速首屏渲染。
7. **Playwright 浏览器调用**：复用本机已安装的 Google Chrome（`channel: 'chrome'`），通过临时空闲端口 `127.0.0.1:0` 运行所有 E2E、视觉截图与性能审计，避免与 `4173` 本地预览冲突。
8. **Hero 次按钮改为外部官网注册入口（2026-12-30 用户变更）**：按用户最新指令，将首屏次按钮由 `联系站长` 改为 `官网注册入口`，外链指向用户授权提供的推广注册地址（写入单一事实源 `src/data/brand.json` 的 `registerUrl`），并强制标注 `target="_blank"` 与 `rel="nofollow sponsored noopener noreferrer"`。本站本身仍不包含站内登录、注册、支付或订单表单；顶部导航与页脚 `联系站长 @XXFF555333` 保持不变。
