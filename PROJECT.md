# PROJECT.md｜光速云单页落地官网工程说明

- 项目名称：光速云智能套餐选择官方网站
- 工程标识：`guangsuyun-landing`
- 正式域名：`guangsuyun.cn.com`
- 规范地址：`https://guangsuyun.cn.com/`
- 中文品牌：光速云
- 英文品牌：`GuangSu Cloud`
- 品牌实体 ID：`JC-001`
- 官方站长 Telegram：`@XXFF555333`（`https://t.me/XXFF555333`）
- 确认设计版本：方案 D｜蓝金星环＋智能流量计算器融合旗舰版 V1.1
- 品牌口号：算算用量，选对套餐

## 项目定位与独立性

本项目为独立自营单页交互式落地官网，核心任务为品牌展示、本地流量估算、按额度初筛标准月付套餐、七款已核实套餐展示、使用场景示例切换、常见问题解答与站长联系入口。与综合品牌站保持任务与布局彻底独立，不复制其首页版式、不使用大型蓝色地球作为主视觉、不复用三卡核心布局、不批量导入其他品牌信息。

## 明确边界

- 不含登录、注册、支付、订单系统
- 不读取用户账号或订阅地址
- 不上传用户输入或采集用户网络数据
- 不展示第三方机场排行榜或其他品牌推广内容
- 当前仅授权本地开发、测试、私有预览与私有交付，未经明确授权不执行部署、DNS 修改、远程 Git 推送、搜索索引提交、付费服务开通或定时任务启用

## 技术栈

- 框架：Astro 5 静态输出（`output: 'static'`）
- 语言与校验：TypeScript 5（strict）、`astro check`、Vitest 单元测试
- 样式：原生 CSS Variables、分层架构（`tokens.css` / `global.css` / `responsive.css` / `animations.css`）
- 数据：单一事实源 `src/data/brand.json`、`src/data/plans.json`、`src/data/faq.json`、`src/data/scenarios.json`
- 图像处理与视觉比对：Sharp、pixelmatch、pngjs、Playwright Core（本地 Chrome）
