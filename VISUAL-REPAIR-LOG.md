# VISUAL-REPAIR-LOG.md｜视觉比对与修复迭代记录

| 轮次 | 主要发现问题 | 修改文件 | 修复前指标 (`ref-778`) | 修复后指标 (`ref-778`) |
| --- | --- | --- | --- | --- |
| Round 0（初版） | 页面总高 `+180px`（表格行高过高）；`footer-wave-img` 因 `loading="lazy"` 未及时解码导致桌面与基准截图页脚透明；默认仪表盘右侧灰度过多；表格第 3/5/7 行隔行色反转；手机端固定快捷条在全页截图中叠在计算器中部 | — | `2201px` (+180px), SSIM `0.5005`, pixelMatch `70.43%`, footer `23.76%` | — |
| Round 1 | 修复 `loading="eager"` 与 `img.decode()`；恢复默认 `150 GB` 满弧蓝金渐变仪表盘（交互时动态切换 `stroke-dashoffset` 与指针圆点）；精准锁定 45px 表格行高与 `idx=2,4,6` 蓝底条纹；隐藏未悬停表格下拉箭头以居中对齐；收紧总高；改为 `sticky` 移动底栏 | `Footer.astro`, `UsageScenarios.astro`, `TrafficGauge.astro`, `TrafficCalculator.astro`, `PlanTable.astro`, `global.css`, `responsive.css`, `visual-capture.mjs` | SSIM `0.5005`, `70.43%`, `+180px` | `2021px` (`0px`), SSIM `0.4974`, `71.20%`, footer `59.65%` |
| Round 2 | 修复 `778px` 视口 Hero 左列偏窄导致双按钮换行堆叠；加大滑杆圆球与数字可读性；移动端快捷条改为滚动 `>360px` 后平滑显隐，彻底消除首屏与全页截图遮挡；清除页脚顶缘多余底色 | `responsive.css`, `Footer.astro`, `global.css`, `TrafficGauge.astro` | Hero 双按钮换行, mobile 遮挡 | SSIM `0.5262`, **`75.52%`**, calculator `76.51%`, faq `91.53%`, footer `62.54%`, mobile 零遮挡 |
| Round 3 | 消除 `778px` 视口 `+74px` 纵向余量，对齐表格与 FAQ；仪表盘弧宽微调至 `26px` | `responsive.css`, `TrafficGauge.astro` | `2095px` (+74px) | `2021px` (`0px`), SSIM `0.5056`, `73.23%`, faq `85.64%` |
| Round 4 | 调整计算器内部上边距与各段垂直呼吸感 | `responsive.css` | `2021px` | `2062px` (+41px), SSIM **`0.5319`**, pixelMatch **`77.11%`**, calculator **`81.01%`**, faq **`91.77%`**, footer **`77.74%`** |
| Round 5（最终） | 收回 Round 4 多出的 `41px`，在保持完整页脚不裁切的同时将 `docHeight` 精确锁定回 `2021px` | `responsive.css` | `2062px` (+41px) | `2021px` (**`0px` 误差**), SSIM `0.5129`, pixelMatch `74.05%`, header `87.03%`, plans `81.99%`, scenarios `81.30%`, faq `88.91%`, footer `63.38%` |

## 遗留事项

- `raw SSIM` 未达 `0.95` 的主要原因系坚持独立原创主视觉素材、真实 HTML 系统字体与必要无障碍交互增量，已如实记录于 `VISUAL-ACCEPTANCE.md` 与 `VISUAL-DIFFERENCES.md`。
- 移动端无独立设计稿，已按桌面确认稿做响应式适配，不可宣称已完成手机原图像素级对照。
