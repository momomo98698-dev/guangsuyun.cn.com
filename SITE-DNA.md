# SITE-DNA.md｜光速云单页落地官网基因卡

| 维度 | 设定 |
| --- | --- |
| siteId | `guangsuyun-landing` |
| brandId | `JC-001` |
| 中文品牌 / 英文品牌 | 光速云 / GuangSu Cloud |
| 正式域名 / Canonical | `guangsuyun.cn.com` / `https://guangsuyun.cn.com/` |
| 站点形态 | 单页交互式静态官网（非综合博客、非多品牌聚合站） |
| 视觉基准 | 方案 D｜蓝金星环＋智能流量计算器融合旗舰版 V1.1（`design/reference/homepage-approved.png`） |
| 主视觉元素 | 深蓝宇宙星空、低角度发光地平线、右侧半透明蓝色玻璃云朵与倾斜金色星环、镜面反射 |
| 禁用视觉元素 | 旧版大型蓝色地球、三张玻璃套餐卡片核心布局、Emoji 替代 3D 图标、整图背景伪装网页 |
| 色彩体系 | 深空蓝 `#010f2d` / `#031433`、品牌蓝 `#075bde`、冰蓝 `#e5f1fd` / `#e9f3fe`、强调金 `#f4c15d`、高光金 `#ffe6a3` |
| 核心工具 | 本地智能流量计算器（默认 5 GB × 30 天 = 150 GB，蓝金半圆仪表盘，实时初筛高亮表格行） |
| 产品数据 | 单一事实源 `src/data/plans.json`（7 款，确认日期 `2026-12-27`） |
| 联系渠道 | 站长 Telegram `@XXFF555333`（`https://t.me/XXFF555333`） |
| 搜索引擎归属 | 品牌核心词、流量估算工具词、七款套餐实体词、单页问答（AEO）统一归属 `https://guangsuyun.cn.com/` |
| 跨站对比状态 | `NOT_RUN`（当前未提供另一综合站授权正文用于重复度比对） |
| 索引默认与预览隔离 | 仓库代码以 `process.env.INDEXABLE !== 'false'` 控制；`dist-preview/` 强制 `noindex, nofollow` 与 `Disallow: /`；`dist-production/` 需正式上线授权后再发布 |
