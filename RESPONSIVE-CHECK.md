# RESPONSIVE-CHECK.md｜多视口响应式验证报告

> 声明：项目未提供独立手机端确认设计稿，移动端及平板端均依据桌面确认稿进行响应式工程适配，未宣称完成手机原图像素对照。

## 实测视口矩阵（来源于 `reports/layout-probe.json`）

| 视口 | 宽 × 高（文档总高） | 横向溢出 (`overflowX`) | 状态 | 备注 |
| --- | --- | --- | --- | --- |
| `ref-778` | `778 × 2021` | `false` | PASS | 与确认稿尺寸精确一致，双按钮并排、全页无裁切 |
| `desktop-1280` | `1280 × 2143` | `false` | PASS | 内容居中 `max-width: 1120px`，背景/页头/页脚全宽铺满 |
| `desktop-1440` | `1440 × 2143` | `false` | PASS | 居中对称，留白舒适 |
| `desktop-1920` | `1920 × 2143` | `false` | PASS | 大屏全宽星空与波浪页脚自然延展 |
| `tablet-768` | `768 × 1998` | `false` | PASS | 双列计算器与三列表格比例稳定 |
| `mobile-390` | `390 × 2266` | `false` | PASS | 顶栏折叠菜单；顺序为品牌栏→金色标题→玻璃云朵→双按钮→计算器→仪表盘→结果条→七行表→三场景→FAQ→页脚 |
| `mobile-360` | `360 × 2264` | `false` | PASS | 窄屏价格与流量无截断，触控滑杆加高至 `38px`，快捷联系条滚动后显现不遮挡内容 |

## 截图证据

- `screenshots/capture-ref-778.png`
- `screenshots/capture-desktop-1280.png`
- `screenshots/capture-desktop-1440.png`
- `screenshots/capture-desktop-1920.png`
- `screenshots/capture-tablet-768.png`
- `screenshots/capture-mobile-390.png`
- `screenshots/capture-mobile-360.png`
